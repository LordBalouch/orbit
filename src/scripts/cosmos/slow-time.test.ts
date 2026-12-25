import { describe, expect, it } from "vitest";
import { HALF_WIDTH, lightAt, slowOut, slowZOf, sliderOfSlowZ } from "./slow-time.ts";

describe("time runs slower out there", () => {
  it("peaks at 18 days and stays bright for about three weeks", () => {
    expect(lightAt(18)).toBeCloseTo(1, 6);
    expect(lightAt(33)).toBeLessThan(0.45);
    expect(HALF_WIDTH).toBeGreaterThan(15);
    expect(HALF_WIDTH).toBeLessThan(30);
  });
  it("doubles everything at z = 1", () => {
    expect(slowOut(1)).toContain("2 ganger saktere");
  });
  it("turns the slider into redshift and back", () => {
    expect(slowZOf(sliderOfSlowZ(2.5))).toBeCloseTo(2.5, 2);
  });
});
