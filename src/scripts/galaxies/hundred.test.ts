import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { countsBy, hundredHtml, hundredOut, squares } from "./hundred.ts";

describe("the Milky Way as 100 stars", () => {
  it("rounds shares to squares that add up", () => {
    expect(squares([1, 1, 1], 10).reduce((a, b) => a + b, 0)).toBe(10);
    expect(countsBy(false).reduce((a, b) => a + b, 0)).toBe(100);
    expect(countsBy(true).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("is mostly red dwarfs by number and mostly B stars by light", () => {
    expect(countsBy(false)[6]).toBe(76);
    expect(countsBy(true)[1]).toBeGreaterThan(70);
  });

  it("sits under Facts", () => {
    expect(hundredOut(false, 4)).toContain("som sola");
    expect(hundredHtml(false, 6)).toContain('data-act="hundred-by"');
    expect(galaxyGroupOf("Melkeveien som 100 stjerner")).toBe("facts");
  });
});
