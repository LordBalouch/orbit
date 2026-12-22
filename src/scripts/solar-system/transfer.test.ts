/* The Hohmann numbers against the textbook, and the next window to Mars. */

import { readFileSync } from "node:fs";

import type { Planet } from "./data.ts";
import { type Vector, jdOf, planetPosition } from "./kepler.ts";
import {
  hohmann,
  leadAngle,
  nextWindow,
  phase,
  transferPath,
  tripHtml,
  tripLength,
} from "./transfer.ts";

const planets = JSON.parse(
  readFileSync(new URL("../../../public/data/solar-system/planets.json", import.meta.url), "utf8"),
) as Planet[];
const at =
  (name: string) =>
  (jd: number): Vector =>
    planetPosition(planets.find((x) => x.name === name)!.elements, jd);
const DEG = Math.PI / 180;

test("Earth to Mars by Hohmann", () => {
  const h = hohmann(1, 1.524);
  expect(h.depart).toBeCloseTo(2.94, 1);
  expect(h.arrive).toBeCloseTo(2.65, 1);
  expect(h.days).toBeCloseTo(259, -1);
  expect(leadAngle(h.days, 686.98) / DEG).toBeCloseTo(44.3, 0);
});

test("Venus must be behind us at the start", () => {
  const h = hohmann(1, 0.723);
  expect(h.days).toBeCloseTo(146, -1);
  expect(leadAngle(h.days, 224.7) / DEG).toBeCloseTo(360 - 54, 0);
});

test("the phase between two points", () => {
  expect(phase([0, 1, 0], [1, 0, 0]) / DEG).toBeCloseTo(90, 6);
  expect(phase([1, 0, 0], [0, 1, 0]) / DEG).toBeCloseTo(270, 6);
});

test("the next window to Mars after Christmas 2026 is round the turn of 2028–29", () => {
  const h = hohmann(1, 1.524);
  const from = jdOf(Date.parse("2026-12-22T00:00:00Z"));
  const w = nextWindow(at("Mars"), at("Earth"), leadAngle(h.days, 686.98), from);
  expect(w).toBeGreaterThan(jdOf(Date.parse("2028-10-01T00:00:00Z")));
  expect(w).toBeLessThan(jdOf(Date.parse("2029-02-28T00:00:00Z")));
  const off = phase(at("Mars")(w), at("Earth")(w)) - leadAngle(h.days, 686.98);
  expect(Math.abs(off)).toBeLessThan(1e-4);
});

test("the half ellipse starts at the Earth and ends at the planet's distance", () => {
  const pts = transferPath([0, 1, 0], 1.524, 60);
  expect(pts[0]).toBeCloseTo(0, 6);
  expect(pts[1]).toBeCloseTo(1, 6);
  const end = pts.slice(-3);
  expect(Math.hypot(end[0], end[1])).toBeCloseTo(1.524, 5);
  expect(end[1]).toBeCloseTo(-1.524, 5);
});

test("the words", () => {
  expect(tripLength(259)).toBe("259 dager");
  expect(tripLength(2000)).toBe("5,5 år");
  expect(tripHtml("Mars", "Mars", hohmann(1, 1.524), 2462000)).toContain('data-act="trip"');
});
