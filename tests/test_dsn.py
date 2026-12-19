"""NASA's Deep Space Network on level 2 (src/scripts/sol/dsn.js): reading a saved DSN Now file in
node, the way the page reads the live one."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
JS = ROOT / "src" / "scripts" / "sol" / "dsn.js"
NOW = ROOT / "tests" / "data" / "dsn-now.xml"


def run_js(expr: str):
    if not shutil.which("node"):
        pytest.skip("node is not installed")
    code = f"""import * as D from "{JS.as_uri()}";
import fs from "fs";
const now = fs.readFileSync({json.dumps(str(NOW))}, "utf8");
console.log(JSON.stringify({expr}));"""
    out = subprocess.run(
        ["node", "--input-type=module"], input=code, capture_output=True, text=True, check=True
    )
    return json.loads(out.stdout)


def test_links_are_read_from_dsn_now():
    links = run_js("D.parseNow(now)")
    by = {(link["sc"], link["dish"]): link for link in links}
    # Dishes that only test, or point at the network itself, are not links.
    assert all(link["id"] < 0 and link["id"] != -99 for link in links)
    assert all(link["up"] or link["down"] for link in links)
    clipper = by[("EURC", "DSS43")]
    assert clipper["id"] == -159 and clipper["siteName"] == "Canberra" and clipper["size"] == 70
    assert clipper["down"] and not clipper["up"] and clipper["rate"] == 227300
    # One dish can carry two spacecraft at Mars at once.
    assert {("MEX", "DSS25"), ("TGO", "DSS25")} <= by.keys()
    lucy = by[("LUCY", "DSS26")]
    assert lucy["up"] and lucy["down"] and lucy["siteName"] == "Goldstone"


def test_names_rates_and_places():
    got = run_js("""{
      names: D.parseNames('<spacecraftMap><spacecraft name="vgr1" friendlyName="Voyager 1"></spacecraft></spacecraftMap>'),
      rates: [D.rateText(0, true), D.rateText(160, true), D.rateText(20000, true), D.rateText(1250000, false)],
      dish: [D.dishSize("DSS63"), D.dishSize("DSS25")],
      mars: D.PLACES["-168"], moon: D.PLACES["-85"],
    }""")
    assert got["names"] == {"vgr1": "Voyager 1"}
    assert got["rates"] == ["–", "160 b/s", "20 kb/s", "1,3 Mb/s"]
    assert got["dish"] == [70, 34]
    assert got["mars"] == ["mars", "Perseverance"]
    assert got["moon"][0] == "moon"
