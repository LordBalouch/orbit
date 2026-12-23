import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { FOUND_FIRST, FOUND_LAST, foundHtml, foundOut, foundYear } from "./found.ts";

const nearby: { catalogue: string }[] = JSON.parse(
  readFileSync("public/data/galaxies/nearby.json", "utf8"),
);

describe("The galaxies in the order we found them", () => {
  it("knows the old ones", () => {
    expect(foundYear("Milky Way")).toBe(-Infinity);
    expect(foundYear("MESSIER031")).toBe(964);
    expect(foundYear("MESSIER033")).toBe(1781);
    expect(foundYear("NGC6822")).toBe(1888);
    expect(foundYear("UGCA438")).toBe(1974);
    expect(foundYear("UGC04879")).toBe(1973);
    expect(foundYear("[KKH2011]S11")).toBe(2011);
    expect(foundYear("And XVI")).toBe(2008);
    expect(foundYear("And II")).toBe(1972);
  });

  it("gives every galaxy a year inside the slider, or always", () => {
    const years = nearby
      .filter((g) => g.catalogue !== "Milky Way")
      .map((g) => foundYear(g.catalogue));
    expect(Math.min(...years)).toBeGreaterThanOrEqual(FOUND_FIRST);
    expect(Math.max(...years)).toBeLessThanOrEqual(FOUND_LAST);
  });

  it("finds most galaxies in the last fifty years", () => {
    const before = nearby.filter((g) => foundYear(g.catalogue) < 1975).length;
    expect(before).toBeLessThan(nearby.length / 2);
  });

  it("writes the box and lands under history", () => {
    expect(foundOut(1781, 7, 869)).toContain("Messier");
    expect(foundHtml(2025, 869, 869)).toContain("data-found");
    expect(galaxyGroupOf("Galaksene i den rekkefølgen vi fant dem")).toBe("history");
  });
});
