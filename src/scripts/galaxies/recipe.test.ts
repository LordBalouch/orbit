import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { DEEPEST, recipeHtml, recipeOut, shareLeft, shareOfAll } from "./recipe.ts";

describe("what the Milky Way is made of", () => {
  it("is mostly dark matter", () => {
    expect(shareOfAll(0)).toBeGreaterThan(0.9);
  });

  it("makes the black hole a few millionths of the whole", () => {
    expect(shareOfAll(5)).toBeGreaterThan(3e-6);
    expect(shareOfAll(5)).toBeLessThan(6e-6);
  });

  it("lets the next part down fill the bar when zoomed", () => {
    expect(shareLeft(1, 1)).toBeGreaterThan(0.8);
    expect(shareLeft(5, DEEPEST)).toBeCloseTo(1, 9);
    expect(recipeOut(DEEPEST)).toContain("mk-gone");
  });

  it("sits under Facts", () => {
    expect(recipeHtml(0)).toContain('data-act="recipe-zoom"');
    expect(galaxyGroupOf("Hva Melkeveien består av")).toBe("facts");
  });
});
