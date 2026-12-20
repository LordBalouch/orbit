/* The page's own arithmetic, against vectors from JPL Horizons (fetched 2026-12-14). */

import { readFileSync } from "node:fs";

import type { Moon, Planet, SmallBodies, Spacecraft } from "./data.ts";
import {
  type Vector,
  craftPosition,
  moonPosition,
  planetPosition,
  smallBodyPosition,
} from "./kepler.ts";

const read = <T>(name: string): T =>
  JSON.parse(
    readFileSync(
      new URL(`../../../public/data/solar-system/${name}.json`, import.meta.url),
      "utf8",
    ),
  ) as T;
const distance = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const length = (a: readonly number[]) => Math.hypot(a[0], a[1], a[2]);

// Heliocentric ecliptic J2000 vectors in AU.
const PLANETS: [string, number, Vector][] = [
  ["Mars", 2443392.5, [0.8799623983, 1.1909381865, 0.0032656789]],
  ["Mars", 2461388.5, [-0.8263492616, 1.409148964, 0.0497923192]],
  ["Jupiter", 2443392.5, [0.6999325946, 5.0492830718, -0.036443747]],
  ["Jupiter", 2461388.5, [-3.898309214, 3.6345868801, 0.072121534]],
  ["Earth", 2443392.5, [0.9669740516, -0.2844466713, -0.0000092407]], // Earth-Moon barycentre
  ["Earth", 2461388.5, [0.1435099736, 0.9739186845, -0.0000617075]],
  ["Neptune", 2461388.5, [29.8240038254, 1.6133263162, -0.720513698]],
];
// 100 days after the elements' epoch.
const SMALL: [string, Vector][] = [
  ["1 Ceres", [0.4280430271, 2.6500396994, 0.0050411643]],
  ["136199 Eris", [85.0893554301, 39.6848227516, -17.2567093092]],
  ["433 Eros", [-0.2400610023, -1.6290945844, -0.2134026681]],
];
const CRAFT: [string, number, Vector][] = [
  ["Voyager 1", 2444239.7, [-6.5748157875, 2.0778320395, 0.2244570147]],
  ["Parker Solar Probe", 2461388.3, [0.2210409819, -0.3752596084, -0.0179328249]],
];
// Planet-centred ecliptic J2000 vectors in km: J2000, 14 December 2026 and 2047. Phobos, Io and
// Ganymede, Titan and Iapetus, Miranda and Titania, Triton, Charon, and our Moon (which the page
// computes from its own series).
const MOONS: [number, number, Vector][] = [
  [301, 2451545.0, [-291608.4, -274979.7, 36271.2]],
  [301, 2461388.5, [286817.5, -283405.5, -4054.7]],
  [301, 2469000.5, [-361602.9, 44998.0, -30696.7]],
  [401, 2461388.5, [1373.9, -9254.3, -1142.9]],
  [401, 2469000.5, [-7199.3, -5010.3, 3422.4]],
  [501, 2451545.0, [399714.2, 129266.7, 10663.3]],
  [501, 2469000.5, [-74507.2, -416505.8, -15972.8]],
  [503, 2461388.5, [-1016652.8, 343634.3, -1755.2]],
  [606, 2461388.5, [-387475.1, -1017065.4, 562947.4]],
  [608, 2469000.5, [-2350610.3, -2577010.6, 1049603.3]],
  [705, 2461388.5, [-110933.0, 24620.8, -62867.8]],
  [703, 2469000.5, [-130057.3, -29493.0, -414556.7]],
  [801, 2461388.5, [-244573.4, 52038.0, 251608.4]],
  [901, 2469000.5, [3849.1, -6979.5, -17902.4]],
];

test("planets match Horizons", () => {
  const planets = new Map(read<Planet[]>("planets").map((p) => [p.name, p.elements]));
  const missed: string[] = [];
  for (const [name, jd, want] of PLANETS) {
    const got = planetPosition(planets.get(name)!, jd);
    // Table 1 is an approximation (JPL gives errors of up to a few hundred arcseconds for the
    // outer planets): within 0.1 % of the distance from the Sun is good to a pixel.
    if (!(distance(got, want) < 1e-3 * length(want) + 2e-4)) missed.push(`${name} ${jd}`);
  }
  expect(missed).toEqual([]);
});

test("small bodies match Horizons near their epoch", () => {
  const d = read<SmallBodies>("small-bodies");
  const missed: string[] = [];
  for (const [name, want] of SMALL) {
    const i = d.name.indexOf(name);
    const got = smallBodyPosition(
      d.a[i], d.e[i], d.i[i], d.om[i], d.w[i], d.ma[i], d.epoch[i], 2451545 + d.epoch[i] + 100,
    ); // prettier-ignore
    if (!(distance(got, want) < 2e-3 * length(want))) missed.push(name);
  }
  expect(missed).toEqual([]);
});

test("spacecraft between samples match Horizons", () => {
  const craft = new Map(read<Spacecraft[]>("spacecraft").map((c) => [c.name, c]));
  const missed: string[] = [];
  for (const [name, jd, want] of CRAFT) {
    const got = craftPosition(craft.get(name)!, jd);
    expect(got).not.toBeNull();
    if (!(distance(got!, want) < 5e-4)) missed.push(name);
  }
  expect(missed).toEqual([]);
});

test("moons match Horizons", () => {
  const moons = new Map(read<Moon[]>("moons").map((m) => [m.code, m]));
  const missed: string[] = [];
  for (const [code, jd, want] of MOONS) {
    const got = moonPosition(moons.get(code)!, jd).map((x) => x * 149597870.7);
    // Within 0.3 % of the distance from the planet: a pixel when the orbit fills the screen.
    if (!(distance(got, want) < 3e-3 * length(want))) missed.push(`${code} ${jd}`);
  }
  expect(missed).toEqual([]);
});
