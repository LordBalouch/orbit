import { existsSync, readFileSync } from "node:fs";
import { ANDROMEDA, MILKY_WAY, type Vector, centres, discs, stepStars } from "./collision.ts";

const ANDROMEDA_AT: Vector = [-370.67, 612.66, -283.12]; // kpc, as in data/galaxies/nearby.json
const NEARBY = "public/data/galaxies/nearby.json";
const at = (a: Float64Array, i: number): Vector => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];

describe.runIf(existsSync(NEARBY))("the catalogue", () => {
  test("puts Andromeda where the simulation starts it", () => {
    const nearby = JSON.parse(readFileSync(NEARBY, "utf8")) as {
      wiki: string;
      x: number;
      y: number;
      z: number;
    }[];
    const andromeda = nearby.find((g) => g.wiki === "Andromeda Galaxy");
    const kpc = [andromeda?.x ?? 0, andromeda?.y ?? 0, andromeda?.z ?? 0].map((v) => v * 1000);
    kpc.forEach((v, k) => expect(Math.abs(v - ANDROMEDA_AT[k])).toBeLessThan(0.01));
  });
});

test("with the Hubble speed they merge in about five billion years", () => {
  // The classic result (van der Marel et al. 2012): a near head-on collision in 4 to 5 Gyr.
  const s = centres(ANDROMEDA_AT, 17);
  expect(s.touch).toBeGreaterThan(3.5);
  expect(s.touch).toBeLessThan(4.8);
  expect(s.merged).toBeGreaterThan(4);
  expect(s.merged).toBeLessThan(6);
});

test("with the Gaia speed the first pass is wide", () => {
  // Sawala et al. 2025: with the Gaia speed, a first pass far apart and a late merger, if any.
  const { first } = centres(ANDROMEDA_AT, 76);
  expect(first.d).toBeGreaterThan(100);
  expect(first.t).toBeGreaterThan(4);
  expect(first.t).toBeLessThan(7);
});

test("the centre of mass stays put and the stars ride along", () => {
  const s = centres(ANDROMEDA_AT, 76);
  const total = MILKY_WAY.m + ANDROMEDA.m;
  const centreOfMass = (i: number) =>
    [0, 1, 2].map(
      (k) => (at(s.milkyWay, i)[k] * MILKY_WAY.m + at(s.andromeda, i)[k] * ANDROMEDA.m) / total,
    );
  const start = centreOfMass(0);
  centreOfMass(s.n - 1).forEach((v, k) => expect(Math.abs(v - start[k])).toBeLessThan(1e-6));

  const stars = discs(s, 600, 800);
  for (let i = 0; i < 500; i++) {
    stepStars(stars, at(s.milkyWay, 2 * i + 1), at(s.andromeda, 2 * i + 1), 0.002);
  }
  // After a billion years the Milky Way's stars are still round its centre, the Sun too.
  const centre = at(s.milkyWay, 1000);
  const fromCentre = (i: number) =>
    Math.hypot(...[0, 1, 2].map((k) => stars.pos[i * 3 + k] - centre[k]));
  expect(Array.from({ length: 600 }, (_, i) => fromCentre(i)).filter((d) => d < 40)).toHaveLength(
    600,
  );
  expect(fromCentre(0)).toBeGreaterThan(7);
  expect(fromCentre(0)).toBeLessThan(10);
});
