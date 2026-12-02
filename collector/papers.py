"""Journal papers from publisher RSS/Atom feeds, Crossref (journals without usable RSS) and the bioRxiv API.

New papers are filed by the day they were first seen, so each day's file is "what's new that day".
"""
from __future__ import annotations

import concurrent.futures as cf
import datetime as dt
import html
import re
import threading
import time
from urllib.parse import urljoin

import feedparser

from .common import (DATA, SOURCES, STATE, clean_html, iso, load_json, log, now_utc, parse_date, safe_url, save_json,
                     short_hash, strip_tags, today, truncate)

KEEP_DAYS = 45          # day files kept on the site
SEEN_DAYS = 150         # how long a paper's id is remembered (prevents re-adding it as "new")
STALE_DAYS = 30         # a never-seen paper older than this is not shown as new (e.g. old issue items)
BIORXIV_CATEGORIES = {"biochemistry", "biophysics", "pharmacology and toxicology", "synthetic biology",
                      "bioengineering"}

DOI_RE = re.compile(r"10\.\d{4,9}/[^\s\"'<>?#&]+", re.I)
IMG_RE = re.compile(r"<img[^>]+src=[\"']([^\"']+)[\"']", re.I)
BOILER = [
    re.compile(r"^.{0,120}?,\s*Published online:\s*\d{1,2}\s+\w+\s+\d{4};\s*doi:10\.\d{4,9}/[a-z0-9._-]+"),  # Nature
    # citation prefix: "Journal, Volume 8, Issue 12, Page 1-9, December 2026. DOI:10.xxxx/yyy" (CCS, Science, ...)
    re.compile(r"^.{0,160}?\b(?:Volume|EarlyView|Issue)\b.{0,140}?\b(?:19|20)\d{2}\.\s*(?:DOI:?\s*10\.\d{4,9}/[\w./-]+?(?=[A-Z\s]|$))?"),
    re.compile(r"^\s*(?:[A-Z][\w.&,:' -]{2,60}\s+)?DOI:\s*10\.\d{4,9}/[\w./-]+?(?=[A-Z\s]|$)"),            # Thieme/ACS head
    re.compile(r"\s*(?:[A-Z][\w.&,:' -]{2,80})?\s*DOI:\s*10\.\S+\s*$"),                               # ACS tail
    re.compile(r"\s*(?:©|\(c\))?[^.]{0,80}Georg Thieme Verlag.*$", re.S),                                 # Thieme tail
    re.compile(r"^\s*(?:Graphical [Aa]bstract|Abstract|ABSTRACT|Significance)[:.\s]*(?=[A-Z0-9(\[])"),
]
JUNK_TITLE = re.compile(
    r"^\s*(?:in this issue|table of contents|issue information|(?:front|back|inside(?: front| back)?) cover\b|cover "
    r"(?:picture|image|feature|art)|masthead|editorial board|contents\b|graphical contents|issue highlights?|this week in"
    r"|author index|reviewer acknowledg|ad index|corrigendum\b|erratum\b|correction\b)", re.I)
SD_DATE = re.compile(r"Publication date:\s*(?:Available online\s+)?([^<]+?)\s*</p>")
SD_AUTHORS = re.compile(r"Author\(s\):\s*([^<]+)")


def _clean_abstract(raws: list[str], title_text: str) -> str:
    """Pick the longest real abstract among the feed's summary/content fields, minus citation boilerplate."""
    best = ""
    for raw in raws:
        if not raw or "Publication date:" in raw[:200]:      # ScienceDirect metadata block, not an abstract
            continue
        text = strip_tags(raw)
        for rx in BOILER:
            text = rx.sub("", text).strip()
        if title_text and text.lower().startswith(title_text.lower()):
            text = text[len(title_text):].lstrip(" .:-")
        if len(text) > len(best):
            best = text
    if len(best) < 80:
        return ""                                            # just a citation line
    return truncate(best, 1400)


def _doi(entry, link: str) -> str | None:
    for k in ("prism_doi", "dc_identifier", "id", "guid"):
        v = entry.get(k)
        if v:
            m = DOI_RE.search(str(v))
            if m:
                return m.group(0).rstrip(".,;")
    m = DOI_RE.search(link or "")
    return m.group(0).rstrip(".,;") if m else None


