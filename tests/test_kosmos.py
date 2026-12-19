import json
import math
import shutil
import struct
import subprocess
from pathlib import Path

import pytest

from orbit.kosmos import (
    AGE_GYR,
    HORIZON_MPC,
    MLY_PER_MPC,
    Z_CMB,
    _radec_to_gal,
    abell_id,
    abell_part,
    build_quasars,
    comoving_mpc,
    famous_x,
    lookback_gyr,
)

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data" / "kosmos"


def test_planck_cosmology():
    # Planck 2018 (TT,TE,EE+lowE+lensing+BAO): 13.787 ± 0.020 billion years.
    age, horizon_gly = AGE_GYR, HORIZON_MPC * MLY_PER_MPC / 1000
    assert age == pytest.approx(13.787, abs=0.02)
    # The edge of the observable universe, 46 billion light years away today.
    assert horizon_gly == pytest.approx(46.2, abs=0.2)
    # At z = 1 the usual calculators give about 3 395 Mpc and 7.9 billion years.
    assert comoving_mpc(1) == pytest.approx(3395, abs=5)
    assert lookback_gyr(1) == pytest.approx(7.93, abs=0.02)
    # The microwave background: 45 billion light years away, sent 380 000 years after the start.
    assert comoving_mpc(Z_CMB) * MLY_PER_MPC / 1000 == pytest.approx(45.3, abs=0.2)
    assert (AGE_GYR - lookback_gyr(Z_CMB)) * 1e9 == pytest.approx(375_000, abs=15_000)
    # Close by, Hubble's law.
    assert comoving_mpc(0.001) == pytest.approx(299792.458 * 0.001 / 67.66, rel=2e-3)
    assert comoving_mpc(0) == 0 and lookback_gyr(0) == 0


def test_galactic_coordinates():
    lon, lat = _radec_to_gal(266.40499, -28.93617)  # the centre of the Milky Way, Sgr A*
    assert min(lon, 360 - lon) < 1e-3 and abs(lat) < 1e-3
    assert _radec_to_gal(192.85948, 27.12825)[1] == pytest.approx(90)  # the galactic north pole
    # The Coma cluster: l = 58.1, b = +88.0.
    lon, lat = _radec_to_gal(194.9529, 27.9806)
    assert lon == pytest.approx(58.1, abs=0.2) and lat == pytest.approx(88.0, abs=0.1)


def test_abell_names():
    assert abell_id("ABELL 426") == abell_id("A0426B") == abell_id("A426") == "A0426"
    assert abell_id("RXC J1259.7+2756") == ""
    assert abell_part("A3558 (B)") == "B" and abell_part("A3558C") == "C"
    # No letter, or A, is the main part.
    assert abell_part("A1656") == "" and abell_part("A2151a") == ""
    assert famous_x("1ES0657-558, Bullet") == ("Kulehopen", "Bullet Cluster")
    assert famous_x("RXC J0000.1+0816") is None


def test_quasars_are_packed_in_eight_bytes(tmp_path):
    rows = ["z\t_Glon\t_Glat", "\tdeg\tdeg", "---\t---\t---"]
    rows += ["2.0\t10\t20", "0.01\t0\t0", "7.0\t200\t-45", "\t1\t1", "6.1\t90\t0"]
    (tmp_path / "dr16q.tsv").write_text("\n".join(rows) + "\n")
    data, meta = build_quasars(tmp_path, keep=1)
    # Too close (0.01) and no redshift are dropped; everything beyond 5 is kept besides the sample.
    assert meta["alle"] == 3 and meta["over5"] == 2 and meta["utvalg"] == 2
    got = [struct.unpack_from("<hhhH", data, i) for i in range(0, len(data), 8)]
    assert [g[3] / 2000 for g in got] == [6.1, 7.0]
    x, y, z = (v / 2 for v in got[0][:3])
    assert math.hypot(x, y, z) == pytest.approx(comoving_mpc(6.1), abs=1)
    assert x == pytest.approx(0, abs=1) and z == pytest.approx(0, abs=1) and y > 0  # l = 90


def test_the_built_files_hang_together():
    meta = json.loads((DATA / "meta.json").read_text())
    hoper = json.loads((DATA / "hoper.json").read_text())
    n = meta["hoper"]
    assert all(len(hoper[k]) == n for k in ("x", "y", "z", "rs", "M", "kat", "navn"))
    assert sum(meta["per_kat"]) == n
    assert (DATA / "kvasarer.bin").stat().st_size == 8 * meta["kvasarer"]["utvalg"]
    names = set(hoper["navn"])
    assert {"Comahopen", "Virgohopen", "Kulehopen", "Perseushopen"} <= names
    sup = json.loads((DATA / "superhoper.json").read_text())
    assert "Shapley-superhopen" in json.dumps(sup, ensure_ascii=False)


def test_the_page_uses_the_same_cosmology():
    if not shutil.which("node"):
        pytest.skip("node is not installed")
    url = (ROOT / "src" / "scripts" / "kosmos" / "kosmologi.js").as_uri()
    code = (
        f"import * as K from {json.dumps(url)};"
        "console.log(JSON.stringify([K.AGE, K.HORIZON, K.CMB, K.comoving(1), K.lookback(1),"
        " K.comoving(0.05), K.zAtLookback(K.lookback(3))]))"
    )
    out = subprocess.run(
        ["node", "--input-type=module"], input=code, capture_output=True, text=True, check=True
    )
    age, horizon, cmb, d1, t1, d005, z3 = json.loads(out.stdout)
    assert age == pytest.approx(AGE_GYR, abs=2e-3)
    assert horizon == pytest.approx(HORIZON_MPC, rel=1e-3)
    assert cmb == pytest.approx(comoving_mpc(Z_CMB), rel=1e-3)
    assert d1 == pytest.approx(comoving_mpc(1), rel=1e-3)
    assert t1 == pytest.approx(lookback_gyr(1), rel=1e-3)
    assert d005 == pytest.approx(comoving_mpc(0.05), rel=2e-3)
    assert z3 == pytest.approx(3, rel=2e-3)
