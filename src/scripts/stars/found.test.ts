import { describe, expect, it } from "vitest";
import { foundHtml, transit, wobble } from "./found.ts";

describe("how we found the planets", () => {
  it("gives the Earth and Jupiter their known numbers", () => {
    const earth = transit(1, 1, 365.25, 1);
    expect(earth.depth * 100).toBeCloseTo(0.0084, 4);
    expect(earth.hours).toBeCloseTo(13, 0);
    expect(transit(11.21, 1, 4332.6, 5.2).depth * 100).toBeCloseTo(1, 0);
    expect(wobble(317.83, 4332.6, 1)).toBeCloseTo(12.5, 1);
    expect(wobble(1, 365.25, 1)).toBeCloseTo(0.09, 2);
  });

  it("draws what can be worked out, and nothing when nothing can", () => {
    const base = {
      name: "X b",
      how: 0,
      methodName: "Transit",
      year: 2010,
      radius: null,
      mass: null,
      period: 10,
      a: null,
      starRadius: 1,
      starMass: 1,
    };
    expect(foundHtml(base)).toBe("");
    expect(foundHtml({ ...base, radius: 11 })).toContain("<svg");
    expect(foundHtml({ ...base, how: 2, period: null })).toMatch(/Mikrolinsing|Microlensing/);
  });
});
