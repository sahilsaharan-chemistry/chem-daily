"""Papers in the user's field (organometallics & electrochemistry), from the last 45 days of day files.

Writes docs/data/papers/field.json: every matching paper, tagged "electro" and/or "organomet", grouped by day.
Terms and dedicated journals live in sources/my_field.json under "papers".
"""
from __future__ import annotations

import re

from .common import DATA, SOURCES, load_json, log, save_json, strip_tags

CFG = (load_json(SOURCES / "my_field.json", {}) or {}).get("papers", {})


def _rx(terms: list[str]) -> re.Pattern | None:
    return re.compile("|".join(re.escape(t) for t in terms), re.I) if terms else None


TOPICS = {}
for tag, spec in (CFG.get("topics") or {}).items():
    TOPICS[tag] = {
        "terms": _rx(spec.get("terms", [])),
        "title_terms": _rx(spec.get("title_terms", [])),     # broad words that only count in the title
        # case-sensitive patterns: acronyms (HER, OER, PCET) and oxidation states such as Ir(III)
        "exact": re.compile("|".join(spec.get("exact", []))) if spec.get("exact") else None,
        "journals": set(spec.get("journals", [])),
    }


def classify(it: dict) -> list[str]:
    title = strip_tags(it.get("t", ""))
    abstract = it.get("ab", "")
    tags = []
    for tag, t in TOPICS.items():
        if it.get("j") in t["journals"]:
            tags.append(tag)
            continue
        in_title = any(rx and rx.search(title) for rx in (t["terms"], t["title_terms"], t["exact"]))
        hits = set()
        for rx in (t["terms"], t["exact"]):
            if rx:
                hits.update(m.group(0).lower() for m in rx.finditer(abstract))
        if in_title or len(hits) >= 2:        # a field term in the title, or two different ones in the abstract
            tags.append(tag)
    return tags


def run(s=None) -> dict:
    pdir = DATA / "papers"
    days, counts = [], {tag: 0 for tag in TOPICS}
    for p in sorted(pdir.glob("????-??-??.json"), reverse=True):
        items = []
        for it in (load_json(p, {}) or {}).get("items", []):
            tags = classify(it)
            if tags:
                items.append({**it, "tags": tags})
                for tag in tags:
                    counts[tag] += 1
        if items:
            days.append({"date": p.stem, "items": items})
    total = sum(len(d["items"]) for d in days)
    save_json(pdir / "field.json", {"title": CFG.get("title", "My field"), "counts": counts, "total": total, "days": days},
              compact=True)
    log.info("field papers: %d (%s)", total, ", ".join(f"{k} {v}" for k, v in counts.items()))
    return {"total": total, "counts": counts, "sources": []}
