"""What the James Webb telescope is looking at (orbit/jwst.py): reading STScI's weekly
schedule, and the data on the page."""

import json
from pathlib import Path

from orbit.jwst import duration, parse

ROOT = Path(__file__).resolve().parents[1]
SAMPLE = (ROOT / "tests" / "data" / "jwst-uke.txt").read_text()


def test_durations():
    assert duration("00/01:37:06") == 5826
    assert duration("01/00:00:00") == 86400
    assert duration("") == 0


def test_visits_are_read_from_the_schedule():
    visits = parse(SAMPLE)
    first = visits[0]
    assert first == {
        "s": "2026-12-14T01:11:00Z", "d": 5826, "inst": "MIRI Imaging", "mal": "Wolf-1516",
        "kat": "Star", "ord": "White dwarfs",
    }  # fmt: skip
    # Darks, slews and lines that only continue the row above are left out.
    assert all(v["mal"] and v["s"].endswith("Z") for v in visits)
    assert not any("Dark" in v["inst"] or v["mal"] == "MIRI_LRS_Offset" for v in visits)
    assert [v["s"] for v in visits] == sorted(v["s"] for v in visits)
    assert any(v["mal"] == "SN2026OBC" for v in visits)


def test_the_data_on_the_page():
    data = json.loads((ROOT / "public" / "data" / "jwst.json").read_text())
    assert data["kilde"].startswith("https://www.stsci.edu/")
    assert len(data["besok"]) > 5
    for v in data["besok"]:
        assert v["d"] > 0 and v["mal"]
