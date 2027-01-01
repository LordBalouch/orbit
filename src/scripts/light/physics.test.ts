import { describe, expect, it } from "vitest";
import {
  EARTH_KG,
  glowColour,
  JUPITER_KG,
  lineShift,
  peakMetres,
  photonsPerSecond,
  planck,
  powerVsSun,
  SUN_KG,
  wobbleSpeed,
} from "./physics.ts";

describe("light physics", () => {
  it("puts the Sun's peak in the green and ours in the infrared", () => {
    expect(peakMetres(5772) * 1e9).toBeCloseTo(502, 0);
    expect(peakMetres(310) * 1e6).toBeCloseTo(9.35, 1);
    expect(peakMetres(2.725) * 1e3).toBeCloseTo(1.06, 2);
  });

  it("makes the curve peak where Wien says", () => {
    const t = 5772;
    const peak = peakMetres(t);
    expect(planck(peak, t)).toBeGreaterThan(planck(peak * 0.9, t));
    expect(planck(peak, t)).toBeGreaterThan(planck(peak * 1.1, t));
  });

  it("gives cool bodies red, the Sun near white and hot stars blue", () => {
    const [r1, g1, b1] = glowColour(2000);
    expect(r1).toBe(255);
    expect(g1).toBeLessThan(200);
    expect(b1).toBeLessThan(80);
    const [r2, g2, b2] = glowColour(6500);
    expect(Math.min(r2, g2, b2)).toBeGreaterThan(230);
    const [r3, , b3] = glowColour(20_000);
    expect(b3).toBe(255);
    expect(r3).toBeLessThan(220);
  });

  it("scales the glow as T⁴", () => {
    expect(powerVsSun(5772 * 2)).toBeCloseTo(16, 6);
  });

  it("gives the known wobbles", () => {
    expect(wobbleSpeed(JUPITER_KG, SUN_KG, 4332.6)).toBeCloseTo(12.5, 0);
    expect(wobbleSpeed(EARTH_KG, SUN_KG, 365.25)).toBeCloseTo(0.089, 2);
    // 51 Pegasi b: about 0.47 Jupiter masses around a star of 1.11 suns, in 4.23 days.
    expect(wobbleSpeed(0.47 * JUPITER_KG, 1.11 * SUN_KG, 4.2308)).toBeGreaterThan(54);
    expect(wobbleSpeed(0.47 * JUPITER_KG, 1.11 * SUN_KG, 4.2308)).toBeLessThan(60);
  });

  it("moves a line only a tiny bit", () => {
    expect(lineShift(656.28, 56)).toBeCloseTo(1.23e-4, 6);
  });

  it("counts photons from stars", () => {
    expect(photonsPerSecond(0)).toBeCloseTo(3.39e5, -3);
    expect(photonsPerSecond(6.5)).toBeGreaterThan(700);
    expect(photonsPerSecond(6.5)).toBeLessThan(1000);
  });
});
