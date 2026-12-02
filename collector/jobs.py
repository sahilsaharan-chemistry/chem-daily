"""Chemistry jobs: company career boards with public JSON APIs (Greenhouse, Lever, Ashby, SmartRecruiters)
filtered to chemistry-relevant titles, plus academic job-board RSS feeds."""
from __future__ import annotations

import concurrent.futures as cf
import datetime as dt
import html
import os
import re
import time
from urllib.parse import quote_plus

import feedparser

from .common import (DATA, SOURCES, STATE, iso, load_json, log, now_utc, parse_date, safe_url, save_json,
                     short_hash, strip_tags, today, truncate)

ACADEMIC_KEEP_DAYS = 60
INCLUDE = re.compile(
    r"chemist|chemistry|chemical|synthe[st]|medicinal|analytical|formulation|process (?:development|engineer|scien)"
    r"|\bCMC\b|polymer|materials? scien|spectroscop|chromatograph|\bHPLC\b|mass spec|\bNMR\b|crystal|catalys"
    r"|electrochem|electrolyte|battery|cell (?:chemistry|development)|organic|inorganic|biochem|protein scien|peptide"
    r"|oligonucleotide|radiochem|radioligand|toxicolog|\bDMPK\b|\bADME\b|pharmaceutic|drug (?:product|substance|discovery)"
    r"|\bQC\b|quality control|laboratory|\blab\b|research associate|research scientist|\bscientist\b|postdoc|\bR&D\b"
    r"|electrode|cell (?:design|engineer|test|manufactur)|materials engineer|fuel cell|electrolyz",
    re.I)
EXCLUDE = re.compile(
    r"sales|account (?:manager|executive)|marketing|business development|recruit|financ|legal|counsel|software"
    r"|data (?:engineer|scientist)|machine learning|\bML\b|human resources|\bHR\b|payroll|accountant|attorney|paralegal"
    r"|assistant to|customer|commercial|medical science liaison|\bMSL\b|clinical research associate|nurse|physician"
    r"|don't see|general application|talent (?:pool|community)", re.I)


# "My field": sources/my_field.json lists the terms that define the user's research area
FIELD = load_json(SOURCES / "my_field.json", {}) or {}
STRONG = [t.lower() for t in FIELD.get("strong", [])]
WEAK = [t.lower() for t in FIELD.get("weak", [])]
POSTDOC_RE = re.compile(r"post-?doc|postdoctoral|post-doctoral", re.I)
# industry jobs count as "my field" only for research/technical roles a PhD chemist would apply to
ROLE_OK = re.compile(
    r"scien|chemist|research|\bR&D\b|electrochem|materials? (?:engineer|develop|scien)|cell (?:engineer|design|develop|test|chem)"
    r"|process (?:engineer|develop)|development engineer|technolog|characteri[sz]|analytical|catalys|electrode|electrolyte"
    r"|anode|cathode|membrane|corrosion|intern|co-op|fellow|postdoc", re.I)
ROLE_BAD = re.compile(
    r"manager|director|planner|supply|procure|asset|network|mechanical|electrical|electronic|firmware|software|technician"
    r"|operator|production|buyer|facilit|\bEHS\b|safety|logistic|warehouse|sourcing|financ|account|sales|recruit", re.I)
ACADEMIC_POSTDOC_RE = re.compile(r"research (?:fellow|associate)|research scientist", re.I)

# internships: who can apply as an international (F-1) student is read from the posting text
INTERN_RE = re.compile(r"\bintern(?:ship)?s?\b|\bco-?op\b|summer (?:student|associate|scholar|research|program)", re.I)
PHD_RE = re.compile(r"\bph\.?\s?d\b|doctoral|graduate student|\bM\.?S\.?/Ph", re.I)
VISA_BLOCK_RE = re.compile(
    r"u\.?\s?s\.? citizens?(?:hip)?\b(?! status)|united states citizens?(?:hip)?\b(?! status)|citizenship (?:is )?required"
    r"|\bu\.?\s?s\.? persons?\b|\bITAR\b|export[- ]control|security clearance|permanent residen|green card", re.I)
