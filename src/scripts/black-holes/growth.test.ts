import { describe, expect, it } from "vitest";
import { doublingMyr, firstHoles, grownTo, seedOf, seedSlider } from "./growth.ts";

describe("growing the first holes", () => {
  it("doubles about every 35 million years at the limit", () => {
    expect(doublingMyr(1, 0.1)).toBeCloseTo(34.7, 0);
    // Shining more means growing more slowly.
    expect(doublingMyr(1, 0.3)).toBeGreaterThan(doublingMyr(1, 0.1));
  });

  it("puts the quasars at the right ages", () => {
    const ages = Object.fromEntries(firstHoles().map(([n, age]) => [n, age]));
    expect(ages["J0313–1806"]).toBeGreaterThan(640);
    expect(ages["J0313–1806"]).toBeLessThan(700);
    expect(ages["GN-z11"]).toBeGreaterThan(400);
    expect(ages["GN-z11"]).toBeLessThan(460);
  });

  it("gets a star seed to J0313–1806 only if it shines little, a heavy seed easily", () => {
    const [, age, mass] = firstHoles()[3];
    expect(grownTo(100, 1, 0.1, age)).toBeLessThan(mass);
    expect(grownTo(100, 1, 0.06, age)).toBeGreaterThan(mass);
    expect(grownTo(1e5, 1, 0.1, age)).toBeGreaterThan(mass);
    expect(grownTo(1e5, 0.5, 0.1, age)).toBeLessThan(mass);
    expect(grownTo(100, 1, 0.1, 50)).toBe(100);
  });

  it("maps the seed slider on a log scale", () => {
    expect(seedOf(0)).toBeCloseTo(10, 9);
    expect(seedOf(1000)).toBeCloseTo(1e6, 3);
    expect(seedSlider(seedOf(300))).toBe(300);
  });
});
