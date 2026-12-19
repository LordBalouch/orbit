"""The coming eclipses of the Sun and the Moon, for level 1, from NASA's eclipse pages (Fred
Espenak, GSFC). Static data: run by hand when the years run out, not in the daily job.

    python -m orbit.formorkelser

Writes public/data/formorkelser.json: each solar eclipse with its type, time of greatest eclipse,
the longest duration, where it is seen, and the path of the Moon's shadow (northern and southern
limits and the central line every two minutes); each lunar eclipse with its type, time, how much
of the Moon is in the Earth's shadow, and where it is seen.

NASA gives greatest eclipse in dynamical time (TD); it is turned into UTC here with
ΔT = 70 seconds (about right for 2027 to 2035). The path tables are in UTC already.
"""

import html
import json
import re
from datetime import datetime, timedelta
from pathlib import Path

from .fetch import get

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "data" / "formorkelser.json"
BASE = "https://eclipse.gsfc.nasa.gov"
YEARS = (2026, 2035)
DELTA_T = 70  # seconds, TD − UT
MONTHS = {
    m: k
    for k, m in enumerate(
        ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], 1
    )
}


def _text(s: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", " ", s)).strip()


def _rows(page: str) -> list[list[str]]:
    rows = []
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", page, flags=re.S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", tr, flags=re.S)
        if cells:
            rows.append(cells)
    return rows


def _when(date: str, td: str) -> str:
    y, mon, d = date.split()
    h, m, sec = map(int, td.split(":"))  # NASA can write 60 seconds
    t = datetime(int(y), MONTHS[mon], int(d)) + timedelta(hours=h, minutes=m, seconds=sec - DELTA_T)
    return t.strftime("%Y-%m-%dT%H:%M:%SZ")


def parse_solar(page: str) -> list[dict]:
    """The decade table of solar eclipses: date, TD of greatest eclipse, type, saros,
    magnitude, the longest duration (with a link to the path table), and where it is seen."""
    out = []
    for c in _rows(page):
        if len(c) < 7 or not re.match(r"\s*\d{4} \w{3} \d\d", _text(c[0])):
            continue
        date, td, kind = _text(c[0]), _text(c[1]), _text(c[2])
        path = re.search(r'href="\.\./(SEpath/[^"]+)"', c[5])
        seen = re.sub(r"\s+", " ", _text(c[6]))
        central = re.search(r"\[(?:Total|Annular|Hybrid)\s*:\s*([^\]]+)\]", seen)
        out.append(
            {
                "dato": date,
                "t": _when(date, td),
                "type": kind[0],
                "magnitude": float(_text(c[4])),
                "varighet": _text(c[5]) if path else None,
                "sett": re.sub(r"\s*\[[^\]]*\]\s*", "", seen).strip(),
                "sentral": central.group(1).strip() if central else None,
                "sti_url": f"{BASE}/{path.group(1)}" if path else None,
            }
        )
    return out


def parse_lunar(page: str) -> list[dict]:
    """The decade table of lunar eclipses: date, TD of greatest eclipse, type, saros, umbral
    magnitude, the length of totality (or of the partial phase), and where it is seen."""
    out = []
    for c in _rows(page):
        if len(c) < 7 or not re.match(r"\s*\d{4} \w{3} \d\d", _text(c[0])):
            continue
        date, td, kind = _text(c[0]), _text(c[1]), _text(c[2])
        out.append({"dato": date, "t": _when(date, td), "type": LUNAR[kind.split()[0]], "magnitude": float(_text(c[4])),
                    "sett": re.sub(r"\s+", " ", _text(c[6]))})  # fmt: skip
    return out


LUNAR = {"Penumbral": "N", "Partial": "P", "Total": "T"}
_COORD = re.compile(r"(\d+) (\d+\.\d)([NSEW])")


def _deg(s: str) -> float | None:
    m = _COORD.fullmatch(s.strip())
    if not m:
        return None
    v = int(m.group(1)) + float(m.group(2)) / 60
    return round(-v if m.group(3) in "SW" else v, 3)


def parse_path(page: str) -> list[list]:
    """The rows of a path table: [UTC "HH:MM", northern lat, lon, southern lat, lon, central lat,
    lon, path width km, central duration s]. A limit the shadow does not touch is null."""
    text = html.unescape(re.sub(r"<[^>]+>", "", page))
    out = []
    for line in text.splitlines():
        m = re.match(r"^ (\d\d:\d\d)  ", line)
        if not m:
            continue
        # Fixed columns: each limit and the central line take 20 characters.
        cols = [line[8 + 20 * k : 8 + 20 * k + 19] for k in range(3)]
        pts = []
        for col in cols:
            parts = col.split()
            pts += (
                [_deg(" ".join(parts[:2])), _deg(" ".join(parts[2:4]))]
                if len(parts) >= 4
                else [None, None]
            )
        rest = line[68:].split()
        dur = re.fullmatch(r"(\d+)m(\d+\.\d)s", rest[-1]) if rest else None
        width = int(rest[-2]) if len(rest) >= 2 and rest[-2].isdigit() else None
        if pts[4] is None:
            continue
        out.append(
            [
                m.group(1),
                *pts,
                width,
                round(int(dur.group(1)) * 60 + float(dur.group(2)), 1) if dur else None,
            ]
        )
    return out


def build() -> dict:
    solar, lunar = [], []
    for decade in (2021, 2031):
        solar += parse_solar(get(f"{BASE}/SEdecade/SEdecade{decade}.html").decode("latin-1"))
        lunar += parse_lunar(get(f"{BASE}/LEdecade/LEdecade{decade}.html").decode("latin-1"))
    keep = lambda e: YEARS[0] <= int(e["dato"][:4]) <= YEARS[1]  # noqa: E731
    solar, lunar = [e for e in solar if keep(e)], [e for e in lunar if keep(e)]
    for e in solar:
        url = e.pop("sti_url")
        e["sti"] = parse_path(get(url).decode("latin-1")) if url else []
    return {
        "kilde": "NASA Eclipse Web Site, Fred Espenak (GSFC)",
        "delta_t": DELTA_T,
        "sol": solar,
        "maane": lunar,
    }


def main() -> None:
    data = build()
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    print(f"{len(data['sol'])} solformørkelser, {len(data['maane'])} måneformørkelser → {OUT}")


if __name__ == "__main__":
    main()
