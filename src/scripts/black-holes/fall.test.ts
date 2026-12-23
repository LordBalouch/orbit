import { expect, test } from "vitest";
import {
  fallR,
  fallSlider,
  insideTime,
  stretch,
  tearAt,
  tickRate,
  wavelengthColour,
} from "./fall.ts";

test("the clock stops at the horizon and runs at full speed far away", () => {
  expect(tickRate(1)).toBe(0);
  expect(tickRate(4)).toBeCloseTo(Math.sqrt(0.75));
  expect(tickRate(1e6)).toBeCloseTo(1);
});

test("a small hole tears you apart far outside, a giant one lets you through", () => {
  expect(tearAt(10)).toBeGreaterThan(5);
  expect(tearAt(4.3e6)).toBeLessThan(1);
  expect(stretch(10, 1)).toBeGreaterThan(stretch(4.3e6, 1));
});

test("from the horizon to the middle: about a minute for Sgr A*", () => {
  expect(insideTime(4.3e6)).toBeCloseTo(66.5, 0);
  expect(insideTime(10)).toBeLessThan(1e-3);
});

test("the slider runs from just outside the horizon to 1000 radii", () => {
  expect(fallR(0)).toBeCloseTo(1.0005, 4);
  expect(fallR(1000)).toBeCloseTo(1000);
  expect(fallR(fallSlider(3))).toBeCloseTo(3, 1);
});

test("green turns red and then black", () => {
  expect(wavelengthColour(500)).toBe("rgb(80,220,120)");
  expect(wavelengthColour(5000)).toBe("rgb(20,8,8)");
});
