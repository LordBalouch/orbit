import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import {
  INNER_KPC,
  PATTERN,
  SUN_KPC,
  omega,
  passes,
  spiralHtml,
  spiralOut,
  starAt,
  windings,
} from "./spiral.ts";

describe("spiral arms are traffic jams", () => {
  it("turns the inner stars faster than the arms, and the Sun almost as fast", () => {
    const pattern = PATTERN * 1.0227e-3;
    expect(omega(INNER_KPC)).toBeGreaterThan(2 * pattern);
    expect(omega(SUN_KPC) / pattern).toBeGreaterThan(1);
    expect(omega(SUN_KPC) / pattern).toBeLessThan(1.15);
  });

  it("winds arms made of stars up within a few hundred million years", () => {
    expect(windings(0)).toBe(0);
    expect(windings(300)).toBeGreaterThan(5);
  });

  it("sends a star near the middle through an arm about every hundred million years", () => {
    expect(passes(INNER_KPC, 1000)).toBeGreaterThanOrEqual(9);
    expect(passes(INNER_KPC, 1000)).toBeLessThanOrEqual(10);
    expect(passes(SUN_KPC, 1000)).toBe(0);
  });

  it("bunches the stars up in the arms of the wave", () => {
    const bins = Array.from({ length: 36 }, () => 0);
    const n = 3600;
    for (let i = 0; i < n; i++) {
      const [angle] = starAt({ r: 6, start: (i / n) * 2 * Math.PI }, 500, "wave");
      const k = Math.floor((((angle % Math.PI) + Math.PI) % Math.PI) / (Math.PI / 36));
      bins[Math.min(k, 35)]++;
    }
    // Spread evenly, each bin would hold 100 stars; in the queue some hold several times more.
    expect(Math.max(...bins)).toBeGreaterThan(300);
    expect(Math.min(...bins)).toBeLessThan(80);
  });

  it("sits under Try it yourself", () => {
    expect(spiralHtml(0, "wave", false)).toContain("spiral-sim");
    expect(spiralOut(300, "stars")).toContain("ganger rundt");
    expect(galaxyGroupOf("Spiralarmer er trafikkø")).toBe("try");
    expect(galaxyGroupOf("Spiral arms are traffic jams")).toBe("try");
  });
});
