import { describe, expect, it } from "vitest";
import { birthOf, birthSlider, remnantOf, starLife } from "./remnant.ts";

describe("from star to remnant", () => {
  it("leaves the textbook remnants", () => {
    expect(remnantOf(0.5, true).kind).toBe("alive");
    const sun = remnantOf(1, true);
    expect(sun.kind).toBe("dwarf");
    expect(sun.mass).toBeCloseTo(0.5, 1);
    expect(remnantOf(15, true).kind).toBe("neutron");
    expect(remnantOf(30, true).kind).toBe("hole");
    expect(remnantOf(100, true)).toEqual({ kind: "pulses", mass: 45 });
    expect(remnantOf(200, true)).toEqual({ kind: "nothing", mass: 0 });
    expect(remnantOf(300, true).mass).toBe(150);
  });

  it("leaves no single-star hole in the upper gap", () => {
    for (let m = 20; m <= 300; m += 0.5) {
      const r = remnantOf(m, true);
      expect(r.mass <= 45 || r.mass >= 130).toBe(true);
    }
  });

  it("caps holes near 20 solar masses with as many metals as the Sun", () => {
    expect(remnantOf(100, false).mass).toBe(20);
    expect(remnantOf(200, false).kind).toBe("hole");
  });

  it("lives for about ten billion years like the Sun, a few million when huge", () => {
    expect(starLife(1)).toBeCloseTo(1e10, -7);
    expect(starLife(40)).toBeLessThan(7e6);
    expect(starLife(100)).toBeGreaterThan(2e6);
    expect(starLife(100)).toBeLessThan(1e7);
  });

  it("maps the slider on a log scale", () => {
    expect(birthOf(0)).toBeCloseTo(0.5, 9);
    expect(birthOf(1000)).toBeCloseTo(300, 9);
    expect(birthSlider(birthOf(437))).toBe(437);
  });
});
