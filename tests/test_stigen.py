"""The distance ladder (src/scripts/stigen-tall.js): the sums behind each rung, run in node, give
the known answers."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
JS = ROOT / "src" / "scripts" / "stigen-tall.js"


def run_js(expr: str):
    if not shutil.which("node"):
        pytest.skip("node is not installed")
    code = f'import * as S from "{JS.as_uri()}";\nconsole.log(JSON.stringify({expr}));'
    out = subprocess.run(
        ["node", "--input-type=module"], input=code, capture_output=True, text=True, check=True
    )
    return json.loads(out.stdout)


def test_each_rung_gives_the_known_distance():
    got = run_js("""{
      moon: S.echoKm(2.5),
      proxima: S.parallaxArcsec(4.2465),
      coin: S.coinKm(S.parallaxArcsec(4.2465)),
      v1: S.distanceLy(S.V1.m, S.leavitt(S.V1.days)),
      leavitt10: S.leavitt(10),
      sn: S.apparent(S.SN_M, 1e9),
      back: S.distanceLy(S.apparent(S.SN_M, 3e8), S.SN_M),
      coma: S.hubbleLy(0.0231, 70),
      ha: S.shifted(656.3, 1),
    }""")
    assert got["moon"] == pytest.approx(374_741, rel=1e-4)  # 2.5 s there and back
    assert got["proxima"] == pytest.approx(0.768, abs=0.002)  # Gaia: 768.07 mas
    assert 5 < got["coin"] < 6
    assert 2.2e6 < got["v1"] < 2.7e6  # Andromeda, about 2.5 million light years
    assert got["leavitt10"] == pytest.approx(-4.05)
    assert 17.5 < got["sn"] < 19  # a supernova a billion light years away
    assert got["back"] == pytest.approx(3e8, rel=1e-9)
    assert 3.0e8 < got["coma"] < 3.4e8  # the Coma Cluster
    assert got["ha"] == pytest.approx(1312.6)


def test_the_rungs_overlap_and_climb():
    rungs = run_js("S.RUNGS")
    assert [r["key"] for r in rungs] == [
        "laser",
        "parallakse",
        "cefeider",
        "supernovaer",
        "rodforskyvning",
        "bakgrunnen",
    ]
    for low, high in zip(rungs, rungs[1:], strict=False):
        assert high["lo"] > low["lo"] and high["hi"] >= low["hi"]
    # From parallax up, each rung is calibrated where it overlaps the one below.
    for low, high in zip(rungs[1:], rungs[2:], strict=False):
        assert high["lo"] < low["hi"], (low["key"], high["key"])
    pages = {p.stem + ".html" for p in (ROOT / "src" / "pages").glob("*.astro")}
    for r in rungs:
        assert r["href"].split("#")[0] in pages
    nav = (ROOT / "src" / "scripts" / "shared" / "pages.ts").read_text()
    assert 'href: "distances.html"' in nav
