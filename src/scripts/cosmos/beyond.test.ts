import { describe, expect, it } from "vitest";
import { PLANCK_LIMIT, curvatureOf, radiusOf, sliderOfCurvature, volumeRatio } from "./beyond.ts";

describe("how big the universe is beyond what we see", () => {
  it("is at least several hundred times bigger at Planck's limit", () => {
    expect(volumeRatio(PLANCK_LIMIT)).toBeGreaterThan(500);
    expect(volumeRatio(PLANCK_LIMIT)).toBeLessThan(1200);
    expect(radiusOf(PLANCK_LIMIT)).toBeGreaterThan(70000);
  });
  it("grows as space flattens", () => {
    expect(volumeRatio(0.0005)).toBeGreaterThan(volumeRatio(PLANCK_LIMIT));
  });
  it("turns the slider into curvature and back", () => {
    expect(curvatureOf(sliderOfCurvature(0.003))).toBeCloseTo(0.003, 4);
  });
});
