import { expect, test } from "vitest";
import {
  fromVisible,
  lapMyr,
  measured,
  neededMass,
  radiusOf,
  rotationOut,
  sliderOfRadius,
  visibleMass,
} from "./rotation.ts";

test("the curve is flat, what we see is not", () => {
  expect(measured(8.122)).toBeCloseTo(229, 0);
  expect(measured(25)).toBeCloseTo(200, 0);
  expect(fromVisible(8.122)).toBeGreaterThan(150);
  expect(fromVisible(8.122)).toBeLessThan(175);
  expect(fromVisible(25)).toBeLessThan(110);
});

test("the gap is the dark matter", () => {
  expect(neededMass(25) / visibleMass(25)).toBeGreaterThan(3.5);
  expect(neededMass(8.122) / visibleMass(8.122)).toBeGreaterThan(1.5);
});

test("the Sun takes about 220 million years round", () => {
  expect(lapMyr(8.122)).toBeGreaterThan(200);
  expect(lapMyr(8.122)).toBeLessThan(240);
});

test("the slider and the words", () => {
  expect(radiusOf(sliderOfRadius(12))).toBeCloseTo(12, 1);
  expect(rotationOut(8.122)).toContain("229 km/s");
});
