/* What if the Earth went faster or slower: the two-body orbits. */

import type { Vector } from "./kepler.ts";
import { orbitFrom, orbitPoints, whatifOut } from "./whatif.ts";

const V = 0.01720209895; // circular speed at 1 AU, AU a day
const r: Vector = [1, 0, 0];
const at = (f: number) => orbitFrom(r, [0, V * f, 0]);

test("today's speed on a circle keeps a one-year round orbit", () => {
  const o = at(1);
  expect(o.e).toBeLessThan(1e-9);
  expect(o.a).toBeCloseTo(1, 9);
  expect(orbitPoints(o).length).toBe(361 * 3);
  expect(whatifOut(o, 1, 29.8)).toContain("365");
});

test("faster swings out, √2 times escapes", () => {
  const o = at(1.2);
  expect(o.p / (1 + o.e)).toBeCloseTo(1, 9);
  expect(o.p / (1 - o.e)).toBeGreaterThan(2);
  expect(at(Math.SQRT2 + 1e-6).e).toBeGreaterThanOrEqual(1);
  expect(whatifOut(at(1.5), 1.5, 29.8)).toContain("fri");
});

test("much slower falls into the Sun", () => {
  expect(whatifOut(at(0.05), 0.05, 29.8)).toContain("treffer");
});
