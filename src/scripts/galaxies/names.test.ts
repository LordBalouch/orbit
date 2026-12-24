import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { NAME_COUNT, namesHtml, namesOut } from "./names.ts";

describe("the names of the Milky Way", () => {
  it("has names from many peoples", () => {
    expect(NAME_COUNT).toBeGreaterThan(12);
  });

  it("starts with the milk and has the Sami birds' path", () => {
    expect(namesOut(0)).toContain("Galaxías kýklos");
    expect(namesOut(3)).toContain("Lodderáidaras");
  });

  it("sits under History", () => {
    expect(namesHtml(0)).toContain('data-act="names-theme"');
    expect(galaxyGroupOf("Navnene på Melkeveien")).toBe("history");
  });
});
