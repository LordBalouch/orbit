"""The sky seen from a star (level 3): the constellation data, the stars it is drawn between,
and the IAU boundaries that say which constellation a direction is in. The page does the same
sums in src/scripts/stjerner/main.js; here they are checked against what is known."""

import json
import math
import struct
from pathlib import Path

from orbit.stjerner import A_G, unit

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "public" / "data"
CONS = json.loads((DATA / "stjernebilder.json").read_text(encoding="utf-8"))["bilder"]
META = json.loads((DATA / "stjerner" / "meta.json").read_text(encoding="utf-8"))
NAMES = {name: i for i, name, _ in json.loads((DATA / "stjerner" / "navn.json").read_text())}
N = META["n"]
BIN = (DATA / "stjerner" / "stjerner.bin").read_bytes()
POS = struct.unpack_from(f"<{N * 3}f", BIN, META["layout"]["pos"]["offset"])
MG = struct.unpack_from(f"<{N}h", BIN, META["layout"]["mg"]["offset"])


def pos(i):
    return POS[i * 3 : i * 3 + 3]


def ra_dec(g):
    """Galactic unit vector to right ascension and declination, degrees."""
    e = [sum(A_G[r][c] * g[r] for r in range(3)) for c in range(3)]
    return math.degrees(math.atan2(e[1], e[0])), math.degrees(math.asin(max(-1, min(1, e[2]))))


def inside(ring, ra, dec):
    k = False
    for a in range(len(ring)):
        (xa, ya), (xb, yb) = ring[a], ring[a - 1]
        if (ya > dec) != (yb > dec) and ra < (xb - xa) * (dec - ya) / (yb - ya) + xa:
            k = not k
    return k


def constellation(g):
    ra, dec = ra_dec(g)
    for c in CONS:
        if any(inside(c["g"], ra + s, dec) for s in (0, 360, -360, 720, -720)):
            return c["la"]
    return None


def sun_from(name):
    p = pos(NAMES[name])
    d = math.hypot(*p)
    return constellation([-x / d for x in p]), 4.83 + 5 * math.log10(d) - 5


def test_the_constellation_file_has_lines_and_boundaries():
    assert len(CONS) == 89  # 88, with Serpens in two parts
    for c in CONS:
        assert c["la"] and c["l"] and len(c["g"]) >= 4
        for line in c["l"]:
            for ra, dec in line:
                assert -180 <= ra <= 180 and -90 <= dec <= 90
    licence = (DATA / "stjernebilder-LICENSE.txt").read_text(encoding="utf-8")
    assert "Olaf Frohn" in licence and "Redistribution" in licence


def test_known_stars_are_in_their_constellations():
    for name, con in [("Sirius", "Canis Major"), ("Polaris", "Ursa Minor"), ("Betelgeuse", "Orion"),
                      ("Vega", "Lyra"), ("Rigil Kentaurus", "Centaurus"), ("Canopus", "Carina")]:  # fmt: skip
        p = pos(NAMES[name])
        d = math.hypot(*p)
        assert constellation([x / d for x in p]) == con, name


def test_the_sun_seen_from_other_stars():
    # From Alpha Centauri the Sun is a bright star in Cassiopeia; from Vega a faint one in Columba.
    con, m = sun_from("Rigil Kentaurus")
    assert con == "Cassiopeia" and 0 < m < 0.7
    con, m = sun_from("Vega")
    assert con == "Columba" and 3.8 < m < 4.6


def test_the_constellations_are_drawn_between_real_stars():
    # Nearly every corner of the lines is a star the eye can see from the Earth (within 0.4
    # degrees), now that the stars beyond 100 parsecs that the eye can see are in the data.
    near = math.cos(math.radians(0.4))
    cand = []
    for i in range(N):
        p = pos(i)
        d = math.hypot(*p)
        if MG[i] / 1000 + 5 * math.log10(d) - 5 < 6.6:
            cand.append((p[0] / d, p[1] / d, p[2] / d))
    corners = [tuple(v) for c in CONS for line in c["l"] for v in line][::4]
    found = 0
    for ra, dec in corners:
        e = unit(ra, dec)
        g = [sum(A_G[r][k] * e[k] for k in range(3)) for r in range(3)]
        found += any(u[0] * g[0] + u[1] * g[1] + u[2] * g[2] > near for u in cand)
    assert found >= 0.97 * len(corners)


def test_the_visible_stars_farther_out_are_counted():
    assert META["synlige_fjerne"] > 8000
    assert 100 < META["utenfor"] < 200


# ---------- who has heard us? ----------

MSGS = json.loads((DATA / "meldinger.json").read_text(encoding="utf-8"))["meldinger"]


def nearest_star(ra, dec):
    g = [sum(A_G[r][k] * unit(ra, dec)[k] for k in range(3)) for r in range(3)]
    best, bd = -1, math.cos(math.radians(2 / 60))
    for i in range(N):
        p = pos(i)
        d = math.hypot(*p)
        c = (p[0] * g[0] + p[1] * g[1] + p[2] * g[2]) / d
        if c > bd:
            best, bd = i, c
    return best


def test_the_messages_are_sent_to_stars_in_the_map():
    assert len(MSGS) == 30
    missing = []
    for m in MSGS:
        assert m["navn"] and m["mal"] and m["sendt"][:4].isdigit() and m["ly"] > 0
        i = nearest_star(m["ra"], m["dec"])
        d_ly = math.hypot(*pos(i)) * 3.261563777 if i >= 0 else None
        if d_ly is None or abs(d_ly / m["ly"] - 1) > 0.25:
            missing.append(m["mal"])
    # Messier 13 is a cluster 25 000 light years away; TZ Arietis is not in the Gaia sample.
    assert sorted(set(missing)) == ["Messier 13", "TZ Arietis"]


def test_the_message_to_altair_has_arrived():
    m = next(m for m in MSGS if m["mal"] == "Altair")
    d_ly = math.hypot(*pos(nearest_star(m["ra"], m["dec"]))) * 3.261563777
    assert 1999 < int(m["sendt"][:4]) + d_ly < 2001
