import { describe, expect, it } from "vitest";
import { CLASSES, bortleHtml, bortleOut, starsUp } from "./bortle.ts";
import { galaxyGroupOf } from "./groups.ts";

describe("light pollution", () => {
  it("has nine classes that get brighter and lose the Milky Way", () => {
    expect(CLASSES).toHaveLength(9);
    for (let k = 1; k < 9; k += 1) {
      expect(CLASSES[k].limit).toBeLessThan(CLASSES[k - 1].limit);
      expect(CLASSES[k].band).toBeLessThanOrEqual(CLASSES[k - 1].band);
      expect(CLASSES[k].glow).toBeGreaterThan(CLASSES[k - 1].glow);
    }
  });

  it("counts about 2,500 stars up at magnitude 6 and a few hundred in the city", () => {
    expect(starsUp(6)).toBeGreaterThan(2000);
    expect(starsUp(6)).toBeLessThan(3000);
    expect(starsUp(4)).toBeLessThan(400);
  });

  it("names the place and sits under See", () => {
    expect(bortleOut(8)).toContain("Oslo sentrum");
    expect(bortleHtml(8)).toContain("data-bortle");
    expect(galaxyGroupOf("Lysforurensning")).toBe("see");
  });
});