NO_SPONSOR_RE = re.compile(
    r"(?:not|unable to|will not|won't|cannot|does not|do not)\s+(?:be able to\s+)?(?:offer\s+|provide\s+)?(?:visa\s+|immigration\s+)?sponsor"
    r"|without (?:the need for )?(?:current or future |now or in the future )?(?:visa |employer |immigration )?sponsorship"
    r"|no (?:visa |immigration )?sponsorship", re.I)
VISA_OK_RE = re.compile(r"\bCPT\b|\bOPT\b|curricular practical training|\bF-?1\b|international students"
                        r"|visa sponsorship (?:is )?available|will sponsor|sponsorship (?:is )?available", re.I)
US_STATES = ("AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA "
             "RI SC SD TN TX UT VT VA WA WV WI WY DC").split()
US_RE = re.compile(r"united states|\bUSA\b|\bU\.S\.|\bUS\b|, (?:" + "|".join(US_STATES) + r")\b|alabama|alaska|arizona|arkansas|california"
                   r"|colorado|connecticut|delaware|florida|georgia(?!n)|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana"
                   r"|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire"
                   r"|new jersey|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|rhode island"
                   r"|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|washington|wisconsin|wyoming", re.I)


def _intern_flags(rec: dict, title: str, desc: str, partial: bool = False) -> None:
    if not INTERN_RE.search(title):
        return
    rec["intern"] = True
    if PHD_RE.search(title) or PHD_RE.search(desc or ""):
        rec["phd"] = True
    if desc:
        visa = ("blocked" if VISA_BLOCK_RE.search(desc) else "nosponsor" if NO_SPONSOR_RE.search(desc)
                else "ok" if VISA_OK_RE.search(desc) else "unstated")
        if not (partial and visa == "unstated"):     # a snippet that says nothing doesn't mean the posting says nothing
            rec["visa"] = visa


def _keep(title: str) -> bool:
    return (bool(INCLUDE.search(title)) or any(k in title.lower() for k in STRONG)) and not EXCLUDE.search(title)


def field_score(title: str, desc: str = "") -> int:
    """3 per field term in the title, 1 per distinct field term in the description (max 4), 1 per weaker term in the title."""
    t, d = title.lower(), (desc or "").lower()
    return 3 * sum(k in t for k in STRONG) + min(4, sum(k in d for k in STRONG)) + sum(k in t for k in WEAK)


def _job(src, native_id, title, employer, location, when, url, kind="Industry", remote=False, desc="", partial=False):
    url = safe_url(url)
    if not (title and url):
        return None
    title = truncate(strip_tags(title), 200)
    rec = {"id": f"{src}:{native_id}", "title": title, "employer": employer,
           "location": truncate(strip_tags(location or ""), 120), "date": (iso(when) or "")[:10],
           "url": url, "kind": kind, "remote": bool(remote) or bool(re.search(r"remote", location or "", re.I)),
           "source": src.split(":")[0]}
    if field_score(title, desc) >= 2 and (kind != "Industry" or (ROLE_OK.search(title) and not ROLE_BAD.search(title))):
        rec["field"] = True
    if POSTDOC_RE.search(title) or (kind != "Industry" and ACADEMIC_POSTDOC_RE.search(title)):
        rec["postdoc"] = True
    if US_RE.search(rec["location"]):
        rec["us"] = True
    if kind == "Industry":
        _intern_flags(rec, title, desc, partial)
    return rec


def _text(h: str | None) -> str:
    return strip_tags(html.unescape(h or ""))


def greenhouse(s, c):
    r = s.get(f"https://boards-api.greenhouse.io/v1/boards/{c['slug']}/jobs", params={"content": "true"}, timeout=60)
    r.raise_for_status()
    return [_job(f"gh:{c['slug']}", j["id"], j.get("title"), c["name"], (j.get("location") or {}).get("name"),
                 parse_date(j.get("first_published") or j.get("updated_at")), j.get("absolute_url"), desc=_text(j.get("content")))
            for j in r.json().get("jobs", []) if _keep(j.get("title", ""))]


