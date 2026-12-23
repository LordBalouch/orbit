import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { kindOf, listed, listedIn, messierHtml, messierOut } from "./messier.ts";

/** How many of the 110 are of one kind. */
function count(kind: string): number {
  return Array.from({ length: 110 }, (_, i) => kindOf(i + 1)).filter((k) => k === kind).length;
}

describe("Messier's list", () => {
  it("has 40 galaxies, 29 globular clusters and one supernova remnant among 110", () => {
    expect(count("galaxy")).toBe(40);
    expect(count("globular")).toBe(29);
    expect(count("remnant")).toBe(1);
    expect(kindOf(31)).toBe("galaxy");
    expect(kindOf(45)).toBe("open");
  });

  it("grew from 45 in 1774 to 103 in 1781 and 110 in 1966", () => {
    expect(listed(1773)[0]).toBe(0);
    expect(listed(1774)[0]).toBe(45);
    expect(listed(1781)[0]).toBe(103);
    expect(listed(1966)).toEqual([110, 40]);
    expect(listedIn(110)).toBe(1966);
  });

  it("colours them only with today's eyes, and sits under History", () => {
    expect(messierOut(1781, false)).not.toContain("background:#");
    expect(messierOut(1781, true)).toContain("background:#f472b6");
    expect(messierHtml(1781, false)).toContain("data-messier");
    expect(galaxyGroupOf("Messiers liste")).toBe("history");
  });
});
