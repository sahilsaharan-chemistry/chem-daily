"""New drugs: FDA novel approvals (openFDA, Type 1 = new molecular entity / new biologic) and newly posted
industry drug trials from ClinicalTrials.gov (code-named candidates flagged)."""
from __future__ import annotations

import datetime as dt
import re
import time
from urllib.parse import quote

from .common import DATA, STATE, load_json, log, now_utc, parse_date, save_json, today

FDA_DAYS = 365
TRIAL_DAYS = 45
CODE_RE = re.compile(r"\b[A-Z]{1,6}[- ]?\d{3,}[A-Z]?\b")
PUG = "https://pubchem.ncbi.nlm.nih.gov/rest/pug"
STRUCT_DIR = DATA / "struct"
LOOKUPS_PER_RUN = 400     # PubChem asks for <= 5 requests/second; we stay well below
PHASES = {"EARLY_PHASE1": "Phase 0/1", "PHASE1": "Phase 1", "PHASE2": "Phase 2", "PHASE3": "Phase 3", "PHASE4": "Phase 4"}


def _title(s: str) -> str:
    """FDA data is upper-case; make it readable without wrecking codes like 'F-18' or 'HCl'."""
    if not s:
        return ""
    words = []
    for w in s.split(" "):
        words.append(w if re.search(r"\d", w) and len(w) <= 6 else w.capitalize() if w.isupper() else w)
    return " ".join(words).replace(" And ", " and ").replace(" Of ", " of ")


def fda_approvals(s) -> list[dict]:
    t = today()
    start = (t - dt.timedelta(days=FDA_DAYS)).strftime("%Y%m%d")
    r = s.get("https://api.fda.gov/drug/drugsfda.json", timeout=60, params={
        "search": f'submissions.submission_class_code:"TYPE 1" AND submissions.submission_status_date:[{start} TO {t:%Y%m%d}]',
        "limit": 1000})
    r.raise_for_status()
    out = {}
    for x in r.json().get("results", []):
        app = x.get("application_number", "")
        for sub in x.get("submissions") or []:
            if (sub.get("submission_type") == "ORIG" and sub.get("submission_status") == "AP"
                    and str(sub.get("submission_class_code", "")).startswith("TYPE 1")
                    and sub.get("submission_status_date", "") >= start):
                p = (x.get("products") or [{}])[0]
                ing = ", ".join(a.get("name", "") for a in p.get("active_ingredients") or [])
                generic = _title(ing) or _title(", ".join((x.get("openfda") or {}).get("generic_name", [])))
                # biologics carry a 4-letter FDA suffix ("-gaks"); PubChem knows the core name
                core = re.sub(r"-[a-z]{4}\b", "", ing.lower()).split(",")[0].strip()
                num = re.sub(r"\D", "", app)
                out[app] = {
                    "id": app, "name": generic, "brand": _title(p.get("brand_name", "")),
                    "sponsor": _title(x.get("sponsor_name", "")), "date": parse_date(sub["submission_status_date"]).date().isoformat(),
                    "kind": "Biologic (BLA)" if app.startswith("BLA") else "Small molecule / NDA",
                    "priority": (sub.get("review_priority") or "").title(),
                    "route": _title(p.get("route", "")), "form": _title(p.get("dosage_form", "")),
                    "lookup": core if app.startswith("NDA") else "",
                    "url": f"https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo={num}",
                }
    return sorted(out.values(), key=lambda d: d["date"], reverse=True)


def new_trials(s) -> list[dict]:
    since = (today() - dt.timedelta(days=TRIAL_DAYS)).isoformat()
    params = {
        "filter.advanced": (f"AREA[StudyFirstPostDate]RANGE[{since},MAX] AND AREA[LeadSponsorClass]INDUSTRY "
                            "AND AREA[InterventionType]DRUG AND AREA[StudyType]INTERVENTIONAL "
                            "AND (AREA[Phase]EARLY_PHASE1 OR AREA[Phase]PHASE1 OR AREA[Phase]PHASE2 OR AREA[Phase]PHASE3)"),
        "fields": "NCTId,BriefTitle,Phase,LeadSponsorName,InterventionName,InterventionType,Condition,"
                  "StudyFirstPostDate,OverallStatus",
        "pageSize": 1000, "sort": "StudyFirstPostDate:desc",
    }
    out, token = [], None
    for _ in range(10):
        if token:
            params["pageToken"] = token
        r = s.get("https://clinicaltrials.gov/api/v2/studies", params=params, timeout=60)
        r.raise_for_status()
        d = r.json()
        for st in d.get("studies", []):
            ps = st.get("protocolSection", {})
            drugs = [i.get("name", "") for i in (ps.get("armsInterventionsModule") or {}).get("interventions", [])
                     if i.get("type") == "DRUG" and not re.search(r"placebo", i.get("name", ""), re.I)]
            if not drugs:
                continue
            nct = ps.get("identificationModule", {}).get("nctId")
            phases = [PHASES.get(p, p) for p in (ps.get("designModule") or {}).get("phases", [])]
            codes = sorted({m.group(0) for dname in drugs for m in CODE_RE.finditer(dname)})
            out.append({
                "id": nct, "title": ps.get("identificationModule", {}).get("briefTitle", ""),
                "drugs": drugs[:6], "codes": codes[:6], "candidate": bool(codes),
                "phase": " / ".join(phases), "sponsor": (ps.get("sponsorCollaboratorsModule") or {}).get("leadSponsor", {}).get("name", ""),
                "conditions": (ps.get("conditionsModule") or {}).get("conditions", [])[:4],
                "date": (ps.get("statusModule") or {}).get("studyFirstPostDateStruct", {}).get("date", ""),
                "status": (ps.get("statusModule") or {}).get("overallStatus", "").replace("_", " ").title(),
                "url": f"https://clinicaltrials.gov/study/{nct}",
            })
        token = d.get("nextPageToken")
        if not token:
            break
    return out


