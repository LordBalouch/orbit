import { describe, expect, it } from "vitest";
import { aimOf, CRITICAL, rayOf } from "./light.ts";

const laps = (b: number) => Math.floor((rayOf(b).bend + Math.PI) / (2 * Math.PI));

describe("a ray of light past a hole", () => {
  it("falls in inside the critical aim and gets out beyond it", () => {
    expect(rayOf(CRITICAL - 0.01).fell).toBe(true);
    expect(rayOf(CRITICAL + 0.01).fell).toBe(false);
    expect(rayOf(2).fell).toBe(true);
  });

  it("bends by about 4M/b far out", () => {
    // Weak field: 4/b plus a correction of order 1/b², a few per cent at b = 40.
    const bend = rayOf(40).bend;
    expect(bend).toBeGreaterThan(4 / 40);
    expect(bend).toBeLessThan(1.1 * (4 / 40 + (15 * Math.PI) / 4 / 1600));
  });

  it("goes round more times the closer it aims to the edge", () => {
    expect(laps(CRITICAL + 0.004)).toBe(1);
    expect(laps(CRITICAL + 1.2e-8)).toBe(3);
    // It comes in close to the photon sphere at 3 M.
    expect(rayOf(CRITICAL + 1e-6).closest).toBeCloseTo(3, 2);
  });

  it("maps the slider round the critical aim", () => {
    expect(aimOf(500)).toBeCloseTo(CRITICAL, 9);
    expect(aimOf(0)).toBeCloseTo(1, 9);
    expect(aimOf(1000)).toBeCloseTo(CRITICAL + 11, 9);
  });
});
