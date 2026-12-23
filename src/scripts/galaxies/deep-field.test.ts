import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { FIELDS, deepHtml, deepOut, wholeSky } from "./deep-field.ts";

describe("Hubble Deep Field", () => {
  it("multiplies up to around a hundred billion galaxies", () => {
    for (const f of FIELDS) {
      expect(wholeSky(f)).toBeGreaterThan(5e10);
      expect(wholeSky(f)).toBeLessThan(3e11);
    }
  });

  it("fits every field inside the full Moon", () => {
    for (const f of FIELDS) expect(Math.hypot(f.w, f.h)).toBeLessThan(31);
  });

  it("writes the box and lands under history", () => {
    expect(deepOut(0)).toContain("3 000".replace(" ", " "));
    expect(deepHtml(0)).toContain("data-deep-out");
    expect(galaxyGroupOf("Hubble Deep Field 1995")).toBe("history");
  });
});
