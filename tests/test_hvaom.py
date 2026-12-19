"""«Hva om?» on level 1: the collision model in src/scripts/kessler.js, run in Node."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
YEAR = 365.25 * 86400


def run(body: str):
    if not shutil.which("node"):
        pytest.skip("node is not installed")
    url = (ROOT / "src" / "scripts" / "kessler.js").as_uri()
    code = f"import * as K from {json.dumps(url)};{body}"
    out = subprocess.run(
        ["node", "--input-type=module"], input=code, capture_output=True, text=True, check=True
    )
    return json.loads(out.stdout)


def test_the_breakup_model_and_the_orbits():
    n, n2, radii, speed = run(
        "const f = K.collide({h: 840, lat: 63, ra: 30,"
        " parents: [{mass: 8900, inc: 71}, {mass: 1000, inc: 98.7}]});"
        "const out = new Float32Array(f.n * 3); K.positions(f, 0, out);"
        "const r = []; for (let k = 0; k < f.n; k++) if (out[k*3] === out[k*3])"
        " r.push(Math.hypot(out[k*3], out[k*3+1], out[k*3+2]));"
        "console.log(JSON.stringify([f.n, K.pieces(9900), [Math.min(...r), Math.max(...r)],"
        " f.speed]))"
    )
    # 0.1 · 9900^0.75 · 0.1^-1.71, the standard breakup model for pieces over 10 cm.
    assert n == n2 == pytest.approx(5090, abs=5)
    # At the moment of the collision every piece is at the same place.
    assert radii[0] == pytest.approx(radii[1], abs=1e-5)
    assert radii[0] == pytest.approx(1 + 840 / 6378.137, abs=1e-5)
    # Two orbits at 71° and 98.7° meet at several km/s.
    assert 5 < speed < 11


def test_lifetimes_grow_with_height():
    lives = run("console.log(JSON.stringify([400, 550, 840, 1200].map((h) => K.lifetime(h, 0.1))))")
    years = [x / YEAR for x in lives]
    assert years == sorted(years)
    assert years[0] < 0.5
    assert 0.1 < years[1] < 2
    assert 5 < years[2] < 40
    assert years[3] > 100


def test_calibrated_against_the_2009_collision():
    # Iridium 33 and Kosmos 2251, about 790 km: 726 of 2,382 catalogued pieces still up
    # after 17.85 years.
    left = run(
        "const f = K.collide({h: 790, lat: 72, ra: 30,"
        " parents: [{mass: 560, inc: 86.4}, {mass: 900, inc: 74}]});"
        "const r = K.remaining(f, [0, 17.85 * 365.25 * 86400]);"
        "console.log(JSON.stringify(r[1] / r[0]))"
    )
    assert left == pytest.approx(726 / 2382, abs=0.04)


def test_j2_spreads_the_cloud_round_the_earth():
    spread = run(
        "const f = K.collide({h: 840, lat: 63, ra: 30,"
        " parents: [{mass: 8900, inc: 71}, {mass: 1000, inc: 98.7}]});"
        "const y = 365.25 * 86400;"
        "console.log(JSON.stringify([0, y / 12, 3 * y].map((t) => K.spread(f, t, 0))))"
    )
    assert spread[0] < 10
    assert spread[0] < spread[1] < spread[2]
    assert spread[2] > 200


def impact(body: str):
    if not shutil.which("node"):
        pytest.skip("node is not installed")
    url = (ROOT / "src" / "scripts" / "nedslag.js").as_uri()
    code = f"import * as N from {json.dumps(url)};{body}"
    out = subprocess.run(
        ["node", "--input-type=module"], input=code, capture_output=True, text=True, check=True
    )
    return json.loads(out.stdout)


def test_impacts_we_know():
    chel, tung, meteor, chicx = impact(
        "console.log(JSON.stringify(["
        "N.impact({L0: 19, rho: 3300, v0: 19160, angle: 18}),"
        "N.impact({L0: 60, rho: 2000, v0: 15000, angle: 45}),"
        "N.impact({L0: 50, rho: 7800, v0: 12800, angle: 45}),"
        "N.impact({L0: 10000, rho: 2600, v0: 20000, angle: 45})]))"
    )
    # Chelyabinsk 2013: about half a megatonne, burst some 27–30 km up.
    assert 0.3 < chel["mt"] < 0.7
    assert 20000 < chel["airburst"] < 40000
    # Tunguska 1908: burst 5–10 km up.
    assert 3000 < tung["airburst"] < 12000
    # Meteor Crater, Arizona: an iron of about 50 m; the crater is 1.2 km.
    assert "airburst" not in meteor
    assert 900 < meteor["crater"] < 1800
    # Chicxulub: a complex crater of 100–200 km, and once in a hundred million years or so.
    assert not chicx["craterSimple"]
    assert 80e3 < chicx["crater"] < 250e3
    assert 3e7 < chicx["every"] < 1e9


def test_the_blast():
    p, r1, r2, high = impact(
        "const E = 1e6 * N.KT;"
        "console.log(JSON.stringify([N.overpressure(290, N.KT),"
        " N.blastRadius(34470, E), N.blastRadius(6895, E), N.blastRadius(34470, E, 1e5)]))"
    )
    # The reference point of the scaling: a 1 kt surface burst gives 75 kPa at 290 m.
    assert p == pytest.approx(75000)
    # Lower pressure reaches further; a burst high enough leaves the ground below it.
    assert 0 < r1 < r2
    assert high == 0
