import { existsSync, readFileSync } from "node:fs";

import type {
  ConstellationFile,
  MessageFile,
  StarMeta,
  StarName,
} from "../src/scripts/stars/data.ts";
import { round } from "./shared/files.ts";
import { equatorialUnit, toGalactic } from "./shared/sky.ts";
import {
  K_KMS,
  OUT,
  STAR_TYPES,
  galactic,
  habitableZone,
  iauNames,
  typeOf,
  velocity,
} from "./stars.ts";

const expectClose = (value: number, want: number, within: number) =>
  expect(Math.abs(value - want)).toBeLessThan(within);
const LY_PER_PC = 3.261563777;
const typeName = (magnitude: number, colour: number) => STAR_TYPES[typeOf(magnitude, colour)];

test("the galactic axes point to the centre and the pole", () => {
  // The centre of the Milky Way (Sgr A*) lies on +x, the north galactic pole on +z.
  const [x, y, z] = galactic(266.405, -28.936, 1);
  expectClose(x, 1, 2e-3);
  expectClose(y, 0, 2e-3);
  expectClose(z, 0, 2e-3);
  expectClose(galactic(192.8595, 27.1283, 10)[2], 10, 1e-3);
});

test("velocity from proper motion and radial velocity", () => {
  // Barnard's Star: 10.4 arcsec/yr at a parallax of 547 mas is about 90 km/s across the sky.
  const [pmra, pmdec, parallax] = [-801.551, 10362.394, 546.976];
  const speed = Math.hypot(...velocity(269.452, 4.6934, parallax, pmra, pmdec, null));
  expectClose(speed / ((K_KMS * Math.hypot(pmra, pmdec)) / parallax), 1, 1e-9);
  expectClose(speed, 90, 1);
  // Only a radial velocity, at the galactic pole: straight up.
  expectClose(velocity(192.8595, 27.1283, 10, 0, 0, 25)[2], 25, 1e-3);
});

test("types from colour and magnitude", () => {
  expect(typeName(4.67, 0.82)).toBe("G (like the Sun)");
  expect(typeName(1.4, -0.02)).toBe("A"); // Sirius A
  expect(typeName(11.2, 2.9)).toBe("M and cooler"); // a red dwarf
  expect(typeName(13.0, 0.2)).toBe("White dwarfs");
  expect(typeName(0.4, 1.2)).toBe("Giants"); // the red clump
});

test("IAU names keep spaces and components", () => {
  const text =
    "# comment\n" +
    "Barnard's Star    Barnard's Star    GJ 699       V2500 V2500 Oph _    _           9.54  V  87937      _ 269.454023   4.668288 2017-02-01 \n" +
    "Proxima Centauri  Proxima Centauri  GJ 551       alf   α     Cen C    14396-6050 11.01  V  70890 999999 217.428953 -62.679484 2016-08-21 * \n" +
    "Absolutno         Absolutno         XO-5         _     _     Lyn _    _          11.95  G      _      _ 116.716506  39.094572 2019-12-17 \n";
  const rows = iauNames(text);
  expect(rows.map((r) => r.name)).toEqual(["Barnard's Star", "Proxima Centauri", "Absolutno"]);
  expect(rows[0]).toMatchObject({ designation: "GJ 699", hip: 87937 });
  expect(rows[1].short).toBe("α Cen C");
  expect(rows[2]).toMatchObject({ hip: null, short: "XO-5" });
});

test("the habitable zone for the Sun, and from radius and temperature", () => {
  for (const zone of [habitableZone(0, null, null), habitableZone(null, 1, 5772)]) {
    expectClose(zone?.[0] ?? 0, 0.993, 1e-3);
    expectClose(zone?.[1] ?? 0, 1.705, 1e-3);
  }
  expect(habitableZone(null, null, 5772)).toBeNull();
});

test("rounding is Python's", () => {
  expect(round(139.135, 2)).toBe(139.13); // a little below in binary
  expect(round(412.5, 0)).toBe(412); // a true tie goes to the even digit
  expect(round(413.5, 0)).toBe(414);
  expect(round(-2.5, 0)).toBe(-2);
  expect(round(0.0001234, 5)).toBe(0.00012);
});

// ---------- the sky seen from a star, from the built files ----------

const read = <T>(name: string) => JSON.parse(readFileSync(`${OUT}${name}`, "utf8")) as T;

const direction = (p: number[]) => p.map((x) => x / Math.hypot(...p));
/** Galactic unit vector to right ascension and declination, degrees. */
const raDec = (g: number[]) => {
  // The rotation is orthogonal, so its transpose turns galactic back into ICRS.
  const columns = [0, 1, 2].map((c) =>
    toGalactic([c === 0 ? 1 : 0, c === 1 ? 1 : 0, c === 2 ? 1 : 0]),
  );
  const e = [0, 1, 2].map(
    (c) => columns[c][0] * g[0] + columns[c][1] * g[1] + columns[c][2] * g[2],
  );
  return [
    (Math.atan2(e[1], e[0]) * 180) / Math.PI,
    (Math.asin(Math.max(-1, Math.min(1, e[2]))) * 180) / Math.PI,
  ];
};
const inside = (ring: [number, number][], ra: number, dec: number) => {
  let k = false;
  for (let a = 0; a < ring.length; a++) {
    const [xa, ya] = ring[a];
    const [xb, yb] = ring.at(a - 1) ?? ring[0];
    if (ya > dec !== yb > dec && ra < ((xb - xa) * (dec - ya)) / (yb - ya) + xa) k = !k;
  }
  return k;
};