def _image(entry, base: str) -> str | None:
    cands = []
    for m in entry.get("media_content") or []:
        u = m.get("url")
        if u and (m.get("medium") == "image" or str(m.get("type", "")).startswith("image")
                  or re.search(r"\.(jpe?g|png|gif|webp)(\?|$)", u, re.I)):
            cands.append(u)
    cands += [m.get("url") for m in entry.get("media_thumbnail") or [] if m.get("url")]
    cands += [l.get("href") for l in entry.get("links") or []
              if l.get("rel") == "enclosure" and str(l.get("type", "")).startswith("image")]
    for field in [entry.get("summary")] + [c.get("value") for c in entry.get("content") or []]:
        if field:
            m = IMG_RE.search(field)
            if m:
                cands.append(html.unescape(m.group(1)))
    for u in cands:
        u = urljoin(base, u.strip()) if u else None
        if safe_url(u) and not re.search(r"(spacer|pixel|blank|logo|icon)\.", u, re.I):
            return u
    return None


def _struct_dt(entry, *keys):
    for k in keys:
        v = entry.get(k)
        if v:
            try:
                return dt.datetime(*v[:6], tzinfo=dt.timezone.utc)
            except (TypeError, ValueError):
                pass
    return None


def _authors(entry) -> str:
    names = [a.get("name", "") for a in entry.get("authors") or [] if a.get("name")]
    s = ", ".join(names) if names else entry.get("author", "")
    s = strip_tags(s)
    if "ror.org/" in s:
        # PNAS run names together and append affiliations: "Ann LeeBo Chena https://ror.org/..Dept.."
        s = re.sub(r"[a-z]?https?://.*$", "", s, flags=re.S)
        s = re.sub(r"(?<=[a-z.])(?=[A-Z][a-z])", ", ", s)
    s = re.sub(r"\s*\n\s*", " ", s)
    s = re.sub(r"\s+,", ",", re.sub(r"\s+", " ", s)).strip(" ,")
    return truncate(s, 400)


RSC_RE = re.compile(r"^10\.1039/(d(\d)[a-z]{2}\d{5}[a-z])$", re.I)
PII_RE = re.compile(r"/(?:pii|fulltext)/(S[0-9X()\-]{15,25})", re.I)
NATURE_RE = re.compile(r"^https://www\.nature\.com/articles/[\w.-]+$")
OG_IMAGE_RE = re.compile(r'<meta[^>]+property="og:image"[^>]+content="(https://[^"]+)"', re.I)
NATURE_IMAGES_PER_RUN = 300


def _derived_image(link: str, doi: str | None) -> str | None:
    """Graphical abstracts that live at predictable addresses even though the feed doesn't list them."""
    m = PII_RE.search(link or "")
    if m and ("sciencedirect.com" in link or "cell.com" in link):      # Elsevier and Cell Press
        pii = re.sub(r"[()\-]", "", m.group(1)).upper()
        return f"https://ars.els-cdn.com/content/image/1-s2.0-{pii}-ga1.jpg"
    return None


def _server_only_image(doi: str | None) -> str | None:
    """RSC graphical abstracts: browsers may not show them on other sites (Cross-Origin-Resource-Policy), but the
    daily run can download them and serve a local copy (see thumbs.py)."""
    m = RSC_RE.match(doi or "")
    if not m:
        return None
    return ("https://pubs.rsc.org/en/Image/Get?imageInfo.ImageType=GA&imageInfo.ImageIdentifier.ManuscriptID="
            f"{m.group(1).upper()}&imageInfo.ImageIdentifier.Year={2020 + int(m.group(2))}")


def _add_nature_images(s, items: list[dict]) -> int:
    """Nature feeds have no pictures; each article page names its key figure in og:image. Only new papers are looked up."""
    todo = [x for x in items if not x.get("img") and NATURE_RE.match(x.get("l", ""))][:NATURE_IMAGES_PER_RUN]

    def one(x):
        try:   # the extra parameter skips Nature's cookie-check redirect
            r = s.get(x["l"] + "?error=cookies_not_supported", timeout=30)
            m = OG_IMAGE_RE.search(r.text) if r.ok else None
            if m and safe_url(html.unescape(m.group(1))):
                x["img"] = html.unescape(m.group(1))
                return 1
        except Exception as e:
            log.debug("nature image %s: %s", x["l"], e)
        return 0

    with cf.ThreadPoolExecutor(max_workers=6) as ex:
        return sum(ex.map(one, todo))


