import { describe, expect, it } from "vitest";
import { INSTRUMENTS, fainterThanEye, lightGathered } from "./reach.ts";

describe("how far you can see", () => {
  it("reaches further and fainter with each instrument", () => {
    for (let k = 1; k < INSTRUMENTS.length; k++) {
      expect(INSTRUMENTS[k].ly).toBeGreaterThan(INSTRUMENTS[k - 1].ly);
      expect(INSTRUMENTS[k].faintest).toBeGreaterThan(INSTRUMENTS[k - 1].faintest);
      expect(INSTRUMENTS[k].mm).toBeGreaterThan(INSTRUMENTS[k - 1].mm);
    }
  });

  it("gathers light by the area of the opening", () => {
    expect(lightGathered(7)).toBe(1);
    expect(lightGathered(50)).toBeCloseTo(51, 0);
    expect(fainterThanEye(11.5)).toBeCloseTo(100, 6);
  });

  it("puts the furthest galaxies tens of billions of light years away now", () => {
    const jwst = INSTRUMENTS[INSTRUMENTS.length - 1];
    expect(jwst.ly / 1e9).toBeGreaterThan(33);
    expect(jwst.ly / 1e9).toBeLessThan(35);
  });
});
