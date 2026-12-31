import { expect, test } from "vitest";
import { distanceFactor, factorForPlanck, h0With } from "./carry.ts";

test("an error low on the ladder moves the expansion rate at the top", () => {
  expect(distanceFactor(0, 0)).toBe(1);
  expect(h0With(distanceFactor(0, 0))).toBeCloseTo(73.0);
  expect(distanceFactor(0.02, 0)).toBeCloseTo(1.02); // parallaxes 2 % too large: 2 % further
  expect(distanceFactor(0, 0.1)).toBeCloseTo(1.0471, 4); // 0.1 mag brighter: 4.7 % further
  expect(factorForPlanck()).toBeCloseTo(1.083, 3);
  expect(h0With(factorForPlanck())).toBeCloseTo(67.4);
});
