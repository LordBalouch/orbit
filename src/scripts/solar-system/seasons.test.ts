/* The seasons against dates that are known: Earth's equinox and solstice, Mars year 38, Saturn's
   and Uranus's equinoxes; and the length of the day against the textbook values. */

import { readFileSync } from "node:fs";

import type { Planet } from "./data.ts";
import { type Vector, jdOf, planetPosition } from "./kepler.ts";
import {
  ageOn,
  dayOf,
  eclipticOf,
  nextBirthday,
  nextTurn,
  poleOf,
  rotationOf,
  solarDay,
  solarLongitude,
  span,
  subsolar,
  tilt,
} from "./seasons.ts";

const planets = JSON.parse(
  readFileSync(new URL("../../../public/data/solar-system/planets.json", import.meta.url), "utf8"),
) as Planet[];
const at = (name: string) => {
  const p = planets.find((x) => x.name === name)!;
  return (jd: number): Vector => planetPosition(p.elements, jd);
};
const lsOf = (name: string, iso: string) => {
  const jd = jdOf(Date.parse(iso));
  const f = at(name);
  const a = f(jd + 0.5);
  const b = f(jd - 0.5);
  return solarLongitude(poleOf(name)!, f(jd), [a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
};
const near = (ls: number, want: number) => Math.abs(((ls - want + 540) % 360) - 180);

test("Earth's pole is the ecliptic's pole tilted by the obliquity", () => {
  const p = eclipticOf(0, 90);
  expect(Math.asin(p[2]) / (Math.PI / 180)).toBeCloseTo(90 - 23.44, 1);
});

test("Ls at known equinoxes and solstices", () => {
  expect(near(lsOf("Earth", "2026-03-20T14:46:00Z"), 0)).toBeLessThan(0.5);
  expect(near(lsOf("Earth", "2026-12-21T20:50:00Z"), 270)).toBeLessThan(0.5);
  expect(near(lsOf("Mars", "2024-11-12T12:00:00Z"), 0)).toBeLessThan(1.5);
  // Saturn's rings edge-on in 2025: the northern autumn.
  expect(near(lsOf("Saturn", "2025-05-06T12:00:00Z"), 180)).toBeLessThan(1.5);
  expect(near(lsOf("Uranus", "2007-12-07T12:00:00Z"), 0)).toBeLessThan(2);
});

const lean = (name: string) => {
  const f = at(name);
  const jd = 2461396.5;
  const r = f(jd);
  const s = f(jd + 1);
  const v: Vector = [s[0] - r[0], s[1] - r[1], s[2] - r[2]];
  return tilt(poleOf(name)!, [
    r[1] * v[2] - r[2] * v[1],
    r[2] * v[0] - r[0] * v[2],
    r[0] * v[1] - r[1] * v[0],
  ]);
};

test("the tilt of the axes", () => {
  expect(lean("Earth")).toBeCloseTo(23.44, 1);
  expect(lean("Mars")).toBeCloseTo(25.19, 0);
  expect(lean("Saturn")).toBeCloseTo(26.73, 0);
  // From the IAU north pole; 97.77° from the pole the planet turns about.
  expect(lean("Uranus")).toBeCloseTo(82.23, 0);
});

test("the Sun overhead at the June solstice is at the tropic", () => {
  const jd = jdOf(Date.parse("2026-06-21T08:24:00Z"));
  expect(subsolar(poleOf("Earth")!, at("Earth")(jd))).toBeCloseTo(23.44, 1);
});

test("the next turn of the seasons on Earth", () => {
  const jd = jdOf(Date.parse("2026-12-23T00:00:00Z"));
  const t = nextTurn(poleOf("Earth")!, at("Earth"), jd, 365.256);
  expect(t.turn).toBe(0);
  // The March equinox 2027: 20 March 20:25 UTC.
  expect(Math.abs(t.jd - jdOf(Date.parse("2027-03-20T20:25:00Z")))).toBeLessThan(0.6);
});

test("a moon in its planet's equator has its planet's pole", () => {
  expect(poleOf("Titan", "Saturn")).toEqual(poleOf("Saturn"));
  expect(poleOf("Nowhere")).toBeNull();
});

test("from sunrise to sunrise", () => {
  expect(solarDay(rotationOf("Earth")!, 365.256)).toBeCloseTo(24, 2);
  expect(solarDay(rotationOf("Mars")!, 686.98)).toBeCloseTo(24.6597, 3);
  expect(solarDay(rotationOf("Mercury")!, 87.969) / 24).toBeCloseTo(175.94, 0);
  expect(solarDay(rotationOf("Venus")!, 224.701) / 24).toBeCloseTo(116.75, 0);
  expect(solarDay(27.3217 * 24, 27.3217)).toBe(Infinity);
  expect(dayOf("Jupiter", 4332.6)).toBeCloseTo(9.926, 2);
  expect(dayOf("Io", 4332.6)).toBeUndefined();
});

test("age and the next birthday", () => {
  const born = Date.parse("2000-01-01T12:00:00Z");
  const now = Date.parse("2026-12-22T12:00:00Z");
  expect(ageOn(born, now, 365.25)).toBeCloseTo(26.97, 2);
  expect(ageOn(born, now, 686.98)).toBeCloseTo(14.34, 2);
  const next = nextBirthday(born, now, 686.98);
  expect(next).toBeGreaterThan(now);
  expect(ageOn(born, next, 686.98)).toBeCloseTo(15, 6);
});

test("spans of time in words", () => {
  expect(span(24.6597)).toBe("24 t 40 min");
  expect(span(2802)).toMatch(/^116,8 /);
  expect(span(Infinity)).toMatch(/^ingen/);
});
