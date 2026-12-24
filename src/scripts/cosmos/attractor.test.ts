import { describe, expect, it } from "vitest";
import { dustAt, onPlate, skyOf, spotsOf } from "./attractor.ts";

describe("the Great Attractor", () => {
  it("turns positions into galactic longitude and latitude", () => {
    const [l, b] = skyOf(Math.cos(-0.6), Math.sin(-0.6), 0);
    expect(l).toBeCloseTo(360 - 34.38, 1);
    expect(b).toBeCloseTo(0);
    expect(skyOf(0, 0, 5)[1]).toBeCloseTo(90);
  });

  it("hides galaxies near the band in visible light", () => {
    expect(dustAt(325, -7)).toBeGreaterThan(1);
    expect(dustAt(270, 40)).toBeLessThan(0.4);
    expect(onPlate({ l: 325, b: -7, k: 10.5 })).toBe(false);
    expect(onPlate({ l: 270, b: 40, k: 10 })).toBe(true);
  });

  it("keeps the galaxies in this part of the sky and range of speeds", () => {
    const spots = spotsOf({
      x: [Math.cos(-0.6), 1, Math.cos(-0.6)],
      y: [Math.sin(-0.6), 0, Math.sin(-0.6)],
      z: [0, 0, 0],
      cz: [4000, 4000, 9000],
      magnitudeK: [10, 10, 10],
    });
    expect(spots.length).toBe(1);
  });
});
