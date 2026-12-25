import { describe, expect, it } from "vitest";
import { beamedLight, flareROf, lapMinutes } from "./flares.ts";

const swing = (r: number, t: number) => {
  const l = beamedLight(r, t);
  return Math.max(...l) / Math.min(...l);
};

describe("Sgr A* flares", () => {
  it("goes round in about 45 minutes just outside the innermost stable orbit", () => {
    expect(lapMinutes(6)).toBeGreaterThan(30);
    expect(lapMinutes(6)).toBeLessThan(36);
    expect(lapMinutes(7.3)).toBeGreaterThan(40);
    expect(lapMinutes(7.3)).toBeLessThan(50);
  });

  it("is brighter coming towards us, more so from the side", () => {
    expect(swing(7, 80)).toBeGreaterThan(swing(7, 30));
    expect(swing(7, 0)).toBeCloseTo(1, 9);
    expect(swing(20, 80)).toBeLessThan(swing(7, 80));
  });

  it("maps the slider", () => {
    expect(flareROf(0)).toBe(6);
    expect(flareROf(1000)).toBe(20);
  });
});
