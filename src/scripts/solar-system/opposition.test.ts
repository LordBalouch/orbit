/* Oppositions against the almanacs. */

import { readFileSync } from "node:fs";

import type { Planet } from "./data.ts";
import { type Vector, jdOf, planetPosition } from "./kepler.ts";
import { arcsec, oppositionHtml, oppositions } from "./opposition.ts";

const planets = JSON.parse(
  readFileSync(new URL("../../../public/data/solar-system/planets.json", import.meta.url), "utf8"),
) as Planet[];
const at =
  (name: string) =>
  (jd: number): Vector =>
    planetPosition(planets.find((x) => x.name === name)!.elements, jd);
const day = (iso: string) => jdOf(Date.parse(`${iso}T00:00:00Z`));
const earth = at("Earth");
const near = (jd: number, iso: string) => expect(Math.abs(jd - day(iso))).toBeLessThan(1.5);

test("the next oppositions of Mars, the best in 2035", () => {
  const list = oppositions(at("Mars"), earth, day("2024-06-01"), day("2036-06-01"));
  const dates = [
    "2025-01-16",
    "2027-02-19",
    "2029-03-25",
    "2031-05-04",
    "2033-06-27",
    "2035-09-15",
  ];
  expect(list.length).toBe(dates.length);
  list.forEach((o, k) => near(o.jd, dates[k]));
  const best = list.reduce((a, b) => (b.distance < a.distance ? b : a));
  near(best.jd, "2035-09-15");
  expect(best.distance).toBeCloseTo(0.38, 1);
});

test("Jupiter and Saturn", () => {
  const [j] = oppositions(at("Jupiter"), earth, day("2025-06-01"), day("2026-06-01"));
  const [s] = oppositions(at("Saturn"), earth, day("2025-06-01"), day("2026-06-01"));
  expect(Math.abs(j.jd - day("2026-01-10"))).toBeLessThan(1.5);
  expect(Math.abs(s.jd - day("2025-09-21"))).toBeLessThan(1.5);
});

test("Jupiter looks about 46 seconds of arc across at opposition", () => {
  const [o] = oppositions(at("Jupiter"), earth, day("2025-06-01"), day("2026-06-01"));
  expect(arcsec(69911, o.distance)).toBeGreaterThan(44);
  expect(arcsec(69911, o.distance)).toBeLessThan(48);
  expect(oppositionHtml("Jupiter", [o], 69911, false)).toContain("opposisjon");
});
