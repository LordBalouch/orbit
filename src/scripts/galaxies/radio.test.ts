import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { V_MAX, gasAt, peaks, radialSpeed, radioHtml, radioOut, spectrum } from "./radio.ts";

describe("build a radio antenna", () => {
  it("sees no speed towards the centre and away from it, and the gas inside moving away at l = 30°", () => {
    expect(radialSpeed(0, 5)).toBeCloseTo(0, 6);
    expect(Math.abs(radialSpeed(180, 5))).toBeLessThan(1e-9);
    expect(radialSpeed(30, 4)).toBeGreaterThan(0);
    expect(radialSpeed(150, 4)).toBeLessThan(0);
  });

  it("finds the most gas in the arms", () => {
    expect(gasAt(0, 20)).toBe(0);
    expect(gasAt(0, 1)).toBe(0);
    // The Perseus arm lies about 2 kpc beyond the Sun, towards the outside.
    let best = 0;
    for (let y = 9; y < 12; y += 0.05) best = Math.max(best, gasAt(0, y));
    expect(best).toBeGreaterThan(0.6);
  });

  it("gives a spectrum with one to four peaks inside the speed range", () => {
    for (const l of [30, 90, 150, 240, 330]) {
      const p = peaks(spectrum(l));
      expect(p.length).toBeGreaterThanOrEqual(1);
      expect(p.length).toBeLessThanOrEqual(4);
      for (const v of p) expect(Math.abs(v)).toBeLessThan(V_MAX);
    }
  });

  it("sits under Try it yourself", () => {
    expect(radioHtml(30, 1, false, false)).toContain("radio-sim");
    expect(radioOut(30, 180)).toContain("50 %");
    expect(galaxyGroupOf("Bygg en radioantenne")).toBe("try");
    expect(galaxyGroupOf("Build a radio antenna")).toBe("try");
  });
});
