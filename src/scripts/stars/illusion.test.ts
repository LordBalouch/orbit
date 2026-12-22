import { describe, expect, it } from "vitest";
import { illusionHtml, shapeSegments, sideOf } from "./illusion.ts";

describe("a constellation is an illusion", () => {
  it("picks out the lines between its own stars", () => {
    expect(shapeSegments([1, 2, 2, 3, 3, 9, 7, 8], [1, 2, 3])).toEqual([1, 2, 2, 3]);
  });

  it("looks from the side at right angles to the line of sight", () => {
    for (const c of [
      [100, 20, 5],
      [0, 0, 50],
      [-3, 40, -10],
    ]) {
      const s = sideOf(c);
      expect(Math.hypot(...s)).toBeCloseTo(1);
      expect(s[0] * c[0] + s[1] * c[1] + s[2] * c[2]).toBeCloseTo(0);
    }
  });

  it("says how much farther the farthest star is", () => {
    const html = illusionHtml("Ori", [
      { pick: "star:1", name: "Bellatrix", ly: 250, distance: "250 lysår" },
      { pick: "star:2", name: "Alnilam", ly: 2000, distance: "2 000 lysår" },
    ]);
    expect(html).toMatch(/\b8\b/);
    expect(illusionHtml(null, [])).not.toContain("<ul");
  });
});
