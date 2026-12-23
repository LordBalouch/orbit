import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { METHODS, SEEN, axisAt, massHtml, massOut } from "./mw-mass.ts";

describe("the Milky Way's weight", () => {
  it("has every best value inside its range, on the axis", () => {
    for (const m of METHODS) {
      expect(m.mass).toBeGreaterThanOrEqual(m.low);
      expect(m.mass).toBeLessThanOrEqual(m.high);
      expect(axisAt(m.low)).toBeGreaterThan(0);
      expect(axisAt(m.high)).toBeLessThan(1);
    }
  });

  it("spreads over about a factor of seven between the methods", () => {
    const masses = METHODS.map((m) => m.mass);
    expect(Math.max(...masses) / Math.min(...masses)).toBeGreaterThan(5);
    expect(Math.min(...masses)).toBeGreaterThan(SEEN);
  });

  it("gives the dark share and sits under Facts", () => {
    expect(massOut(1)).toContain("96 %");
    expect(massHtml(0)).toContain('data-act="mw-mass"');
    expect(galaxyGroupOf("Melkeveiens vekt")).toBe("facts");
  });
});
