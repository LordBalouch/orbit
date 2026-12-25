import { describe, expect, it } from "vitest";
import { darkAgeOf, darkAgesOut, ionisedAt, redshiftAtAge, sliderOfDarkAge } from "./dark-ages.ts";

describe("the dark ages and the first stars", () => {
  it("is half ionised at z = 7.7 and done by z = 6", () => {
    expect(ionisedAt(7.67)).toBeCloseTo(0.5, 5);
    expect(ionisedAt(6)).toBeGreaterThan(0.99);
    expect(ionisedAt(12)).toBeLessThan(0.01);
  });
  it("finds the background radiation near z = 1 090 at 380 000 years", () => {
    expect(redshiftAtAge(3.72e-4)).toBeGreaterThan(1000);
    expect(redshiftAtAge(3.72e-4)).toBeLessThan(1200);
  });
  it("puts the 21 cm line of z = 17 near 78 MHz", () => {
    expect(darkAgesOut(0.23)).toMatch(/7\d MHz|8\d MHz/);
  });
  it("turns the slider into time and back", () => {
    expect(darkAgeOf(sliderOfDarkAge(0.3))).toBeCloseTo(0.3, 2);
  });
});
