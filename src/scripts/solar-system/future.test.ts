/* The Sun's future, from the rounded stellar models. */

import { futureOut, radiusAU, sliderYears, sunAt, waterZone } from "./future.ts";

test("the slider gives the quiet years most of its length", () => {
  expect(sliderYears(0)).toBe(0);
  expect(sliderYears(70)).toBe(7);
  expect(sliderYears(100)).toBeCloseTo(7.72, 6);
});

test("today, the biggest red giant, and the white dwarf", () => {
  expect(sunAt(0).r).toBeCloseTo(1, 6);
  expect(sunAt(7.59).r).toBeCloseTo(256, 0);
  expect(radiusAU(sunAt(7.59).r)).toBeCloseTo(1.19, 2);
  expect(sunAt(7.72).r).toBeLessThan(0.02);
  // Brightness only grows on the main sequence.
  expect(sunAt(1).l).toBeGreaterThan(sunAt(0.5).l);
});

test("the zone for liquid water moves out as the Sun brightens", () => {
  expect(waterZone(1)).toEqual([0.95, 1.67]);
  expect(waterZone(sunAt(3.5).l)[0]).toBeGreaterThan(1.1);
  expect(futureOut(0)).toContain("I dag");
});
