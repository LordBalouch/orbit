import { describe, expect, it } from "vitest";
import { UNIVERSE_STEPS, universeStoryHtml, universeStoryOut } from "./universe-story.ts";

describe("how we worked out the universe", () => {
  it("runs from Slipher to DESI", () => {
    expect(universeStoryOut(0)).toContain("1912");
    expect(universeStoryOut(UNIVERSE_STEPS - 1)).toContain("2024");
  });
  it("has a dot for each step", () => {
    expect(universeStoryHtml(0).match(/data-act="universe-story" /g)?.length).toBe(UNIVERSE_STEPS);
  });
});
