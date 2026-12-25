import { describe, expect, it } from "vitest";
import { SMALLEST, arcsecOf, distanceThen } from "./angular.ts";

describe("far galaxies look bigger", () => {
  it("looks smallest near redshift 1.6", () => {
    expect(SMALLEST.z).toBeGreaterThan(1.5);
    expect(SMALLEST.z).toBeLessThan(1.7);
    expect(arcsecOf(0.5)).toBeGreaterThan(SMALLEST.arcsec);
    expect(arcsecOf(10)).toBeGreaterThan(SMALLEST.arcsec);
  });
  it("puts the background radiation 41.5 million light years away when it was sent", () => {
    expect(distanceThen(1089.9) * 3.2616).toBeCloseTo(41.5, 1);
  });
});
