"""Small local copies of graphical abstracts (docs/thumbs/<paper id>.webp).

Publisher images are often large (ACS: ~600 KB) and some publishers refuse to let other sites show them, so the daily
run downloads each paper's graphical abstract once, shrinks it to ~20 KB WebP and serves it from the site itself.
docs/thumbs is not committed to git: the workflow keeps it between runs with actions/cache, and anything missing is
simply downloaded again (the page falls back to the publisher's image meanwhile).
"""
from __future__ import annotations

import concurrent.futures as cf
import io
from pathlib import Path

import datetime as dt

from .common import DATA, DOCS, STATE, load_json, log, save_json, today
from .papers import _server_only_image

THUMBS = DOCS / "thumbs"
MAX_SIZE = (480, 360)
PER_RUN = 2500             # downloads per run; a fresh cache fills up over a few runs
MAX_BYTES = 6_000_000


def _make(s, src: str, dest: Path) -> bool:
    from PIL import Image
    r = s.get(src, timeout=30, headers={"Accept": "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8"})
    if not r.ok or not r.headers.get("content-type", "").startswith("image/") or len(r.content) > MAX_BYTES:
        return False
    with Image.open(io.BytesIO(r.content)) as im:
        im.load()
        if getattr(im, "is_animated", False):
            im.seek(0)
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, (255, 255, 255))          # graphical abstracts are drawn on white
        bg.paste(im, mask=im.split()[3])
        bg.thumbnail(MAX_SIZE, Image.LANCZOS)
        if bg.width < 40 or bg.height < 30:                     # tracking pixels, icons
            return False
        tmp = dest.with_suffix(".tmp")
        bg.save(tmp, "WEBP", quality=72, method=4)
        tmp.replace(dest)
    return True


def run(s) -> dict:
    THUMBS.mkdir(parents=True, exist_ok=True)
    pdir = DATA / "papers"
    # newest days first, so a partly filled cache covers what people look at
    files = {p: load_json(p, {}) or {} for p in sorted(pdir.glob("????-??-??.json"), reverse=True)}
    wanted: dict[str, str] = {}
    for d in files.values():
        for it in d.get("items", []):
            src = it.get("img") or it.get("gx") or _server_only_image(it.get("doi"))
            if src:
                wanted[it["id"]] = src
    failed = load_json(STATE / "thumbs_failed.json", {}) or {}          # paper id -> date a download last failed
    retry_after = (today() - dt.timedelta(days=7)).isoformat()
    todo = [(pid, src) for pid, src in wanted.items()
            if not (THUMBS / f"{pid}.webp").exists() and failed.get(pid, "") < retry_after][:PER_RUN]

    def one(job):
        pid, src = job
        try:
            return pid if _make(s, src, THUMBS / f"{pid}.webp") else None
        except Exception as e:
            log.debug("thumb %s: %s", src, e)
            return None

    with cf.ThreadPoolExecutor(max_workers=8) as ex:
        results = list(ex.map(one, todo))
    made = sum(1 for x in results if x)
    t = today().isoformat()
    for (pid, _), ok in zip(todo, results):                             # don't hammer sources that refuse (e.g. RSC)
        if ok:
            failed.pop(pid, None)
        else:
            failed[pid] = t
    save_json(STATE / "thumbs_failed.json", {k: v for k, v in failed.items() if k in wanted}, compact=False)

    have = {p.stem for p in THUMBS.glob("*.webp")}
    for p in THUMBS.glob("*.webp"):                              # drop pictures of papers no longer on the site
        if p.stem not in wanted:
            p.unlink()
    have &= set(wanted)
    for path, d in files.items():                                # point each paper at its local picture
        changed = False
        for it in d.get("items", []):
            th = f"thumbs/{it['id']}.webp" if it["id"] in have else None
            if it.get("th") != th:
                if th:
                    it["th"] = th
                else:
                    it.pop("th", None)
                changed = True
        if changed:
            save_json(path, d)
    log.info("thumbs: %d new, %d tried, %d on the site, %d papers with a picture source", made, len(todo), len(have), len(wanted))
    return {"new": made, "tried": len(todo), "total": len(have), "sources": []}
