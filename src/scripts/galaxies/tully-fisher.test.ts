import { describe, expect, it } from "vitest";
import { SPEEDS, baryons, profile, speedOf, tullyHtml, tullyOut } from "./tully-fisher.ts";

describe("Tully–Fisher", () => {
  it("weighs with the fourth power of the speed", () => {
    expect(baryons(200) / baryons(100)).toBeCloseTo(16, 5);
    expect(baryons(100)).toBeCloseTo(4.7e9, -6);
  });

  it("puts the Milky Way around a hundred billion suns", () => {
    const mw = baryons(SPEEDS[0].v);
    expect(mw).toBeGreaterThan(5e10);
    expect(mw).toBeLessThan(2e11);
  });

  it("draws two horns at the speed", () => {
    expect(profile(200, 195)).toBeGreaterThan(profile(200, 0));
    expect(profile(200, 300)).toBeLessThan(0.01);
    expect(profile(200, 0)).toBeGreaterThan(0.9);
  });

  it("spans dwarfs to giants", () => {
    expect(speedOf(0)).toBe(30);
    expect(speedOf(1000)).toBe(350);
  });

  it("writes the box", () => {
    expect(tullyHtml(229)).toContain("data-tully");
    expect(tullyOut(229)).toMatch(/1\s?×/);
    expect(tullyOut(47)).toMatch(/1\/564/);
  });
});
