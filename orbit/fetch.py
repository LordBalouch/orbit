"""Download the raw sources once, into data/raw/ (not in git).

    python -m orbit.fetch

Sources, all open:
- CelesTrak: orbital elements (TLE) for every active satellite, and for the debris of three
  events, fetched by launch designator; the full satellite catalogue (SATCAT) and the lists of
  owner and launch-site codes.
- Wikidata: which catalogue numbers have an item, with operator, image and Wikipedia titles.
- The Space Devs (Launch Library 2): the next launches.
- Natural Earth: coastlines, the borders between countries and the outline of Norway (public
  domain).

CelesTrak asks that the same data is not downloaded more often than it changes (about every
two hours), so this runs twice a day in the `Ferske data` workflow, or by hand, never in a loop.
"""

import json
import os
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
UA = {"User-Agent": "orbit-data/0.1 (open data visualisation)"}
# Python from python.org on a Mac has no certificates of its own. certifi's bundle is current
# (the Mac's /etc/ssl/cert.pem lacks the root JPL's certificate chains to); without certifi,
# the system's file, and elsewhere (Linux, CI) the system's store.
try:
    import certifi

    _CAFILE = certifi.where()
except ImportError:
    _CAFILE = "/etc/ssl/cert.pem" if os.path.exists("/etc/ssl/cert.pem") else None
_CTX = ssl.create_default_context(cafile=_CAFILE)

CELESTRAK = "https://celestrak.org"
# Debris events, fetched by the international designator of the launch the pieces came from.
DEBRIS = {
    "1999-025": "Fengyun-1C",  # Chinese anti-satellite test, 2007
    "1993-036": "Kosmos 2251",  # collision with Iridium 33, 2009
    "1997-051": "Iridium 33",
    "1982-092": "Kosmos 1408",  # Russian anti-satellite test, 2021
}
NATURAL_EARTH = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"

WIKIDATA_QUERY = """
SELECT ?item ?norad ?label_nb ?label_en ?operatorLabel ?image ?nowiki ?enwiki WHERE {
  ?item wdt:P377 ?norad .
  OPTIONAL { ?item rdfs:label ?label_nb FILTER(LANG(?label_nb) = "nb") }
  OPTIONAL { ?item rdfs:label ?label_en FILTER(LANG(?label_en) = "en") }
  OPTIONAL { ?item wdt:P137 ?operator .
             ?operator rdfs:label ?operatorLabel FILTER(LANG(?operatorLabel) = "en") }
  OPTIONAL { ?item wdt:P18 ?image }
  OPTIONAL { ?nowiki schema:about ?item ; schema:isPartOf <https://no.wikipedia.org/> }
  OPTIONAL { ?enwiki schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> }
}
"""


def get(url: str, timeout: int = 180) -> bytes:
    request = urllib.request.Request(url, headers=UA)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=timeout, context=_CTX) as r:
                return r.read()
        except urllib.error.HTTPError as err:
            if err.code < 500 or attempt == 2:
                raise
            time.sleep(5 * (attempt + 1))
        except OSError:
            if attempt == 2:
                raise
            time.sleep(5 * (attempt + 1))
    raise AssertionError("unreachable")


def save(name: str, data: bytes) -> None:
    (RAW / name).write_bytes(data)
    print(f"  {name}: {len(data) / 1e6:.1f} MB", flush=True)


def tle(query: str) -> bytes:
    data = get(f"{CELESTRAK}/NORAD/elements/gp.php?{query}&FORMAT=tle")
    # CelesTrak answers an empty or refused request with a short text, not an error code.
    if not data.lstrip().startswith(b"1 ") and data.count(b"\n") < 3:
        raise RuntimeError(f"CelesTrak gave no elements for {query}: {data[:120]!r}")
    return data


def _polite(name: str, fetch) -> None:
    """CelesTrak refuses (403) the same data again before it has changed; keep the copy we have."""
    try:
        save(name, fetch())
    except urllib.error.HTTPError as err:
        if err.code != 403:
            raise
        have = "keeping the copy from before" if (RAW / name).exists() else "no copy yet, try later"
        print(f"  {name}: refused, not updated since the last download ({have})", flush=True)
    time.sleep(3)


def celestrak() -> None:
    _polite("active.tle", lambda: tle("GROUP=active"))
    for intdes in DEBRIS:
        _polite(f"debris-{intdes}.tle", lambda intdes=intdes: tle(f"INTDES={intdes}"))
    for name, path in (("satcat.csv", "/pub/satcat.csv"), ("sources.html", "/satcat/sources.php"),
                       ("launchsites.html", "/satcat/launchsites.php")):  # fmt: skip
        _polite(name, lambda path=path: get(CELESTRAK + path))


def wikidata() -> None:
    url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode(
        {"query": WIKIDATA_QUERY, "format": "json"}
    )
    save("wikidata.json", get(url, timeout=300))


def launches() -> None:
    save("launches.json", get("https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=12"))


def earth() -> None:
    save("coastline.geojson", get(NATURAL_EARTH + "ne_50m_coastline.geojson"))
    save("borders.geojson", get(NATURAL_EARTH + "ne_50m_admin_0_boundary_lines_land.geojson"))
    countries = json.loads(get(NATURAL_EARTH + "ne_50m_admin_0_countries.geojson"))
    norway = [f for f in countries["features"] if f["properties"].get("ADMIN") == "Norway"]
    save("norway.geojson", json.dumps({"type": "FeatureCollection", "features": norway}).encode())


def active() -> None:
    """Only the active satellites, for refreshing positions without the rest."""
    _polite("active.tle", lambda: tle("GROUP=active"))


STEPS = {"celestrak": celestrak, "wikidata": wikidata, "launches": launches, "earth": earth}
EXTRA = {"active": active}


def main(argv: list[str] | None = None) -> None:
    import argparse

    parser = argparse.ArgumentParser(description="Download the raw sources to data/raw/.")
    parser.add_argument(
        "steps",
        nargs="*",
        choices=[*STEPS, *EXTRA, []],
        help="default: all (active = only the active satellites)",
    )
    args = parser.parse_args(argv)
    RAW.mkdir(parents=True, exist_ok=True)
    for name in args.steps or STEPS:
        print(name, flush=True)
        {**STEPS, **EXTRA}[name]()


if __name__ == "__main__":
    main()