def lever(s, c):
    r = s.get(f"https://api.lever.co/v0/postings/{c['slug']}", params={"mode": "json"}, timeout=40)
    r.raise_for_status()
    return [_job(f"lever:{c['slug']}", j["id"], j.get("text"), c["name"], (j.get("categories") or {}).get("location"),
                 parse_date(j.get("createdAt")), j.get("hostedUrl"), remote=j.get("workplaceType") == "remote",
                 desc=" ".join([j.get("descriptionPlain") or ""] + [_text(x.get("content")) for x in j.get("lists") or []]))
            for j in r.json() if _keep(j.get("text", ""))]


def ashby(s, c):
    r = s.get(f"https://api.ashbyhq.com/posting-api/job-board/{c['slug']}", timeout=40)
    r.raise_for_status()
    return [_job(f"ashby:{c['slug']}", j["id"], j.get("title"), c["name"], j.get("location"),
                 parse_date(j.get("publishedAt")), j.get("jobUrl"), remote=j.get("isRemote"),
                 desc=j.get("descriptionPlain") or _text(j.get("descriptionHtml")))
            for j in r.json().get("jobs", []) if j.get("isListed", True) and _keep(j.get("title", ""))]


def smartrecruiters(s, c):
    out, offset = [], 0
    for _ in range(25):
        r = s.get(f"https://api.smartrecruiters.com/v1/companies/{c['slug']}/postings",
                  params={"limit": 100, "offset": offset}, timeout=40)
        r.raise_for_status()
        d = r.json()
        for j in d.get("content", []):
            if _keep(j.get("name", "")):
                loc = j.get("location") or {}
                desc = ""
                if INTERN_RE.search(j.get("name", "")):
                    try:
                        ad = s.get(f"https://api.smartrecruiters.com/v1/companies/{c['slug']}/postings/{j['id']}", timeout=30).json()
                        desc = " ".join(_text((sec or {}).get("text")) for sec in ((ad.get("jobAd") or {}).get("sections") or {}).values())
                    except Exception as e:
                        log.debug("smartrecruiters detail %s: %s", j["id"], e)
                out.append(_job(f"sr:{c['slug']}", j["id"], j.get("name"), (j.get("company") or {}).get("name") or c["name"],
                                loc.get("fullLocation") or ", ".join(x for x in (loc.get("city"), loc.get("country", "").upper()) if x),
                                parse_date(j.get("releasedDate")), f"https://jobs.smartrecruiters.com/{c['slug']}/{j['id']}",
                                remote=loc.get("remote"), desc=desc))
        offset += len(d.get("content", []))
        if not d.get("content") or offset >= int(d.get("totalFound") or 0):
            break
    return out


def madgex_rss(s, f):
    out, seen = [], set()
    for page in range(1, int(f.get("pages", 1)) + 1):
        r = s.get(f["url"] + (f"&page={page}" if page > 1 else ""), timeout=40)
        r.raise_for_status()
        entries = feedparser.parse(r.content).entries
        fresh = 0
        for e in entries:
            link = re.sub(r"\?.*$", "", e.get("link", ""))
            m = re.search(r"/job/(\d+)/", link)
            if not m or m.group(1) in seen:
                continue
            seen.add(m.group(1))
            fresh += 1
            employer, _, title = e.get("title", "").partition(": ")
            if not title:
                employer, title = "", employer
            desc_lines = [x.strip() for x in re.split(r"\n+", e.get("summary", "")) if x.strip()]
            location = desc_lines[-1] if desc_lines and len(desc_lines[-1]) < 90 else ""
            job = _job(f"{f['id']}:{m.group(1)}", m.group(1), title, employer, location,
                       parse_date(e.get("published")), link, kind="Academic & research", desc=strip_tags(e.get("summary", "")))
            # found by a board search for one of the user's own field terms: the posting itself matched, so accept it
            # when the listing also shows a field term or is a chemistry post (drops e.g. robotics jobs mentioning batteries)
            if job and f.get("trusted") and (field_score(title, strip_tags(e.get("summary", ""))) >= 1 or "chem" in title.lower()):
                job["field"] = True
            out.append(job)
        if not fresh:
            break
    return out


