import { describe, expect, it } from "vitest";
import { FIELDS_IN_SKY, FIELD_SIDE, GALAXIES_IN_SKY, GRAIN_MM } from "./deep-field.ts";

describe("a grain of sand at arm's length", () => {
  it("is 13 million fields to the sky, each 3.3 arcminutes across", () => {
    expect(FIELDS_IN_SKY / 1e6).toBeCloseTo(13.5, 0);
    expect(FIELD_SIDE).toBeCloseTo(3.32, 2);
  });
  it("is covered by a grain under a millimetre", () => {
    expect(GRAIN_MM).toBeGreaterThan(0.5);
    expect(GRAIN_MM).toBeLessThan(1);
  });
  it("holds over a hundred billion galaxies on the whole sky", () => {
    expect(GALAXIES_IN_SKY).toBeGreaterThan(1e11);
  });
});
