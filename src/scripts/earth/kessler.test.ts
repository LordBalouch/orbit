/* «Hva om?» on level 1: the collision model. */

import { collide, lifetime, pieces, positions, remaining, spread } from "./kessler.ts";

const YEAR = 365.25 * 86400;
const ENVISAT = {
  h: 840,
  lat: 63,
  ra: 30,
  parents: [
    { mass: 8900, inc: 71 },
    { mass: 1000, inc: 98.7 },
  ],
};

test("the breakup model and the orbits", () => {
  const f = collide(ENVISAT);
  const out = new Float32Array(f.n * 3);
  positions(f, 0, out);
  const radii: number[] = [];
  for (let k = 0; k < f.n; k++)
    if (!Number.isNaN(out[k * 3]))
      radii.push(Math.hypot(out[k * 3], out[k * 3 + 1], out[k * 3 + 2]));
  // 0.1 · 9900^0.75 · 0.1^-1.71, the standard breakup model for pieces over 10 cm.
  expect(f.n).toBe(pieces(9900));
  expect(Math.abs(f.n - 5090)).toBeLessThanOrEqual(5);
  // At the moment of the collision every piece is at the same place.
  const [low, high] = [Math.min(...radii), Math.max(...radii)];
  expect(high - low).toBeLessThan(1e-5);
  expect(Math.abs(low - (1 + 840 / 6378.137))).toBeLessThan(1e-5);
  // Two orbits at 71° and 98.7° meet at several km/s.
  expect(f.speed).toBeGreaterThan(5);
  expect(f.speed).toBeLessThan(11);
});

test("lifetimes grow with height", () => {
  const years = [400, 550, 840, 1200].map((h) => lifetime(h, 0.1) / YEAR);
  expect(years).toEqual([...years].sort((a, b) => a - b));
  expect(years[0]).toBeLessThan(0.5);
  expect(years[1]).toBeGreaterThan(0.1);
  expect(years[1]).toBeLessThan(2);
  expect(years[2]).toBeGreaterThan(5);
  expect(years[2]).toBeLessThan(40);
  expect(years[3]).toBeGreaterThan(100);
});

test("calibrated against the 2009 collision", () => {
  // Iridium 33 and Kosmos 2251, about 790 km: 726 of 2,382 catalogued pieces still up after
  // 17.85 years.
  const f = collide({
    h: 790,
    lat: 72,
    ra: 30,
    parents: [
      { mass: 560, inc: 86.4 },
      { mass: 900, inc: 74 },
    ],
  });
  const [before, after] = remaining(f, [0, 17.85 * YEAR]);
  expect(Math.abs(after / before - 726 / 2382)).toBeLessThan(0.04);
});

test("J2 spreads the cloud round the Earth", () => {
  const f = collide(ENVISAT);
  const [now, month, later] = [0, YEAR / 12, 3 * YEAR].map((t) => spread(f, t, 0));
  expect(now).toBeLessThan(10);
  expect(now).toBeLessThan(month);
  expect(month).toBeLessThan(later);
  expect(later).toBeGreaterThan(200);
});
