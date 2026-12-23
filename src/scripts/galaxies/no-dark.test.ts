import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { DF2_SIGMA, NORMAL_SIGMA, DF2_STARS, massFrom, noDarkHtml, noDarkOut } from "./no-dark.ts";

describe("galaxies without dark matter", () => {
  it("gets about the stars' own mass from the measured speeds", () => {
    const ratio = massFrom(DF2_SIGMA) / DF2_STARS;
    expect(ratio).toBeGreaterThan(0.5);
    expect(ratio).toBeLessThan(1.2);
  });

  it("needs many times the stars at the normal speed", () => {
    expect(massFrom(NORMAL_SIGMA) / DF2_STARS).toBeGreaterThan(8);
    expect(massFrom(2 * DF2_SIGMA)).toBeCloseTo(4 * massFrom(DF2_SIGMA), 3);
  });

  it("says so, and sits under Try it yourself", () => {
    expect(noDarkOut(DF2_SIGMA)).toContain("ikke plass til mørk materie");
    expect(noDarkOut(NORMAL_SIGMA)).toContain("mørk materie, som i en vanlig galakse");
    expect(noDarkHtml(DF2_SIGMA)).toContain("data-no-dark");
    expect(galaxyGroupOf("Galakser uten mørk materie")).toBe("try");
  });
});
