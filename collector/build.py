"""Run every collector and write docs/data/*.json for the website.  Usage:  python -m collector.build [section ...]"""
from __future__ import annotations

import logging
import sys
import time

from . import drugs, field_papers, jobs, papers, thumbs
from .common import DATA, SOURCES, Fetcher, load_json, now_utc, save_json

SECTIONS = {"papers": papers.run, "thumbs": thumbs.run, "field": field_papers.run,   # thumbs, field after papers
            "drugs": drugs.run, "jobs": jobs.run}


def main(argv: list[str]) -> int:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s", datefmt="%H:%M:%S")
    wanted = [a for a in argv if a in SECTIONS] or list(SECTIONS)
    s = Fetcher(max_seconds=90)
    meta = load_json(DATA / "meta.json", {}) or {}
    meta.setdefault("sections", {})
    for name in wanted:
        t0 = time.time()
        try:
            result = SECTIONS[name](s)
            result["ok"] = True
        except Exception as e:  # a crash in one section must not block the others
            logging.exception("section %s failed", name)
            result = {"ok": False, "error": str(e)[:300]}
        result["updatedAt"] = now_utc().isoformat(timespec="seconds")
        result["seconds"] = round(time.time() - t0, 1)
        meta["sections"][name] = result
    meta["sections"] = {k: v for k, v in meta["sections"].items() if k in SECTIONS}   # drop removed sections
    meta["generatedAt"] = now_utc().isoformat(timespec="seconds")
    save_json(DATA / "meta.json", meta, compact=False)
    # the list of journals the site can filter by
    save_json(DATA / "journals.json", [{k: j[k] for k in ("id", "name", "abbr", "publisher", "discipline")}
                                       for j in load_json(SOURCES / "journals.json", [])], compact=False)
    # hand-checked list of US fellowships open to international PhD students
    save_json(DATA / "fellowships.json", load_json(SOURCES / "fellowships.json", {}), compact=False)
    # fail the run only if every section failed, so one flaky source never blocks a daily update
    return 0 if any(v.get("ok") for k, v in meta["sections"].items() if k in wanted) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
