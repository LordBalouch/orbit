import { expect, test } from "vitest";
import { seededRandom } from "./plot.ts";
import { chance, sample } from "./slit.ts";

test("both slits open: bright in the middle, dark stripes between", () => {
  expect(chance(0, false)).toBeCloseTo(1, 6);
  expect(chance(1 / 6, false)).toBeLessThan(1e-6);
});

test("watched: no dark stripes near the middle", () => {
  for (let u = -0.3; u <= 0.3; u += 0.02) expect(chance(u, true)).toBeGreaterThan(0.5);
});

test("the hits pile up in the bright stripes", () => {
  const random = seededRandom(7);
  const hits = Array.from({ length: 4000 }, () => sample(random, false));
  const near = (c: number) => hits.filter((u) => Math.abs(u - c) < 0.04).length;
  expect(near(0)).toBeGreaterThan(10 * near(1 / 6));
});