# --- job-search APIs (free keys; set as GitHub secrets). They collect postings from many company career sites. ---------
APIS = load_json(SOURCES / "job_apis.json", {}) or {}
ACADEMIC_EMPLOYER = re.compile(r"universit|college|institute of technology|national lab|laborator(?:y|ies)\b|school of|hospital", re.I)


def _aggregated(src, native_id, title, company, location, when, url, desc):
    title = strip_tags(title or "")
    if not (_keep(title) or field_score(title, desc) >= 2):
        return None
    kind = "Academic & research" if ACADEMIC_EMPLOYER.search(company or "") else "Industry"
    return _job(src, native_id or short_hash(url or title), title, company or "", location, when, url, kind=kind,
                desc=desc, partial=True)


def _keyed_request(s, method: str, url: str, **kw):
    """Requests whose URL contains an API key: never let the URL (and so the key) into an error message,
    because error messages end up in the public status file."""
    try:
        r = s.request(method, url, **kw)
    except Exception as e:
        raise RuntimeError(f"request failed ({type(e).__name__})") from None
    if not r.ok:
        raise RuntimeError(f"HTTP {r.status_code}")
    try:
        return r.json()
    except ValueError:
        raise RuntimeError("response was not JSON") from None


def adzuna(s, cfg):
    app_id, app_key = os.environ.get("ADZUNA_APP_ID", "").strip(), os.environ.get("ADZUNA_APP_KEY", "").strip()
    out = []
    for q in APIS.get("queries", []):
        d = _keyed_request(s, "GET", "https://api.adzuna.com/v1/api/jobs/us/search/1", timeout=40, params={
            "app_id": app_id, "app_key": app_key, "what": q, "results_per_page": 50, "sort_by": "date",
            "max_days_old": APIS.get("max_days_old", 30), "content-type": "application/json"})
        for j in d.get("results", []):
            out.append(_aggregated("adzuna", j.get("id"), j.get("title"), (j.get("company") or {}).get("display_name"),
                                   (j.get("location") or {}).get("display_name"), parse_date(j.get("created")),
                                   j.get("redirect_url"), strip_tags(j.get("description"))))
        time.sleep(1.5)                     # free tier: stay well under 25 calls a minute
    return out


def jooble(s, cfg):
    key = os.environ.get("JOOBLE_API_KEY", "").strip()
    out = []
    for q in APIS.get("queries", []):
        d = _keyed_request(s, "POST", f"https://jooble.org/api/{key}", json={"keywords": q, "location": "USA", "page": "1"},
                           headers={"Content-Type": "application/json"}, timeout=40)
        for j in d.get("jobs", []):
            out.append(_aggregated("jooble", str(j.get("id") or ""), j.get("title"), j.get("company"), j.get("location"),
                                   parse_date(j.get("updated")), j.get("link"), strip_tags(j.get("snippet"))))
        time.sleep(1)
    return out


ATS = {"greenhouse": greenhouse, "lever": lever, "ashby": ashby, "smartrecruiters": smartrecruiters}


