"""The cosmic calendar (src/scripts/kalender-tid.js), run in node, and the menu on every page."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


def run_js(script: str):
    if not shutil.which("node"):
        pytest.skip("node is not installed")
    url = (ROOT / "src" / "scripts" / "kalender-tid.js").as_uri()
    code = f"import * as C from {json.dumps(url)};\n{script}"
    out = subprocess.run(
        ["node", "--input-type=module"], input=code, capture_output=True, text=True, check=True
    )
    return json.loads(out.stdout)


def test_one_calendar_second_is_about_437_years():
    assert run_js("console.log(C.PER_SECOND)") == pytest.approx(437.2, abs=0.1)


def test_the_familiar_dates():
    got = run_js("""
const at = Object.fromEntries(C.events(false, 2026.96).map((e) => [e.key, { ...C.calendar(e.age), before: C.beforeMidnight(e.age) }]));
console.log(JSON.stringify(at));
""")
    assert got["bigbang"] == {"month": 0, "day": 1, "time": 0, "before": pytest.approx(365 * 86400)}
    assert (got["sola"]["month"], got["sola"]["day"]) == (8, 2)  # 2 September
    assert (got["asteroiden"]["month"], got["asteroiden"]["day"]) == (11, 30)  # 30 December
    assert 5 * 3600 < got["asteroiden"]["time"] < 7 * 3600
    # All of written history in the last eleven or twelve seconds, spaceflight in the last tenth.
    assert 11 < got["skrift"]["before"] < 12.5
    assert got["maanelanding"]["before"] < 0.15


def test_events_come_in_order_and_have_both_languages():
    no, en = run_js("console.log(JSON.stringify([C.events(false), C.events(true)]))")
    ages = [e["age"] for e in no]
    assert ages == sorted(ages, reverse=True)
    assert len({e["key"] for e in no}) == len(no)
    assert all(e["name"] and e["text"] for e in no + en)
    assert [e["key"] for e in no] == [e["key"] for e in en]


def test_every_page_links_to_the_calendar():
    pages = [p for p in (ROOT / "src" / "pages").glob("*.astro") if not p.name.startswith("[")]
    assert len(pages) >= 11
    for p in pages:
        assert "<LevelNav" in p.read_text(), p.name
    assert 'href: "calendar.html"' in (ROOT / "src" / "scripts" / "shared" / "pages.ts").read_text()
