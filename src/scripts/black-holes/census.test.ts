import { describe, expect, it } from "vitest";
import { censusOf, nearestLy } from "./census.ts";

describe("how many black holes there are", () => {
  it("puts the nearest of 100 million about 40 light years away", () => {
    expect(nearestLy(1e8)).toBeGreaterThan(35);
    expect(nearestLy(1e8)).toBeLessThan(45);
    // Ten times as many holes: the nearest comes closer by the cube root of ten.
    expect(nearestLy(1e8) / nearestLy(1e9)).toBeCloseTo(10 ** (1 / 3), 6);
  });

  it("maps the slider from 10 million to a billion", () => {
    expect(censusOf(0)).toBeCloseTo(1e7, 0);
    expect(censusOf(500)).toBeCloseTo(1e8, 0);
    expect(censusOf(1000)).toBeCloseTo(1e9, 0);
  });
});
