/* The old models of the solar system against the real orbits. */

import { readFileSync } from "node:fs";

import type { Planet } from "./data.ts";
import { type Vector, jdOf, planetPosition } from "./kepler.ts";
import { aroundEarth, circleMiss, circlePosition, emptyFocus, orbitLine } from "./models.ts";

const planets = JSON.parse(
  readFileSync(new URL("../../../public/data/solar-system/planets.json", import.meta.url), "utf8"),
) as Planet[];
const el = (name: string) => planets.find((x) => x.name === name)!.elements;
const day = (iso: string) => jdOf(Date.parse(`${iso}T00:00:00Z`));
const now = day("2026-12-22");

test("a circle keeps the real size and runs with the mean motion", () => {
  const c = circlePosition(el("Mars"), now);
  const p = planetPosition(el("Mars"), now);
  expect(Math.hypot(...c)).toBeCloseTo(1.5237, 3);
  // The real Mars is never more than about 2e (10.7 degrees) from its circle place.
  const a = Math.atan2(c[1], c[0]);
  const b = Math.atan2(p[1], p[0]);
  expect(Math.abs(((((a - b) * 180) / Math.PI + 540) % 360) - 180)).toBeLessThan(11);
});

test("pure circles put Mars many degrees wrong, as Kepler found", () => {
  const miss = circleMiss(el("Mars"), el("Earth"), now, now + 365.25 * 32);
  expect(miss).toBeGreaterThan(5);
  expect(miss).toBeLessThan(40);
  // Jupiter's orbit is rounder: smaller miss.
  expect(circleMiss(el("Jupiter"), el("Earth"), now, now + 365.25 * 24)).toBeLessThan(miss);
});

test("the path round the Earth starts at the planet seen from today's Earth", () => {
  const earth = (t: number): Vector => planetPosition(el("Earth"), t);
  const path = aroundEarth((t) => planetPosition(el("Mars"), t), earth, now, now + 10, now, 2);
  const p = planetPosition(el("Mars"), now);
  expect(path[0]).toBeCloseTo(p[0], 6);
  expect(path.length).toBe(18);
});

test("the empty focus lies 2ae from the Sun", () => {
  const f = emptyFocus(el("Mars"), now);
  expect(Math.hypot(...f)).toBeCloseTo(2 * 1.5237 * 0.0934, 2);
  expect(orbitLine(el("Mars"), now, true).length).toBe(361 * 3);
});
