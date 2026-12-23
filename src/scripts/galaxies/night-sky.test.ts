import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { NOW_MLY, andromedaDegrees, distanceOf, nightHtml, nightOut } from "./night-sky.ts";

describe("the night sky as Andromeda comes", () => {
  it("is about 3.2° wide today, six full Moons", () => {
    expect(andromedaDegrees(NOW_MLY)).toBeGreaterThan(3.1);
    expect(andromedaDegrees(NOW_MLY)).toBeLessThan(3.3);
    expect(nightOut(NOW_MLY)).toContain("6,2 fullmåner");
  });

  it("runs the slider from today's distance to 50,000 light-years", () => {
    expect(distanceOf(0)).toBe(NOW_MLY);
    expect(distanceOf(100)).toBeCloseTo(0.05, 6);
    expect(andromedaDegrees(distanceOf(100))).toBeGreaterThan(100);
  });

  it("sits under See", () => {
    expect(nightHtml(0)).toContain("data-night");
    expect(galaxyGroupOf("Nattehimmelen når Andromeda kommer")).toBe("see");
  });
});
