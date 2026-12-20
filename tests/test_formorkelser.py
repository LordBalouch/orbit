"""Meteor showers on level 1: the sums in src/scripts/formork.js, run in node. The eclipse
tables are tested in pipeline/eclipses.test.ts."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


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
