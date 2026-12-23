import { expect, test } from "vitest";
import {
  LAP,
  OLDEST,
  nearestEvent,
  galacticOut,
  lapsSince,
  myrOf,
  sliderOfMyr,
} from "./galactic-year.ts";

test("one lap is about 220 million years", () => {
  expect(LAP).toBeGreaterThan(200);
  expect(LAP).toBeLessThan(240);
  expect(lapsSince(OLDEST)).toBeGreaterThan(19);
  expect(lapsSince(OLDEST)).toBeLessThan(22);
});

test("the nearest event", () => {
  expect(nearestEvent(0)[1]).toBe("I dag");
  expect(nearestEvent(66)[1]).toContain("Dinosaurene dør ut");
  expect(nearestEvent(140)[1]).toContain("fuglen");
  expect(nearestEvent(OLDEST)[1]).toBe("Jorda blir til");
});

test("the slider and the words", () => {
  expect(myrOf(1000)).toBe(OLDEST);
  expect(sliderOfMyr(myrOf(300))).toBe(300);
  expect(galacticOut(230)).toContain("De første dinosaurene");
});