def run(s) -> dict:
    companies = load_json(SOURCES / "companies.json", [])
    feeds = load_json(SOURCES / "job_feeds.json", [])
    prev = {j["id"]: j for j in (load_json(DATA / "jobs.json", {}) or {}).get("items", [])}
    tasks = [(f"{c['ats']}:{c['slug']}", c["name"], ATS[c["ats"]], c) for c in companies if c["ats"] in ATS]
    tasks += [(f"rss:{f['id']}", f["name"], madgex_rss, f) for f in feeds]
    api_status = []
    if os.environ.get("ADZUNA_APP_ID") and os.environ.get("ADZUNA_APP_KEY"):
        tasks.append(("api:adzuna", "Adzuna job search", adzuna, {}))
    else:
        api_status.append({"id": "api:adzuna", "label": "Adzuna job search", "ok": False, "count": 0,
                           "error": "not set up (add ADZUNA_APP_ID and ADZUNA_APP_KEY secrets)"})
    if os.environ.get("JOOBLE_API_KEY"):
        tasks.append(("api:jooble", "Jooble job search", jooble, {}))
    else:
        api_status.append({"id": "api:jooble", "label": "Jooble job search", "ok": False, "count": 0,
                           "error": "not set up (add the JOOBLE_API_KEY secret)"})
    names = {f["id"]: f["name"] for f in feeds}
    for b in FIELD.get("postdoc_boards", []):        # extra searches on the academic boards for the user's field
        for q, trusted in (FIELD.get("postdoc_queries") or {}).items():
            f = {"id": b["id"], "url": f"{b['base']}?keywords={quote_plus(q)}", "pages": 2, "trusted": trusted}
            tasks.append((f"field:{b['id']}:{q}", f"{names.get(b['id'], b['id'])}: {q}", madgex_rss, f))
    jobs, status = {}, api_status
    with cf.ThreadPoolExecutor(max_workers=12) as ex:
        futs = {ex.submit(fn, s, arg): (sid, name, arg) for sid, name, fn, arg in tasks}
        for fu in cf.as_completed(futs):
            sid, name, arg = futs[fu]
            try:
                items = [j for j in fu.result() if j]
                status.append({"id": sid, "label": name, "ok": True, "count": len(items)})
            except Exception as e:
                log.warning("jobs %s: %s", sid, e)
                # keep this board's jobs from last time instead of dropping them
                items = [j for j in prev.values() if j.get("board") == sid]
                status.append({"id": sid, "label": name, "ok": False, "count": len(items), "error": str(e)[:200]})
            for j in items:
                j.setdefault("board", sid)
                old = jobs.get(j["id"])
                if old:                      # same posting from two searches: keep the flags from both
                    for flag in ("field", "postdoc"):
                        if old.get(flag) or j.get(flag):
                            j[flag] = True
                jobs[j["id"]] = j

    norm = lambda t: re.sub(r"[^a-z0-9]+", " ", (t or "").lower()).strip()
    direct = {(norm(j["title"]), norm(j["employer"])) for j in jobs.values() if j["source"] not in ("adzuna", "jooble")}
    seen_pairs = set()
    for jid in [k for k, j in jobs.items() if j["source"] in ("adzuna", "jooble")]:
        pair = (norm(jobs[jid]["title"]), norm(jobs[jid]["employer"]))
        if pair in direct or pair in seen_pairs:
            del jobs[jid]
        else:
            seen_pairs.add(pair)

    # academic boards only show their newest postings: keep earlier ones until they are 60 days old
    cutoff = (today() - dt.timedelta(days=ACADEMIC_KEEP_DAYS)).isoformat()
    for j in prev.values():
        if j["kind"] != "Industry" and j["id"] not in jobs and j.get("date", "") >= cutoff:
            jobs[j["id"]] = j

    st = load_json(STATE / "jobs.json", {}) or {}
    seen: dict = st.get("seen", {})
    ts = today().isoformat()
    first_run = not seen
    for j in jobs.values():
        seen.setdefault(j["id"], (j.get("date") or ts) if first_run else ts)
        j["seen"] = seen[j["id"]]
    items = sorted(jobs.values(), key=lambda j: (j["seen"], j.get("date", "")), reverse=True)
    save_json(DATA / "jobs.json", {"generatedAt": now_utc().isoformat(timespec="seconds"), "items": items})
    save_json(STATE / "jobs.json", {"seen": {k: v for k, v in seen.items() if k in jobs}})
    ok = sum(1 for x in status if x["ok"])
    nf = sum(1 for j in items if j.get("field"))
    ni = [j for j in items if j.get("intern")]
    log.info("jobs: %d internships (%d in the US, %d citizenship-restricted, %d PhD-level)", len(ni),
             sum(1 for j in ni if j.get("us")), sum(1 for j in ni if j.get("visa") == "blocked"), sum(1 for j in ni if j.get("phd")))
    log.info("jobs: %d/%d boards ok, %d jobs, %d in your field (%d postdocs)", ok, len(status), len(items), nf,
             sum(1 for j in items if j.get("field") and j.get("postdoc")))
    return {"sources": sorted(status, key=lambda x: x["id"]), "count": len(items), "field": nf}
