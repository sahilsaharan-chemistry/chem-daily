"""Chemistry jobs: company career boards with public JSON APIs (Greenhouse, Lever, Ashby, SmartRecruiters)
filtered to chemistry-relevant titles, plus academic job-board RSS feeds."""
from __future__ import annotations

import concurrent.futures as cf
import datetime as dt
import re

import feedparser

from .common import (DATA, SOURCES, STATE, iso, load_json, log, now_utc, parse_date, safe_url, save_json,
                     strip_tags, today, truncate)

ACADEMIC_KEEP_DAYS = 60
INCLUDE = re.compile(
    r"chemist|chemistry|chemical|synthe[st]|medicinal|analytical|formulation|process (?:development|engineer|scien)"
    r"|\bCMC\b|polymer|materials? scien|spectroscop|chromatograph|\bHPLC\b|mass spec|\bNMR\b|crystal|catalys"
    r"|electrochem|electrolyte|battery|cell (?:chemistry|development)|organic|inorganic|biochem|protein scien|peptide"
    r"|oligonucleotide|radiochem|radioligand|toxicolog|\bDMPK\b|\bADME\b|pharmaceutic|drug (?:product|substance|discovery)"
    r"|\bQC\b|quality control|laboratory|\blab\b|research associate|research scientist|\bscientist\b|postdoc|\bR&D\b",
    re.I)
EXCLUDE = re.compile(
    r"sales|account (?:manager|executive)|marketing|business development|recruit|financ|legal|counsel|software"
    r"|data (?:engineer|scientist)|machine learning|\bML\b|human resources|\bHR\b|payroll|accountant|attorney|paralegal"
    r"|assistant to|customer|commercial|medical science liaison|\bMSL\b|clinical research associate|nurse|physician"
    r"|don't see|general application|talent (?:pool|community)", re.I)


def _keep(title: str) -> bool:
    return bool(INCLUDE.search(title)) and not EXCLUDE.search(title)


def _job(src, native_id, title, employer, location, when, url, kind="Industry", remote=False):
    url = safe_url(url)
    if not (title and url):
        return None
    return {"id": f"{src}:{native_id}", "title": truncate(strip_tags(title), 200), "employer": employer,
            "location": truncate(strip_tags(location or ""), 120), "date": (iso(when) or "")[:10],
            "url": url, "kind": kind, "remote": bool(remote) or bool(re.search(r"remote", location or "", re.I)),
            "source": src.split(":")[0]}


def greenhouse(s, c):
    r = s.get(f"https://boards-api.greenhouse.io/v1/boards/{c['slug']}/jobs", timeout=40)
    r.raise_for_status()
    return [_job(f"gh:{c['slug']}", j["id"], j.get("title"), c["name"], (j.get("location") or {}).get("name"),
                 parse_date(j.get("first_published") or j.get("updated_at")), j.get("absolute_url"))
            for j in r.json().get("jobs", []) if _keep(j.get("title", ""))]


def lever(s, c):
    r = s.get(f"https://api.lever.co/v0/postings/{c['slug']}", params={"mode": "json"}, timeout=40)
    r.raise_for_status()
    return [_job(f"lever:{c['slug']}", j["id"], j.get("text"), c["name"], (j.get("categories") or {}).get("location"),
                 parse_date(j.get("createdAt")), j.get("hostedUrl"), remote=j.get("workplaceType") == "remote")
            for j in r.json() if _keep(j.get("text", ""))]


def ashby(s, c):
    r = s.get(f"https://api.ashbyhq.com/posting-api/job-board/{c['slug']}", timeout=40)
    r.raise_for_status()
    return [_job(f"ashby:{c['slug']}", j["id"], j.get("title"), c["name"], j.get("location"),
                 parse_date(j.get("publishedAt")), j.get("jobUrl"), remote=j.get("isRemote"))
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
                out.append(_job(f"sr:{c['slug']}", j["id"], j.get("name"), (j.get("company") or {}).get("name") or c["name"],
                                loc.get("fullLocation") or ", ".join(x for x in (loc.get("city"), loc.get("country", "").upper()) if x),
                                parse_date(j.get("releasedDate")), f"https://jobs.smartrecruiters.com/{c['slug']}/{j['id']}",
                                remote=loc.get("remote")))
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
            out.append(_job(f"{f['id']}:{m.group(1)}", m.group(1), title, employer, location,
                            parse_date(e.get("published")), link, kind="Academic & research"))
        if not fresh:
            break
    return out


ATS = {"greenhouse": greenhouse, "lever": lever, "ashby": ashby, "smartrecruiters": smartrecruiters}


def run(s) -> dict:
    companies = load_json(SOURCES / "companies.json", [])
    feeds = load_json(SOURCES / "job_feeds.json", [])
    prev = {j["id"]: j for j in (load_json(DATA / "jobs.json", {}) or {}).get("items", [])}
    tasks = [(f"{c['ats']}:{c['slug']}", c["name"], ATS[c["ats"]], c) for c in companies if c["ats"] in ATS]
    tasks += [(f"rss:{f['id']}", f["name"], madgex_rss, f) for f in feeds]
    jobs, status = {}, []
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
                j["board"] = sid
                jobs[j["id"]] = j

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
    log.info("jobs: %d/%d boards ok, %d jobs", ok, len(status), len(items))
    return {"sources": sorted(status, key=lambda x: x["id"]), "count": len(items)}