describe.runIf(existsSync(`${OUT}stars.bin`))("the built files", () => {
  const meta = read<StarMeta>("meta.json");
  const constellations = read<ConstellationFile>("constellations.json").constellations;
  const names = new Map(read<StarName[]>("names.json").map(([i, name]) => [name, i]));
  const bin = readFileSync(`${OUT}stars.bin`);
  const buffer = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength);
  const positions = new Float32Array(buffer, meta.layout.position.offset, meta.n * 3);
  const magnitudes = new Int16Array(buffer, meta.layout.magnitude.offset, meta.n);
  const position = (i: number) => [...positions.subarray(i * 3, i * 3 + 3)];

  const constellationOf = (g: number[]) => {
    const [ra, dec] = raDec(g);
    return constellations.find((c) =>
      [0, 360, -360, 720, -720].some((s) => inside(c.boundary, ra + s, dec)),
    )?.latin;
  };
  const sunFrom = (name: string) => {
    const p = position(names.get(name) ?? -1);
    const d = Math.hypot(...p);
    return [constellationOf(p.map((x) => -x / d)), 4.83 + 5 * Math.log10(d) - 5] as const;
  };

  test("the constellation file has lines and boundaries", () => {
    expect(constellations).toHaveLength(89); // 88, with Serpens in two parts
    for (const c of constellations) {
      expect(c.latin && c.lines.length && c.boundary.length >= 4).toBeTruthy();
      for (const [ra, dec] of c.lines.flat()) {
        expect(Math.abs(ra) <= 180 && Math.abs(dec) <= 90).toBe(true);
      }
    }
    const licence = readFileSync(`${OUT}constellations-LICENSE.txt`, "utf8");
    expect(licence).toContain("Olaf Frohn");
    expect(licence).toContain("Redistribution");
  });

  test("known stars are in their constellations", () => {
    for (const [name, constellation] of [
      ["Sirius", "Canis Major"],
      ["Polaris", "Ursa Minor"],
      ["Betelgeuse", "Orion"],
      ["Vega", "Lyra"],
      ["Rigil Kentaurus", "Centaurus"],
      ["Canopus", "Carina"],
    ]) {
      expect(constellationOf(direction(position(names.get(name) ?? -1)))).toBe(constellation);
    }
  });

  test("the Sun seen from other stars", () => {
    // From Alpha Centauri the Sun is a bright star in Cassiopeia; from Vega a faint one in Columba.
    const [fromAlpha, alphaMagnitude] = sunFrom("Rigil Kentaurus");
    expect(fromAlpha).toBe("Cassiopeia");
    expect(alphaMagnitude > 0 && alphaMagnitude < 0.7).toBe(true);
    const [fromVega, vegaMagnitude] = sunFrom("Vega");
    expect(fromVega).toBe("Columba");
    expect(vegaMagnitude > 3.8 && vegaMagnitude < 4.6).toBe(true);
  });

  // Directions of the stars the eye can see from the Earth.
  const visible: number[][] = [];
  for (let i = 0; i < meta.n; i++) {
    const p = position(i);
    const d = Math.hypot(...p);
    if (magnitudes[i] / 1000 + 5 * Math.log10(d) - 5 < 6.6) visible.push(direction(p));
  }
  const nearest = (g: number[], within: number) =>
    visible.some((u) => u[0] * g[0] + u[1] * g[1] + u[2] * g[2] > within);

  test("the constellations are drawn between real stars", () => {
    // Nearly every corner of the lines is a star the eye can see from the Earth (within 0.4
    // degrees), now that the stars beyond 100 parsecs that the eye can see are in the data.
    const near = Math.cos((0.4 * Math.PI) / 180);
    const corners = constellations.flatMap((c) => c.lines.flat()).filter((_, k) => k % 4 === 0);
    const found = corners.filter(([ra, dec]) => nearest(toGalactic(equatorialUnit(ra, dec)), near));
    expect(found.length).toBeGreaterThanOrEqual(0.97 * corners.length);
  });

  test("the visible stars farther out are counted", () => {
    expect(meta.visibleFar).toBeGreaterThan(8000);
    expect(meta.namedFar > 100 && meta.namedFar < 200).toBe(true);
  });

  // ---------- who has heard us? ----------
  const messages = read<MessageFile>("messages.json").messages;
  /** The star within two arcminutes of a direction, as the page finds it. */
  const starAt = (ra: number, dec: number) => {
    const g = toGalactic(equatorialUnit(ra, dec));
    let best = -1;
    let closest = Math.cos((2 / 60) * (Math.PI / 180));
    for (let i = 0; i < meta.n; i++) {
      const p = position(i);
      const c = (p[0] * g[0] + p[1] * g[1] + p[2] * g[2]) / Math.hypot(...p);
      if (c > closest) [best, closest] = [i, c];
    }
    return best;
  };

  test("the messages are sent to stars in the map", () => {
    expect(messages).toHaveLength(30);
    const missing = new Set<string>();
    for (const m of messages) {
      expect(m.name && m.target && /^\d{4}/.test(m.sent) && m.lightYears > 0).toBeTruthy();
      const i = starAt(m.ra, m.dec);
      const ly = i >= 0 ? Math.hypot(...position(i)) * LY_PER_PC : null;
      if (ly === null || Math.abs(ly / m.lightYears - 1) > 0.25) missing.add(m.target);
    }
    // Messier 13 is a cluster 25 000 light years away; TZ Arietis is not in the Gaia sample.
    expect([...missing].sort()).toEqual(["Messier 13", "TZ Arietis"]);
  });

  test("the message to Altair has arrived", () => {
    const m = messages.find((x) => x.target === "Altair");
    if (!m) throw new Error("no message to Altair");
    const ly = Math.hypot(...position(starAt(m.ra, m.dec))) * LY_PER_PC;
    const arrived = Number(m.sent.slice(0, 4)) + ly;
    expect(arrived > 1999 && arrived < 2001).toBe(true);
  });
});
