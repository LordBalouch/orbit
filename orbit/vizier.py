"""VizieR (CDS) catalogues as tab-separated text, for the Python jobs that are still left
(the black holes). The Node pipeline has its own copy in pipeline/shared/vizier.ts."""

import time
import urllib.parse

from .fetch import get

MIRRORS = [
    "https://vizier.idia.ac.za/viz-bin/asu-tsv",
    "https://vizier.cds.unistra.fr/viz-bin/asu-tsv",
    "https://vizier.cfa.harvard.edu/viz-bin/asu-tsv",
]


def rows_of(text: str) -> list[dict]:
    """The rows of a VizieR tab-separated answer (one table): comments start with #, then a
    header, a line of units and a line of dashes."""
    lines = [ln for ln in text.splitlines() if ln.strip() and not ln.startswith("#")]
    if len(lines) < 3 or not lines[2].startswith("-") or "\t" not in lines[0]:
        return []
    head = [h.strip() for h in lines[0].split("\t")]
    return [dict(zip(head, (v.strip() for v in ln.split("\t")), strict=False)) for ln in lines[3:]]


def vizier(params: dict) -> bytes:
    """A VizieR table as tab-separated text, from the first mirror that answers in full."""
    query = urllib.parse.urlencode({**params, "-out.max": "unlimited"})
    errors = []
    for base in MIRRORS:
        for _ in range(2):
            try:
                data = get(f"{base}?{query}", timeout=300)
            except OSError as err:
                errors.append(f"{base}: {err}")
                time.sleep(5)
                continue
            text = data.decode("utf-8", "replace")
            if "QUERY_STATUS=ERROR" in text or not rows_of(text):
                errors.append(f"{base}: ingen rader")
                time.sleep(5)
                continue
            return data
    raise RuntimeError("VizieR svarte ikke: " + "; ".join(errors))
