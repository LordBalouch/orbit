import { describe, expect, it } from "vitest";
import { holeStoryOut, MILESTONES } from "./story.ts";

describe("the story of black holes", () => {
  it("runs in order from Michell to Sagittarius A*", () => {
    const years = MILESTONES.map((s) => s.year);
    expect(years[0]).toBe(1783);
    expect(years[years.length - 1]).toBe(2022);
    expect(years.every((y, i) => i === 0 || y > years[i - 1])).toBe(true);
  });

  it("marks the step shown", () => {
    const html = holeStoryOut(3);
    expect(html).toContain("1916");
    expect(html.match(/hs-dot on/g)).toHaveLength(1);
  });
});
