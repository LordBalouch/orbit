"""Eclipses and meteor showers on level 1: the NASA tables (orbit/formorkelser.py), the data
on the page, and the sums in src/scripts/formork.js run in node."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from orbit.formorkelser import parse_lunar, parse_path, parse_solar

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / "public" / "data" / "formorkelser.json").read_text())

SOLAR_ROW = """<tr class="odd">
<td><a href="../SEplot/SEplot2001/SE2027Aug02T.GIF" target=GLOBE>  2027 Aug 02 </a></td>
<td><a href="../SEanimate/SEanimate2001/SE2027Aug02T.GIF" target=ANIMATE> 10:07:49 </a></td>
<td><a href="../SEgoogle/SEgoogle2001/SE2027Aug02Tgoogle.html" target=GOOGLE> Total </a></td>
<td><a href="../SEsaros/SEsaros136.html" target=SAROS> 136 </a></td>
<td> 1.079</td>
<td><a href="../SEpath/SEpath2001/SE2027Aug02Tpath.html" target=PATH> 06m23s </a></td>
<td> Africa, Europe, Mid East, w & s Asia
<br /><strong>[Total:Morocco, Spain, Algeria]</strong></td>
</tr>"""
LUNAR_ROW = """<tr>
<td><a href="../LEplot/LEplot2001/LE2028Dec31T.pdf" target=GLOBE>  2028 Dec 31 </a></td>
<td> 16:53:15 </td>
<td>Total</td>
<td><a href="../LEsaros/LEsaros125.html" target=SAROS> 125 </a></td>
<td> 1.246</td>
<td> 01h11m </td>
<td> Europe, Africa, Asia</td>
</tr>"""
PATH_ROWS = """ Limits  28 48.0N 044 56.6W  27 07.3N 044 01.4W  27 57.7N 044 28.6W  1.060   0   -  206  03m06.1s
 08:26   30 43.3N 038 53.6W  30 02.1N 034 13.5W  30 29.3N 036 14.0W  1.063   8  74  213  03m24.6s
 11:48                       11 02.4S 083 31.9E  11 06.1S 086 25.2E  1.058   0   -  211  03m14.9s"""


def test_the_nasa_tables_are_read():
    (s,) = parse_solar(SOLAR_ROW)
    assert s["t"] == "2027-08-02T10:06:39Z"  # TD less ΔT
    assert (s["type"], s["magnitude"], s["varighet"]) == ("T", 1.079, "06m23s")
    assert s["sentral"] == "Morocco, Spain, Algeria"
    assert s["sett"] == "Africa, Europe, Mid East, w & s Asia"
    (m,) = parse_lunar(LUNAR_ROW)
    assert (m["type"], m["magnitude"], m["t"]) == ("T", 1.246, "2028-12-31T16:52:05Z")
    rows = parse_path(PATH_ROWS)
    assert rows[0] == ["08:26", 30.722, -38.893, 30.035, -34.225, 30.488, -36.233, 213, 204.6]
    assert rows[1][1:3] == [None, None] and rows[1][5:7] == [-11.102, 86.42]


def test_the_data_covers_the_coming_years():
    sol, maane = DATA["sol"], DATA["maane"]
    assert len(sol) >= 20 and len(maane) >= 20
    aug = next(e for e in sol if e["dato"] == "2027 Aug 02")
    assert aug["type"] == "T" and len(aug["sti"]) > 80
    # The path crosses the Strait of Gibraltar and goes close to Luxor.
    gib = min(aug["sti"], key=lambda r: abs(r[6] + 5.6))
    assert gib[5] == pytest.approx(35.9, abs=0.5)
    # Every central eclipse has a path, and no partial one has.
    for e in sol:
        assert bool(e["sti"]) == (e["type"] != "P"), e["dato"]


def run_js(script: str):
    if not shutil.which("node"):
        pytest.skip("node is not installed")
    root = (ROOT / "src" / "scripts").as_uri()
    code = f"""
import * as K from "{root}/solar-system/kepler.ts";
const planets = {(ROOT / "public" / "data" / "solar-system" / "planets.json").read_text()};
const earth = planets.find((p) => p.name === "Earth");
{script}"""
    # formork.js imports three; only the pure sums are tested, copied out of the module.
    out = subprocess.run(
        ["node", "--input-type=module"], input=code, capture_output=True, text=True, check=True
    )
    return json.loads(out.stdout)


def test_meteor_shower_peaks_fall_on_their_usual_dates():
    src = (ROOT / "src" / "scripts" / "formork.js").read_text()
    # The functions that need no three.js: the Sun's longitude and the time it reaches a value.
    start, end = src.index("// The Sun's longitude"), src.index("// The next peaks")
    funcs = src[start:end].replace("export function", "function")
    got = run_js(f"""const DEG = Math.PI / 180;
{funcs}
const at = (l) => new Date(whenLongitude(earth, l, Date.UTC(2027, 0, 1))).toISOString().slice(0, 10);
console.log(JSON.stringify({{ per: at(140.0), gem: at(262.2), lit: moonLit(earth, Date.UTC(2027, 4, 6, 12)) }}));""")
    assert got["per"] in ("2027-08-12", "2027-08-13")
    assert got["gem"] in ("2027-12-14", "2027-12-15")
    assert got["lit"] < 0.05  # new moon on 6 May 2027
