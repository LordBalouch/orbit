"""Check a fresh build before it replaces the data that is live now.

    python -m orbit.check https://lordbalouch.github.io/orbit/data/meta.json

A download can succeed and still be incomplete (a short answer, an empty group). Publishing
that would make most of the satellites vanish from the globe, so the new build has to hold at
least nine tenths of what is live now, and never less than a fixed floor. Exits 1 with the
reasons when it does not, so the workflow keeps the live data instead.
"""

import json
import sys
import urllib.request

from .build import OUT
from .fetch import _CTX, UA

FLOOR = 5000  # active satellites; there have been more than this since 2022
SHARE = 0.9


def problems(new: dict, live: dict | None) -> list[str]:
    out = []
    if new["aktive"] < FLOOR:
        out.append(f"bare {new['aktive']} aktive satellitter (minst {FLOOR})")
    if live:
        for key, what in (("aktive", "aktive satellitter"), ("antall", "objekter i alt")):
            if new[key] < SHARE * live[key]:
                out.append(f"{new[key]} {what}, mot {live[key]} i dataene som er ute nå")
        for k, e in new["hendelser"].items():
            before = live.get("hendelser", {}).get(k, {}).get("vist", 0)
            if e["vist"] < SHARE * before:
                out.append(f"{e['vist']} ruskbiter fra {e['navn']}, mot {before} nå")
        if not new.get("wiki") and live.get("wiki"):
            out.append("ingen Wikidata-oppføringer")
    return out


def main(argv: list[str] | None = None) -> int:
    args = sys.argv[1:] if argv is None else argv
    new = json.loads((OUT / "meta.json").read_text())
    live = None
    if args:
        try:
            request = urllib.request.Request(args[0], headers=UA)
            with urllib.request.urlopen(request, timeout=60, context=_CTX) as r:
                live = json.loads(r.read())
        except OSError as err:
            print(f"Fikk ikke lest dataene som er ute nå ({err}); sjekker bare minstekravet.")
    found = problems(new, live)
    for p in found:
        print(f"Stopper: {p}")
    if not found:
        print(
            f"Ser komplett ut: {new['antall']} objekter, {new['aktive']} aktive, hentet {new['hentet']}."
        )
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