def _record(journal_id, title_html, authors, when, link, doi, abstract, img):
    key = f"doi:{doi.lower()}" if doi else f"url:{link}"
    img = img or _derived_image(link, doi)
    if when and when > now_utc() + dt.timedelta(hours=12):   # future issue dates (ScienceDirect) aren't real dates
        when = None
    rec = {"id": short_hash(key, 12), "j": journal_id, "t": title_html, "a": authors, "d": iso(when),
           "l": link, "doi": doi, "ab": abstract, "img": img, "gx": None if img else _server_only_image(doi)}
    return {k: v for k, v in rec.items() if v}


def fetch_rss(s, j) -> list[dict]:
    r = s.get(j["url"], timeout=40)
    r.raise_for_status()
    feed = feedparser.parse(r.content)
    if not feed.entries:
        raise ValueError(f"no entries ({feed.get('bozo_exception', 'empty feed')})"[:160])
    out = []
    for e in feed.entries:
        link = safe_url(e.get("link")) or ""
        title_html = clean_html(e.get("title"))
        if not title_html or not link:
            continue
        title_text = strip_tags(title_html)
        if JUNK_TITLE.match(title_text):
            continue
        doi = _doi(e, link)
        if re.search(r"localhost|:\d{2,5}/", link) and doi:          # broken publisher links (seen on CCS)
            link = f"https://doi.org/{doi}"
        link = re.sub(r"^https?://(?:dx\.)?doi\.org/", "https://doi.org/", link)
        when = _struct_dt(e, "published_parsed", "updated_parsed", "created_parsed") \
            or parse_date(e.get("prism_publicationdate") or e.get("dc_date"))
        authors = _authors(e)
        summary = e.get("summary") or ""
        m = SD_DATE.search(summary)
        if m:                                                          # ScienceDirect packs metadata in the summary
            ma = SD_AUTHORS.search(summary)
            authors = authors or (truncate(strip_tags(ma.group(1)), 400) if ma else "")
            when = when or parse_date(m.group(1))
        raws = [summary] + [c.get("value", "") for c in e.get("content") or []]
        out.append(_record(j["id"], title_html, authors, when, link, doi,
                           _clean_abstract(raws, title_text), _image(e, link)))
    return out


_CROSSREF_LOCK = threading.Lock()   # Crossref's public API allows one request at a time per client


def fetch_crossref(s, j) -> list[dict]:
    since = (today() - dt.timedelta(days=14)).isoformat()
    with _CROSSREF_LOCK:
        for attempt in range(4):
            r = s.get(f"https://api.crossref.org/journals/{j['issn']}/works", timeout=60, params={
                "filter": f"from-created-date:{since}", "sort": "created", "order": "desc", "rows": 200,
                "select": "DOI,title,author,created,abstract,URL,type"})
            if r.status_code != 429:
                break
            time.sleep(min(30, int(r.headers.get("Retry-After") or 5) * (attempt + 1)))
        time.sleep(1)
    r.raise_for_status()
    out = []
    for it in r.json().get("message", {}).get("items", []):
        if it.get("type") not in (None, "journal-article") or not it.get("title") or JUNK_TITLE.match(it["title"][0]):
            continue
        doi = it.get("DOI")
        authors = ", ".join(" ".join(x for x in (a.get("given"), a.get("family")) if x) or a.get("name", "")
                            for a in it.get("author") or [])
        title_html = clean_html(it["title"][0])
        out.append(_record(j["id"], title_html, truncate(authors, 400),
                           parse_date((it.get("created") or {}).get("date-time")),
                           f"https://doi.org/{doi}" if doi else safe_url(it.get("URL")), doi,
                           _clean_abstract([it.get("abstract") or ""], strip_tags(title_html)), None))
    return out


