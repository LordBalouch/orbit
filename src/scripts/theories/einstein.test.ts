import { expect, test } from "vitest";
import { bendArcsec, climbShift, gpsDriftKm, gpsMicroseconds, mercuryArcsec } from "./einstein.ts";

test("Mercury's orbit turns 43 arcseconds a century more than Newton says", () => {
  expect(mercuryArcsec()).toBeCloseTo(43, 0);
});

test("starlight grazing the Sun bends 1.75 arcseconds", () => {
  expect(bendArcsec()).toBeCloseTo(1.75, 2);
});

test("light climbing 22.5 m loses 2.5 parts in a million billion", () => {
  expect(climbShift() * 1e15).toBeCloseTo(2.46, 2);
});

test("a GPS clock runs 38 microseconds a day ahead, some 11 km of drift", () => {
  const gps = gpsMicroseconds();
  expect(gps.gravity).toBeCloseTo(45.7, 1);
  expect(gps.speed).toBeCloseTo(7.2, 1);
  expect(gps.net).toBeCloseTo(38.5, 1);
  expect(gpsDriftKm(1)).toBeGreaterThan(11);
  expect(gpsDriftKm(1)).toBeLessThan(12);
});
