import { describe, expect, it } from "vitest";
import { acrossKm, extremesOut, likeText } from "./extremes.ts";

describe("the biggest and the smallest", () => {
  it("gives the size of the horizon", () => {
    expect(acrossKm(1)).toBeCloseTo(5.9, 1);
    expect(likeText(acrossKm(3.6))).toContain("21 km");
  });

  it("compares the biggest with Neptune's orbit", () => {
    // 4·10¹⁰ solar masses: about 1,600 AU, some 26 times Neptune's orbit.
    expect(likeText(acrossKm(4e10))).toMatch(/1[  ,.]?579 AU/);
  });

  it("marks the hole chosen", () => {
    expect(extremesOut(3)).toContain("M87*");
    expect(extremesOut(3).match(/ex-row on/g)).toHaveLength(1);
  });
});
