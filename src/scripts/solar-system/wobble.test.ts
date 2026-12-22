/* The Sun's wobble round the barycentre against known values. */

import { readFileSync } from "node:fs";

import type { Planet } from "./data.ts";
import { type Vector, jdOf, planetPosition } from "./kepler.ts";
import { baryPath, oneWobble, sunOffset, wobbleNow } from "./wobble.ts";

const planets = JSON.parse(
  readFileSync(new URL("../../../public/data/solar-system/planets.json", import.meta.url), "utf8"),
) as Planet[];
const list = planets.map((p) => ({
  name: p.name,
  at: (jd: number): Vector => planetPosition(p.elements, jd),
}));
const day = (iso: string) => jdOf(Date.parse(`${iso}T00:00:00Z`));

test("Jupiter alone swings the Sun about 1.07 radii at 12.5 m/s", () => {
  const j = oneWobble("Jupiter", 5.2026, 4332.59);
  expect(j.radii).toBeCloseTo(1.07, 2);
  expect(j.speed).toBeCloseTo(12.5, 0);
  expect(oneWobble("Earth", 1, 365.256).speed).toBeCloseTo(0.09, 2);
});

test("the barycentre stays within about 2.2 solar radii", () => {
  let most = 0;
  let least = Infinity;
  for (let t = day("1950-01-01"); t < day("2050-01-01"); t += 30) {
    const r = wobbleNow(list, t).radii;
    most = Math.max(most, r);
    least = Math.min(least, r);
  }
  expect(most).toBeGreaterThan(2);
  expect(most).toBeLessThan(2.3);
  expect(least).toBeLessThan(0.3);
});

test("in 1990 the barycentre was close to the Sun's centre", () => {
  // The well-known close approach of the barycentre to the Sun's centre around 1990.
  let least = Infinity;
  for (let t = day("1989-01-01"); t < day("1991-12-31"); t += 10)
    least = Math.min(least, wobbleNow(list, t).radii);
  expect(least).toBeLessThan(0.3);
});

test("the path is the offset turned round", () => {
  const t = day("2026-12-22");
  const path = baryPath(list, t, t + 20, 10);
  const o = sunOffset(list, t);
  expect(path.length).toBe(9);
  expect(path[0]).toBeCloseTo(-o[0], 6);
});
