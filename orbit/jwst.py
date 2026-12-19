"""What the James Webb Space Telescope is looking at: the week's observing schedule from STScI,
for the panel on level 2. STScI publishes a plain text table each week, about a week ahead,
with every visit: when it starts, how long it lasts, the instrument, the target and its
category. The page picks the visit going on now.

    python -m orbit.jwst        # to public/data/jwst.json

The newest two files are read, so the start of a week is covered even before its file is out.
"""

import datetime as dt
import json
import re
import sys

from .fetch import ROOT, get

OUT = ROOT / "public" / "data" / "jwst.json"
BASE = "https://www.stsci.edu"
PAGE = f"{BASE}/jwst/science-execution/observing-schedules"
FILE_RE = re.compile(
    r'href="(/files/[^"]*observing-schedules/_documents/(\d{8})_report_\d{8}\.txt)"'
)
# Kept: visits with a target. Station keeping, darks and the like are not.
KEEP = ("PRIME TARGETED", "PRIME WFSC")


def columns(dashes: str) -> list[tuple[int, int]]:
    """The spans of the columns, from the line of dashes under the header."""
    return [(m.start(), m.end()) for m in re.finditer(r"-+", dashes)]


def duration(text: str) -> int:
    """«00/01:37:06» (days/hh:mm:ss) in seconds."""
    m = re.fullmatch(r"(\d+)/(\d+):(\d+):(\d+)", text.strip())
    if not m:
        return 0
    d, h, mi, s = map(int, m.groups())
    return ((d * 24 + h) * 60 + mi) * 60 + s


def parse(text: str) -> list[dict]:
    lines = text.splitlines()
    dash = next((i for i, line in enumerate(lines) if line.startswith("-----")), None)
    if dash is None:
        return []
    spans = columns(lines[dash])
    names = [
        lines[dash - 1][a : (spans[k + 1][0] if k + 1 < len(spans) else None)].strip()
        for k, (a, _) in enumerate(spans)
    ]
    out = []
    for line in lines[dash + 1 :]:
        cells = {}
        for k, (a, _) in enumerate(spans):
            b = spans[k + 1][0] if k + 1 < len(spans) else None
            cells[names[k]] = line[a:b].strip()
        start, kind = cells.get("SCHEDULED START TIME", ""), cells.get("VISIT TYPE", "")
        if (
            not re.match(r"\d{4}-\d\d-\d\dT", start)
            or not kind.startswith(KEEP)
            or not cells.get("TARGET NAME")
        ):
            continue
        out.append({
            "s": start.replace("Z", "+00:00")[:19] + "Z",
            "d": duration(cells.get("DURATION", "")),
            "inst": cells.get("SCIENCE INSTRUMENT AND MODE", ""),
            "mal": cells["TARGET NAME"],
            "kat": cells.get("CATEGORY", ""),
            "ord": cells.get("KEYWORDS", ""),
        })  # fmt: skip
    return out


def fetch(now: dt.datetime | None = None) -> dict:
    now = now or dt.datetime.now(dt.UTC)
    page = get(PAGE, timeout=60).decode("utf-8", "replace")
    files = sorted({(day, path) for path, day in FILE_RE.findall(page)}, reverse=True)[:2]
    if not files:
        raise RuntimeError("Fant ingen JWST-planer på STScI-siden")
    visits: dict[str, dict] = {}
    for _, path in reversed(files):
        for v in parse(get(BASE + path, timeout=60).decode("utf-8", "replace")):
            visits[v["s"]] = v  # the newer file wins where they overlap
    rows = sorted(visits.values(), key=lambda v: v["s"])
    # From a day ago, so the visit going on now is there.
    since = (now - dt.timedelta(days=1)).strftime("%Y-%m-%dT%H:%M:%SZ")
    rows = [v for v in rows if v["s"] >= since] or rows[-20:]
    return {"kilde": BASE + files[0][1], "hentet": now.strftime("%Y-%m-%dT%H:%MZ"), "besok": rows}


def main() -> None:
    data = fetch()
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    print(
        f"JWST: {len(data['besok'])} besøk fra {data['besok'][0]['s']} til {data['besok'][-1]['s']}",
        file=sys.stderr,
    )


if __name__ == "__main__":
    main()
