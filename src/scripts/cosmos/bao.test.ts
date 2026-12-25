import { describe, expect, it } from "vitest";
import { BAO_BEST, baoFitOf, integralOf, ringDegrees } from "./bao.ts";

describe("the standard ruler", () => {
  it("wants about 28 % matter, and rules out a universe of only matter", () => {
    expect(BAO_BEST.matter).toBeGreaterThan(0.25);
    expect(BAO_BEST.matter).toBeLessThan(0.31);
    expect(Math.sqrt(baoFitOf(1).chi2 - BAO_BEST.chi2)).toBeGreaterThan(5);
  });
  it("integrates an empty-of-matter universe exactly", () => {
    expect(integralOf(1, 0)).toBeCloseTo(1, 4);
  });
  it("draws the ring about four degrees across at z = 0.5", () => {
    expect(ringDegrees(0.51)).toBeCloseTo(4.3, 1);
  });
});
