import { describe, expect, it } from "vitest";
import { brightness, ending, lifeOut, lifetime, massOf, sliderOf, surface } from "./life.ts";

describe("the life of a star", () => {
  it("gives the Sun its own numbers", () => {
    expect(brightness(1)).toBeCloseTo(1);
    expect(surface(1)).toBeCloseTo(5772, 0);
    expect(lifetime(1)).toBeCloseTo(1e10, -6);
    expect(ending(1)).toBe(1);
  });

  it("makes the heavy ones hot, bright and short-lived", () => {
    expect(surface(10)).toBeGreaterThan(20000);
    expect(surface(0.12)).toBeLessThan(3200);
    expect(lifetime(10)).toBeLessThan(3e7);
    expect(lifetime(0.12)).toBeGreaterThan(1e12);
    for (let m = 0.15; m < 40; m *= 1.3) {
      expect(lifetime(m * 1.3)).toBeLessThan(lifetime(m));
      expect(brightness(m * 1.3)).toBeGreaterThan(brightness(m));
    }
    expect([0.2, 3, 12, 30].map(ending)).toEqual([0, 1, 2, 3]);
  });

  it("runs the slider from 0.1 to 40 solar masses and back", () => {
    expect(massOf(0)).toBeCloseTo(0.1);
    expect(massOf(1000)).toBeCloseTo(40);
    expect(massOf(sliderOf(2.1))).toBeCloseTo(2.1, 1);
    expect(lifeOut(21)).toMatch(/svart hull|black hole/);
  });
});
