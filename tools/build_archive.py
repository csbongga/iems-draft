"""Build data/archive.js for the IEMS Archive page from Crossref.

Crossref (api.crossref.org) is the public DOI registry for IEMS articles.
It covers articles that have DOIs (2010 onward). Run from the iems-draft folder:

    python tools/build_archive.py
"""
import html
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

ISSN = "1598-7248"
API = f"https://api.crossref.org/journals/{ISSN}/works"
FIELDS = "DOI,title,author,volume,issue,page,published,abstract,type"
UA = {"User-Agent": "iems-archive-builder/1.0"}
# Written as a .js file (not .json) so archive.html also works when opened from disk.
OUT = Path(__file__).resolve().parent.parent / "data" / "archive.js"


def fetch(cursor):
    url = f"{API}?rows=500&cursor={urllib.parse.quote(cursor)}&select={FIELDS}"
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=90) as r:
        return json.load(r)["message"]


def clean(text):
    """Strip JATS/HTML tags and tidy whitespace."""
    if not text:
        return ""
    text = re.sub(r"<jats:title>.*?</jats:title>", " ", text, flags=re.S)
    text = re.sub(r"<[^>]+>", " ", text)
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def to_int(v):
    m = re.match(r"\d+", str(v or ""))
    return int(m.group()) if m else 0


def main():
    items, cursor = [], "*"
    while True:
        msg = fetch(cursor)
        batch = msg["items"]
        items.extend(batch)
        print(f"fetched {len(items)} / {msg['total-results']}")
        if not batch or len(items) >= msg["total-results"]:
            break
        cursor = msg["next-cursor"]
        time.sleep(1)

    records = []
    for it in items:
        if it.get("type") != "journal-article":
            continue
        title = clean((it.get("title") or [""])[0])
        if not title:
            continue
        date = (it.get("published") or {}).get("date-parts", [[0]])[0]
        authors = ", ".join(
            " ".join(p for p in (a.get("given"), a.get("family")) if p) or a.get("name", "")
            for a in it.get("author", [])
        )
        records.append({
            "doi": it["DOI"].lower(),
            "t": title,
            "a": authors,
            "v": to_int(it.get("volume")),
            "n": to_int(it.get("issue")),
            "p": (it.get("page") or "").replace("-", "–"),
            "y": date[0] if date else 0,
            "ab": clean(it.get("abstract")),
        })

    # Newest issue first, then page order inside an issue
    records.sort(key=lambda r: (-r["v"], -r["n"], to_int(r["p"])))
    OUT.parent.mkdir(exist_ok=True)
    data = json.dumps(records, ensure_ascii=False, separators=(",", ":"))
    OUT.write_text(f"window.IEMS_ARCHIVE={data};\n", encoding="utf-8")
    with_ab = sum(1 for r in records if r["ab"])
    print(f"wrote {len(records)} articles ({with_ab} with abstracts) to {OUT}")


if __name__ == "__main__":
    main()
