import { describe, expect, it } from "vitest";
import {
  BEST_KELVIN,
  MOST_SIGMA,
  TYPICAL_ERROR,
  chi2Of,
  kelvinOf,
  planckOf,
  sliderOfKelvin,
} from "./blackbody.ts";

describe("a perfect black body", () => {
  it("gives the FIRAS brightness at the peak", () => {
    expect(planckOf(5.45, 2.725)).toBeCloseTo(383.4, 0);
  });
  it("fits FIRAS best near 2.725 K, to a part in ten thousand", () => {
    expect(BEST_KELVIN).toBeGreaterThan(2.72);
    expect(BEST_KELVIN).toBeLessThan(2.73);
    expect(MOST_SIGMA).toBeLessThan(3);
    expect(TYPICAL_ERROR).toBeLessThan(1e-4);
    expect(chi2Of(2.7)).toBeGreaterThan(chi2Of(BEST_KELVIN) + 100);
  });
  it("turns the slider into kelvin and back", () => {
    expect(kelvinOf(sliderOfKelvin(2.725))).toBeCloseTo(2.725, 2);
  });
});
