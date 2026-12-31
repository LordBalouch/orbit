import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { DEBATE, HISTORY, V1_PICTURE, wrongBy } from "./history.ts";

test("the history runs forward in time within each group and every estimate has a truth", () => {
  for (const g of HISTORY) {
    const years = g.estimates.map((e) => e.year);
    expect([...years].sort((a, b) => a - b)).toEqual(years);
    for (const e of g.estimates) {
      expect(e.value).toBeGreaterThan(0);
      expect(e.today).toBeGreaterThan(0);
    }
  }
  expect(new Set(HISTORY.map((g) => g.key)).size).toBe(HISTORY.length);
});

test("the distance to the Sun closes in from Aristarchus to the radar", () => {
  const au = HISTORY.find((g) => g.key === "au")?.estimates ?? [];
  expect(1 / wrongBy(au[0])).toBeCloseTo(20.5, 0);
  expect(Math.abs(wrongBy(au[au.length - 1]) - 1)).toBeLessThan(1e-5);
  // Newcomb's 8.80″ comes to 149.5 million km.
  expect(au[4].value / 1e6).toBeCloseTo(149.5, 1);
  // Bessel's 0.314″ is 10.4 light years.
  const stars = HISTORY.find((g) => g.key === "stars")?.estimates ?? [];
  expect(stars[1].value).toBeCloseTo(10.39, 1);
});

test("the Great Debate: Shapley was right about the Sun, Curtis about the spirals", () => {
  expect(DEBATE.map((q) => q.right)).toEqual(["neither", "shapley", "curtis"]);
  expect(existsSync(new URL(`../../../public/img/${V1_PICTURE.file}`, import.meta.url))).toBe(true);
});
