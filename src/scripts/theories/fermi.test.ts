import { expect, test } from "vitest";
import { drakeN, fermiOut, inRadioBubble, nearest, sliderOf, valueOf } from "./fermi.ts";

test("the Drake equation", () => {
  expect(drakeN({ life: 1, mind: 1, talk: 0.2, years: 1e4 })).toBeCloseTo(1320, 0);
  expect(drakeN({ life: 1e-3, mind: 1e-6, talk: 0.1, years: 1e3 })).toBeLessThan(1e-6);
});

test("the nearest one", () => {
  expect(nearest(0.5)).toBeNull();
  // 1 320 in the disk: spread flat, about 1 200 light years apart.
  expect(nearest(1320)).toBeGreaterThan(1000);
  expect(nearest(1320)).toBeLessThan(1300);
  // A billion: close enough to count in 3D.
  expect(nearest(1e9)).toBeLessThan(1000);
  expect(inRadioBubble(1320)).toBeLessThan(0.001);
});

test("the sliders go there and back", () => {
  expect(valueOf("years", 0)).toBeCloseTo(100);
  expect(valueOf("years", 1000)).toBeCloseTo(1e9, -3);
  expect(sliderOf("life", valueOf("life", 400))).toBe(400);
});

test("the answer in words", () => {
  expect(fermiOut({ life: 1e-3, mind: 1e-6, talk: 0.1, years: 1e3 })).toContain("alene");
  expect(fermiOut({ life: 1, mind: 1, talk: 0.2, years: 1e4 })).toContain("samtaler");
});