def fetch_biorxiv(s, j) -> list[dict]:
    end, start = today(), today() - dt.timedelta(days=2)
    out, cursor = [], 0
    for _ in range(40):
        r = s.get(f"https://api.biorxiv.org/details/biorxiv/{start}/{end}/{cursor}", timeout=60)
        r.raise_for_status()
        d = r.json()
        coll = d.get("collection") or []
        for it in coll:
            if str(it.get("category", "")).lower() not in BIORXIV_CATEGORIES or str(it.get("version")) != "1":
                continue
            doi = it.get("doi")
            title_html = clean_html(it.get("title"))
            out.append(_record(j["id"], title_html, truncate(str(it.get("authors", "")).replace(";", ","), 400),
                               parse_date(it.get("date")), f"https://www.biorxiv.org/content/{doi}v1", doi,
                               _clean_abstract([it.get("abstract", "")], strip_tags(title_html)), None))
        msg = (d.get("messages") or [{}])[0]
        total = int(msg.get("total") or msg.get("count") or 0)
        cursor += len(coll)
        if not coll or cursor >= total:
            break
        time.sleep(0.5)
    return out


FETCHERS = {"rss": fetch_rss, "crossref": fetch_crossref, "biorxiv": fetch_biorxiv}


def run(s) -> dict:
    journals = load_json(SOURCES / "journals.json", [])
    results: list[dict] = []
    status = []
    with cf.ThreadPoolExecutor(max_workers=12) as ex:
        futs = {ex.submit(FETCHERS[j["kind"]], s, j): j for j in journals}
        for f in cf.as_completed(futs):
            j = futs[f]
            try:
                items = f.result()
                results.extend(items)
                status.append({"id": j["id"], "ok": True, "count": len(items)})
            except Exception as e:  # one broken feed must not stop the others
                log.warning("papers %s: %s", j["id"], e)
                status.append({"id": j["id"], "ok": False, "count": 0, "error": str(e)[:200]})
    added = _store(s, results, {x["id"] for x in status if x["ok"] and x["count"]})
    ok = sum(1 for x in status if x["ok"])
    log.info("papers: %d/%d sources ok, %d fetched, %d new", ok, len(journals), len(results), added)
    return {"sources": sorted(status, key=lambda x: x["id"]), "fetched": len(results), "new": added}


def _store(s, results: list[dict], ok_sources: set[str]) -> int:
    st = load_json(STATE / "papers.json", {}) or {}
    seen: dict[str, str] = st.get("seen", {})
    known_sources = set(st.get("sources", []))
    t = today()
    ts, stale = t.isoformat(), (t - dt.timedelta(days=STALE_DAYS)).isoformat()
    by_day: dict[str, list] = {}
    for r in results:
        if r["id"] in seen:
            continue
        pub = (r.get("d") or ts)[:10]
        if r["j"] not in known_sources:
            # first time this journal works: back-fill by publication date instead of dumping it all on today;
            # papers without a usable date go to the oldest day so they don't bury today's list
            day = (min(pub, ts) if pub >= stale else None) if r.get("d") else stale
        else:
            day = ts if pub >= stale else None
        seen[r["id"]] = day or ts
        if day:
            by_day.setdefault(day, []).append(r)

    try:
        n = _add_nature_images(s, [x for items in by_day.values() for x in items])
        log.info("papers: %d Nature figure images", n)
    except Exception as e:
        log.warning("nature images: %s", e)

    pdir = DATA / "papers"
    added = 0
    for day, items in by_day.items():
        path = pdir / f"{day}.json"
        existing = (load_json(path, {}) or {}).get("items", [])
        have = {x["id"] for x in existing}
        new = [x for x in items if x["id"] not in have]
        added += len(new)
        merged = sorted(existing + new, key=lambda x: x.get("d") or "", reverse=True)
        save_json(path, {"date": day, "items": merged})

    cutoff = (t - dt.timedelta(days=KEEP_DAYS)).isoformat()
    days = []
    for p in sorted(pdir.glob("????-??-??.json"), reverse=True):
        if p.stem < cutoff:
            p.unlink()
            continue
        days.append({"date": p.stem, "count": len((load_json(p, {}) or {}).get("items", []))})
    save_json(pdir / "index.json", {"days": days})

    keep = (t - dt.timedelta(days=SEEN_DAYS)).isoformat()
    save_json(STATE / "papers.json", {"sources": sorted(known_sources | ok_sources),
                                      "seen": {k: v for k, v in seen.items() if v >= keep}})
    return added
