import { describe, expect, it } from "vitest";
import { BEFORE, TODAY, baadeFactor, hubbleAgeGyr } from "./baade.ts";

describe("Baade's button", () => {
  it("doubles the distances with 1.5 magnitudes", () => {
    expect(baadeFactor()).toBeCloseTo(2, 1);
    expect(baadeFactor(0)).toBe(1);
  });

  it("made the universe younger than the Earth before, and older after", () => {
    const before = hubbleAgeGyr(BEFORE.h0);
    const after = hubbleAgeGyr(BEFORE.h0 / baadeFactor());
    expect(before).toBeLessThan(BEFORE.earthGyr);
    expect(after).toBeGreaterThan(BEFORE.earthGyr);
    expect(after).toBeLessThan(TODAY.ageGyr);
  });
});
