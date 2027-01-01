import { describe, expect, it } from "vitest";
import { ANGLES, coinAway, starLy } from "./angles.ts";

describe("how small an angle is", () => {
  it("runs from the Moon's width down to Gaia, smaller each time", () => {
    for (let k = 1; k < ANGLES.length; k++)
      expect(ANGLES[k].arcsec).toBeLessThan(ANGLES[k - 1].arcsec);
  });

  it("puts a coin on the Moon at about ten microarcseconds", () => {
    expect(coinAway(1e-5) / 384400).toBeGreaterThan(0.9);
    expect(coinAway(1e-5) / 384400).toBeLessThan(1.2);
    expect(coinAway(1)).toBeCloseTo(4.125, 2);
  });

  it("turns a parallax into a distance", () => {
    expect(starLy(0.768)).toBeCloseTo(4.25, 1);
    expect(starLy(1e-5)).toBeCloseTo(326156, -2);
  });
});
