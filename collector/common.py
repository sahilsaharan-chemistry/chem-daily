"""Shared helpers: HTTP session, HTML sanitizing, dates, JSON files."""
from __future__ import annotations

import datetime as dt
import hashlib
import html
import json
import logging
import os
import re
from html.parser import HTMLParser
from pathlib import Path

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / "sources"
DOCS = ROOT / "docs"
DATA = DOCS / "data"
STATE = ROOT / "state"

log = logging.getLogger("chemdaily")

UA = "Mozilla/5.0 (compatible; ChemDailyBot/1.0; +https://github.com/) feed reader"


def session() -> requests.Session:
    s = requests.Session()
    retry = Retry(total=2, backoff_factor=1.5, status_forcelist=(429, 500, 502, 503, 504),
                  allowed_methods=("GET", "POST"))
    s.mount("https://", HTTPAdapter(max_retries=retry, pool_connections=16, pool_maxsize=16))
    s.mount("https://pubchem.ncbi.nlm.nih.gov", HTTPAdapter(max_retries=0))  # we pace PubChem ourselves
    s.mount("https://api.crossref.org", HTTPAdapter(max_retries=Retry(total=2, backoff_factor=1.5,
            status_forcelist=(500, 502, 503, 504), allowed_methods=("GET",))))      # 429s handled in papers.py
    s.mount("http://", HTTPAdapter(max_retries=retry))
    s.headers.update({"User-Agent": UA, "Accept": "*/*", "Accept-Language": "en"})
    return s


class Fetcher:
    """requests.Session wrapper whose get()/post() enforce a total time limit and a size cap, so a server that
    trickles bytes can't stall the whole run (requests' own timeout only covers each individual read)."""

    def __init__(self, max_seconds: float = 60, max_bytes: int = 40_000_000):
        self.s = session()
        self.max_seconds, self.max_bytes = max_seconds, max_bytes

    def request(self, method: str, url: str, timeout: float = 30, **kw) -> requests.Response:
        import time
        deadline = time.monotonic() + self.max_seconds
        r = self.s.request(method, url, timeout=min(timeout, self.max_seconds), stream=True, **kw)
        chunks, size = [], 0
        try:
            for chunk in r.iter_content(65536):
                chunks.append(chunk)
                size += len(chunk)
                if size > self.max_bytes:
                    raise IOError(f"response larger than {self.max_bytes} bytes")
                if time.monotonic() > deadline:
                    raise TimeoutError(f"download took longer than {self.max_seconds:.0f}s")
        finally:
            r.close()
        r._content = b"".join(chunks)
        r._content_consumed = True
        return r

    def get(self, url: str, **kw) -> requests.Response:
        return self.request("GET", url, **kw)

    def post(self, url: str, **kw) -> requests.Response:
        return self.request("POST", url, **kw)


def now_utc() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


def today() -> dt.date:
    return now_utc().date()


def iso(d: dt.datetime | None) -> str | None:
    if d is None:
        return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=dt.timezone.utc)
    return d.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def parse_date(s: str | None) -> dt.datetime | None:
    """Parse the date formats the sources use (ISO, YYYYMMDD, YYYY-MM, epoch ms)."""
    if not s:
        return None
    if isinstance(s, (int, float)):
        return dt.datetime.fromtimestamp(s / 1000 if s > 1e11 else s, dt.timezone.utc)
    s = str(s).strip()
    for fmt in ("%Y%m%d", "%Y-%m-%d", "%Y-%m", "%d %B %Y", "%B %d, %Y", "%B %Y"):
        try:
            return dt.datetime.strptime(s, fmt).replace(tzinfo=dt.timezone.utc)
        except ValueError:
            pass
    try:
        d = dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
        return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)
    except ValueError:
        pass
    from email.utils import parsedate_to_datetime
    try:
        return parsedate_to_datetime(s)
    except (TypeError, ValueError):
        return None


def short_hash(s: str, n: int = 16) -> str:
    return hashlib.sha1(s.encode("utf-8")).hexdigest()[:n]


class _Sanitizer(HTMLParser):
    """Keeps text plus a few inline formatting tags (no attributes); drops everything else."""

    def __init__(self, allowed: set[str]):
        super().__init__(convert_charrefs=True)
        self.allowed = allowed
        self.out: list[str] = []
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.skip += 1
        elif tag in self.allowed and not self.skip:
            self.out.append(f"<{tag}>")
        elif tag in ("br", "p", "div", "li") and not self.skip:
            self.out.append(" ")

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self.skip = max(0, self.skip - 1)
        elif tag in self.allowed and not self.skip:
            self.out.append(f"</{tag}>")

    def handle_data(self, data):
        if not self.skip:
            self.out.append(html.escape(data, quote=False))


INLINE = {"sub", "sup", "i", "em", "b", "strong"}


def clean_html(s: str | None, allowed: set[str] = INLINE, limit: int | None = None) -> str:
    """Return safe HTML: escaped text plus only the allowed attribute-free tags, balanced."""
    if not s:
        return ""
    p = _Sanitizer(allowed)
    try:
        p.feed(s)
        p.close()
    except Exception:  # malformed markup: fall back to plain text
        return html.escape(strip_tags(s), quote=False)
    out = re.sub(r"\s+", " ", "".join(p.out)).strip()
    # balance tags so a stray <sub> can't leak formatting into the page
    for tag in allowed:
        opens, closes = out.count(f"<{tag}>"), out.count(f"</{tag}>")
        if opens > closes:
            out += f"</{tag}>" * (opens - closes)
        elif closes > opens:
            out = out.replace(f"</{tag}>", "", closes - opens)
    if limit and len(out) > limit:
        out = clean_html(out[:limit].rsplit(" ", 1)[0] + "…", allowed)
    return out


def strip_tags(s: str | None) -> str:
    if not s:
        return ""
    p = _Sanitizer(set())
    try:
        p.feed(s)
        p.close()
        text = html.unescape("".join(p.out))
    except Exception:
        text = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", text).strip()


def truncate(s: str, n: int) -> str:
    return s if len(s) <= n else s[:n].rsplit(" ", 1)[0] + "…"


def safe_url(u: str | None) -> str | None:
    if isinstance(u, str) and re.match(r"^https?://[^\s\"'<>]+$", u.strip()):
        return u.strip()
    return None


def load_json(path: Path, default=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return default


def save_json(path: Path, obj, compact: bool = True) -> None:
    """Write JSON atomically. Compact files keep one record per line so daily git diffs stay small."""
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        if compact and isinstance(obj, dict) and isinstance(obj.get("items"), list):
            head = {k: v for k, v in obj.items() if k != "items"}
            f.write(json.dumps(head, ensure_ascii=False)[:-1] + ', "items": [\n' if head else '{"items": [\n')
            f.write(",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in obj["items"]))
            f.write("\n]}\n")
        else:
            json.dump(obj, f, ensure_ascii=False, indent=None if compact else 1, separators=(",", ":") if compact else None)
    os.replace(tmp, path)
