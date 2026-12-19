"""The collision with Andromeda on level 4 (src/scripts/galakser/kollisjon.js), run in node."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
M31 = [-370.67, 612.66, -283.12]  # kpc, as in public/data/galakser/nabo.json


def run_js(script: str):
    if not shutil.which("node"):
        pytest.skip("node is not installed")
    url = (ROOT / "src" / "scripts" / "galakser" / "kollisjon.js").as_uri()
    code = f"import * as K from {json.dumps(url)};\nconst m31 = {json.dumps(M31)};\n{script}"
    out = subprocess.run(
        ["node", "--input-type=module"], input=code, capture_output=True, text=True, check=True
    )
    return json.loads(out.stdout)


def test_andromeda_is_where_the_catalogue_puts_it():
    nabo = json.loads((ROOT / "public" / "data" / "galakser" / "nabo.json").read_text())
    (g,) = [g for g in nabo if g["navn"] == "Andromedagalaksen"]
    assert [g["x"] * 1000, g["y"] * 1000, g["z"] * 1000] == pytest.approx(M31, abs=0.01)


def test_hubble_speed_merges_in_about_five_billion_years():
    # The classic result (van der Marel et al. 2012): a near head-on collision in 4 to 5 Gyr.
    r = run_js(
        "const s = K.centres(m31, 17); console.log(JSON.stringify({touch: s.touch, merged: s.merged}));"
    )
    assert 3.5 < r["touch"] < 4.8
    assert 4 < r["merged"] < 6


def test_gaia_speed_gives_a_wide_first_pass():
    # Sawala et al. 2025: with the Gaia speed, a first pass far apart and a late merger, if any.
    r = run_js("const s = K.centres(m31, 76); console.log(JSON.stringify(s.first));")
    assert r["d"] > 100
    assert 4 < r["t"] < 7


def test_the_centre_of_mass_stays_put_and_stars_ride_along():
    r = run_js("""
const s = K.centres(m31, 76);
const M = K.MW.m + K.M31.m, cm = (i) => [0, 1, 2].map((k) => (s.mw[i * 3 + k] * K.MW.m + s.m31[i * 3 + k] * K.M31.m) / M);
const st = K.discs(s, 600, 800);
for (let i = 0; i < 500; i++) {
  const a = [0, 1, 2].map((k) => s.mw[(2 * i + 1) * 3 + k]), b = [0, 1, 2].map((k) => s.m31[(2 * i + 1) * 3 + k]);
  K.stepStars(st, a, b, 0.002);
}
const c = [0, 1, 2].map((k) => s.mw[1000 * 3 + k]);
let near = 0;
for (let i = 0; i < 600; i++) if (Math.hypot(...[0, 1, 2].map((k) => st.pos[i * 3 + k] - c[k])) < 40) near++;
console.log(JSON.stringify({ a: cm(0), b: cm(s.n - 1), near, sun: Math.hypot(...[0, 1, 2].map((k) => st.pos[k] - c[k])) }));
""")
    assert r["b"] == pytest.approx(r["a"], abs=1e-6)
    # After a billion years the Milky Way's stars are still round its centre, the Sun too.
    assert r["near"] == 600
    assert 7 < r["sun"] < 10
