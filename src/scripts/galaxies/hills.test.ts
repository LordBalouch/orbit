import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { TIDAL_AU, hillsHtml, hillsOut, runHills } from "./hills.ts";

describe("throw a star out", () => {
  it("pulls a pair apart about 13 AU from Sgr A*", () => {
    expect(TIDAL_AU).toBeGreaterThan(12);
    expect(TIDAL_AU).toBeLessThan(14);
  });

  it("flings one star out at thousands of km/s when the pair comes inside the tidal radius", () => {
    for (const phase of [0, 1, 2]) {
      const run = runHills(0.6, phase);
      expect(run.outcome).toBe("split");
      expect(run.thrown ?? 0).toBeGreaterThan(1000);
      expect(run.thrown ?? 0).toBeLessThan(5000);
      expect(run.closest).toBeLessThan(TIDAL_AU);
    }
  });

  it("leaves the pair whole when it passes far outside", () => {
    expect(runHills(2.5, 1).outcome).toBe("pair");
  });

  it("says what happened and sits under Try it yourself", () => {
    const run = runHills(0.6, 1);
    expect(hillsOut(run, 0.6)).toContain("Revet fra hverandre");
    expect(hillsHtml(0.6, null)).toContain("hills-sim");
    expect(galaxyGroupOf("Kast en stjerne ut")).toBe("try");
  });
});
