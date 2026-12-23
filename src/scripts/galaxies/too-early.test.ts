import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { EYE_LIMIT, ageAt, earlyHtml, earlyOut, uvArrives } from "./too-early.ts";

describe("too big too early", () => {
  it("puts z = 14.3 under 300 million years after the Big Bang, and today near 13.5 billion", () => {
    expect(ageAt(14.32)).toBeGreaterThan(270);
    expect(ageAt(14.32)).toBeLessThan(300);
    expect(ageAt(0) / 1000).toBeGreaterThan(13.2);
    expect(ageAt(0) / 1000).toBeLessThan(13.7);
    expect(ageAt(6)).toBeGreaterThan(ageAt(10));
  });

  it("stretches ultraviolet light far into the infrared", () => {
    expect(uvArrives(14)).toBeCloseTo(1.8, 6);
    expect(uvArrives(6)).toBeGreaterThan(EYE_LIMIT);
  });

  it("lights only the galaxies at least that far away", () => {
    const out = earlyOut(14);
    expect(out.match(/early-on/g)).toHaveLength(2);
    expect(earlyHtml(10)).toContain("data-early");
    expect(galaxyGroupOf("For store for tidlig")).toBe("facts");
  });
});
