"""New chemistry patents (US applications and grants) from the USPTO Open Data Portal API.

Needs a free API key (https://data.uspto.gov/apis/getting-started) stored as the GitHub secret USPTO_API_KEY.
Without it this section is simply marked "not set up" on the site.
"""
from __future__ import annotations

import datetime as dt
import os
import time

from .common import DATA, load_json, log, now_utc, save_json, today

API = "https://api.uspto.gov/api/v1/patent/applications/search"
WINDOW_DAYS = 10          # look-back each run (covers a missed run or two)
KEEP_DAYS = 56            # patents shown on the site (8 weeks)
MAX_PAGES = 40            # 100 per page
# CPC prefixes that count as chemistry: organic, biochemistry/peptides, polymers, medicinal preparations,
# dyes/coatings, inorganic, catalysts/separations, batteries
CPC_PREFIXES = ("C07", "C08", "C09", "C01", "C05", "C06", "C10", "C12P", "A61K31", "A61K38", "A61K47", "A61P",
                "A01N", "B01J", "H01M")
CPC_LABELS = {"C07": "Organic chemistry", "C08": "Polymers", "C09": "Dyes & coatings", "C01": "Inorganic",
              "C05": "Fertilizers", "C06": "Explosives", "C10": "Fuels", "C12P": "Fermentation",
              "A61K": "Medicinal", "A61P": "Medicinal", "A01N": "Agrochemicals", "B01J": "Catalysis",
              "H01M": "Batteries"}


def _get(d: dict, *paths, default=None):
    for p in paths:
        cur = d
        for k in p.split("."):
            cur = cur.get(k) if isinstance(cur, dict) else None
        if cur not in (None, "", []):
            return cur
    return default


def _area(cpcs: list[str]) -> str:
    for c in cpcs:
        for pre, label in CPC_LABELS.items():
            if c.replace(" ", "").startswith(pre):
                return label
    return "Chemistry"


def _search(s, key: str, field: str, start: str, end: str) -> list[dict]:
    out = []
    for page in range(MAX_PAGES):
        r = s.get(API, headers={"X-API-KEY": key, "Accept": "application/json"}, timeout=60, params={
            "q": f"applicationMetaData.{field}:[{start} TO {end}]",
            "offset": page * 100, "limit": 100, "sort": f"applicationMetaData.{field} desc"})
        if r.status_code == 404:          # the API answers 404 when nothing matches
            break
        r.raise_for_status()
        d = r.json()
        bag = d.get("patentFileWrapperDataBag") or d.get("results") or []
        out.extend(bag)
        if len(bag) < 100 or len(out) >= int(d.get("count") or 0):
            break
        time.sleep(1.2)                   # stay well under the rate limit
    return out


def _record(x: dict, kind: str) -> dict | None:
    m = x.get("applicationMetaData") or x
    cpcs = [str(c).strip() for c in (_get(m, "cpcClassificationBag", default=[]) or [])]
    if not any(c.replace(" ", "").startswith(CPC_PREFIXES) for c in cpcs):
        return None
    appno = x.get("applicationNumberText") or _get(m, "applicationNumberText", default="")
    if kind == "grant":
        number = _get(m, "patentNumber", default="")
        date = _get(m, "grantDate", default="")
        display = f"US {number}" if number else ""
        url = f"https://ppubs.uspto.gov/pubwebapp/external.html?q={number}.pn.&db=USPAT" if number else ""
    else:
        number = _get(m, "earliestPublicationNumber", "publicationNumber", default="")
        date = _get(m, "earliestPublicationDate", "publicationDate", default="")
        display = number
        digits = "".join(ch for ch in str(number) if ch.isdigit())
        url = f"https://ppubs.uspto.gov/pubwebapp/external.html?q={digits[:11]}.pn.&db=US-PGPUB" if digits else ""
    if not (number and date):
        return None
    applicant = _get(m, "firstApplicantName", "applicantBag.0.applicantNameText", default="")
    if not applicant and isinstance(m.get("applicantBag"), list) and m["applicantBag"]:
        applicant = m["applicantBag"][0].get("applicantNameText", "")
    return {
        "id": f"{kind}:{number}", "kind": "Granted patent" if kind == "grant" else "Application",
        "number": display, "date": str(date)[:10], "title": str(_get(m, "inventionTitle", default="")).strip().capitalize(),
        "applicant": applicant, "inventor": _get(m, "firstInventorName", default=""),
        "cpc": cpcs[:6], "area": _area(cpcs), "appno": appno, "url": url,
        "google": f"https://patents.google.com/patent/{str(number).replace(' ', '')}" if kind != "grant" else
                  f"https://patents.google.com/patent/US{number}",
    }


def run(s) -> dict:
    key = os.environ.get("USPTO_API_KEY", "").strip()
    prev = load_json(DATA / "patents.json", {}) or {}
    if not key:
        prev.update({"configured": False, "generatedAt": now_utc().isoformat(timespec="seconds")})
        prev.setdefault("items", [])
        save_json(DATA / "patents.json", prev)
        log.info("patents: no USPTO_API_KEY set, skipped")
        return {"sources": [{"id": "uspto", "label": "USPTO Open Data Portal", "ok": False, "count": 0,
                             "error": "not set up (add the USPTO_API_KEY secret)"}]}
    t = today()
    start, end = (t - dt.timedelta(days=WINDOW_DAYS)).isoformat(), t.isoformat()
    items = {x["id"]: x for x in prev.get("items", [])}
    status = []
    for kind, field in (("application", "earliestPublicationDate"), ("grant", "grantDate")):
        try:
            found = [r for r in (_record(x, kind) for x in _search(s, key, field, start, end)) if r]
            for r in found:
                items[r["id"]] = r
            status.append({"id": f"uspto-{kind}", "label": f"USPTO {kind}s", "ok": True, "count": len(found)})
        except Exception as e:
            log.warning("patents %s: %s", kind, e)
            status.append({"id": f"uspto-{kind}", "label": f"USPTO {kind}s", "ok": False, "count": 0, "error": str(e)[:200]})
    cutoff = (t - dt.timedelta(days=KEEP_DAYS)).isoformat()
    keep = sorted((x for x in items.values() if x["date"] >= cutoff), key=lambda x: x["date"], reverse=True)
    save_json(DATA / "patents.json", {"configured": True, "generatedAt": now_utc().isoformat(timespec="seconds"),
                                      "items": keep})
    log.info("patents: %s", ", ".join(f"{x['id']}={x['count']}" for x in status))
    return {"sources": status}