def add_structures(s, records: list[dict], name_of) -> int:
    """Look compounds up on PubChem by name and keep a local PNG of each structure (data/struct/<cid>.png),
    so the site never hammers PubChem. Name -> CID results are cached in state/pubchem.json."""
    cache = load_json(STATE / "pubchem.json", {}) or {}
    t = today().isoformat()
    retry_before = (today() - dt.timedelta(days=30)).isoformat()
    budget, found, refused = LOOKUPS_PER_RUN, 0, 0
    STRUCT_DIR.mkdir(parents=True, exist_ok=True)
    for rec in records:
        name = (name_of(rec) or "").strip()
        if not name:
            continue
        k = name.lower()
        c = cache.get(k)
        if c is None or (c.get("cid") is None and c.get("at", "") < retry_before):
            if budget <= 0 or refused >= 4:      # PubChem is throttling us: try the rest next run
                continue
            budget -= 1
            try:
                r = s.get(f"{PUG}/compound/name/{quote(name, safe='')}/cids/TXT", timeout=20)
            except Exception as e:
                log.debug("pubchem %s: %s", name, e)
                continue
            if r.status_code == 200 and r.text.split():
                cache[k] = {"cid": int(r.text.split()[0]), "at": t}
                refused = 0
            elif r.status_code == 404:
                cache[k] = {"cid": None, "at": t}
                refused = 0
            else:                      # busy/throttled: try again next run
                refused += 1
                if refused >= 4:
                    log.warning("pubchem is refusing requests (HTTP %s); skipping structure lookups this run", r.status_code)
                time.sleep(2)
                continue
            time.sleep(0.3)
        cid = (cache.get(k) or {}).get("cid")
        if not cid:
            continue
        path = STRUCT_DIR / f"{cid}.png"
        if not path.exists():
            try:
                r = s.get(f"{PUG}/compound/cid/{cid}/PNG", params={"image_size": "300x300"}, timeout=30)
                if r.ok and r.headers.get("content-type", "").startswith("image/"):
                    path.write_bytes(r.content)
            except Exception as e:
                log.debug("pubchem png %s: %s", cid, e)
            time.sleep(0.3)
        if path.exists():
            rec["cid"], rec["img"] = cid, f"struct/{cid}.png"
            found += 1
    save_json(STATE / "pubchem.json", cache, compact=False)
    return found


def run(s) -> dict:
    prev = load_json(DATA / "drugs.json", {}) or {}
    result, status = {"generatedAt": now_utc().isoformat(timespec="seconds")}, []
    for key, fn, label in (("approvals", fda_approvals, "FDA novel approvals"),
                           ("trials", new_trials, "ClinicalTrials.gov new industry trials")):
        try:
            result[key] = fn(s)
            status.append({"id": key, "label": label, "ok": True, "count": len(result[key])})
        except Exception as e:  # keep yesterday's list rather than showing nothing
            log.warning("drugs %s: %s", key, e)
            result[key] = prev.get(key, [])
            status.append({"id": key, "label": label, "ok": False, "count": len(result[key]), "error": str(e)[:200]})
    try:
        n = add_structures(s, result["approvals"], lambda x: x.get("lookup"))
        n += add_structures(s, result["trials"], lambda x: x["codes"][0] if x.get("candidate") and x.get("codes") else "")
        used = {x["img"].split("/")[-1] for k in ("approvals", "trials") for x in result[k] if x.get("img")}
        for p in STRUCT_DIR.glob("*.png"):          # drop images nothing points to any more
            if p.name not in used:
                p.unlink()
        log.info("drugs: %d structures", n)
    except Exception as e:
        log.warning("drugs structures: %s", e)
    save_json(DATA / "drugs.json", result)
    log.info("drugs: %s", ", ".join(f"{x['id']}={x['count']}{'' if x['ok'] else ' (stale)'}" for x in status))
    return {"sources": status}
