import { describe, expect, it } from "vitest";
import { cellOf, elementsHtml, elementsOut, madeBy, sourcesOf, symbolOf } from "./elements.ts";
import { galaxyGroupOf } from "./groups.ts";

describe("the iron in your blood", () => {
  it("knows the symbols and places of all 92", () => {
    expect(symbolOf(1)).toBe("H");
    expect(symbolOf(26)).toBe("Fe");
    expect(symbolOf(79)).toBe("Au");
    expect(symbolOf(92)).toBe("U");
    expect(cellOf(26)).toEqual([4, 8]);
    expect(cellOf(79)).toEqual([6, 11]);
    expect(cellOf(57)).toEqual([9, 3]);
    expect(cellOf(92)).toEqual([10, 6]);
    const seen = new Set<string>();
    for (let z = 1; z <= 92; z++) seen.add(cellOf(z).join(","));
    expect(seen.size).toBe(92);
  });

  it("makes hydrogen in the Big Bang, gold in neutron star mergers and iron in two kinds of blast", () => {
    expect(sourcesOf(1)).toEqual(["B"]);
    expect(sourcesOf(79)).toEqual(["N"]);
    expect(sourcesOf(26).sort()).toEqual(["M", "W"]);
  });

  it("fills the table as the sources wake up", () => {
    expect(madeBy(26, 0)).toBe(false);
    expect(madeBy(1, 0)).toBe(true);
    expect(madeBy(26, 0.2)).toBe(true);
    expect(madeBy(79, 0.2)).toBe(false);
    expect(elementsOut(0, 26, false)).toContain("3 av 92");
  });

  it("sits under History", () => {
    expect(elementsHtml(13.8, 26, false)).toContain("data-elements");
    expect(galaxyGroupOf("Jernet i blodet ditt")).toBe("history");
  });
});
