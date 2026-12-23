import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import {
  TARGETS,
  Z_MAX,
  colourOf,
  fits,
  hubbleMly,
  shifted,
  spectroHtml,
  spectroOut,
  redshiftSpeed,
} from "./spectroscope.ts";

describe("the spectroscope", () => {
  it("moves hydrogen alpha of 3C 273 from 656 to about 760 nm", () => {
    expect(shifted(656.3, 0.158)).toBeCloseTo(760, 0);
  });

  it("gives speeds and Hubble distances near the measured ones", () => {
    expect(Math.round(redshiftSpeed(TARGETS[0].z))).toBe(1283);
    for (const t of TARGETS) {
      expect(t.z).toBeLessThanOrEqual(Z_MAX);
      const ratio = hubbleMly(t.z) / t.known;
      expect(ratio).toBeGreaterThan(0.85);
      expect(ratio).toBeLessThan(1.2);
    }
  });

  it("counts a fit only near the right redshift", () => {
    expect(fits(0.0045, 0.00428)).toBe(true);
    expect(fits(0.008, 0.00428)).toBe(false);
    expect(fits(0.155, 0.158)).toBe(true);
    expect(fits(0.14, 0.158)).toBe(false);
  });

  it("colours the rainbow from violet to red", () => {
    expect(colourOf(450)).toMatch(/^rgb\(0,\d+,255\)$/);
    expect(colourOf(650)).toMatch(/^rgb\(255,0,0\)$/);
  });

  it("says when the lines fit and sits under Try it yourself", () => {
    expect(spectroOut(3, 0.158)).toContain("Linjene passer");
    expect(spectroOut(3, 0)).not.toContain("Linjene passer");
    expect(spectroHtml(0, 0)).toContain("data-spectro");
    expect(galaxyGroupOf("Spektroskopet")).toBe("try");
    expect(galaxyGroupOf("The spectroscope")).toBe("try");
  });
});
