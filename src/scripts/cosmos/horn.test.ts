import { describe, expect, it } from "vitest";
import { HORN_SOURCES, hornOut, leftAfter } from "./horn.ts";

describe("the noise in the horn antenna", () => {
  it("leaves 3.5 K when everything known is taken away", () => {
    expect(leftAfter(Array.from({ length: HORN_SOURCES }, () => true))).toBeCloseTo(3.5, 5);
    expect(leftAfter(Array.from({ length: HORN_SOURCES }, () => false))).toBeCloseTo(6.7, 5);
  });
  it("offers to turn the antenna only when all is taken away", () => {
    const all = Array.from({ length: HORN_SOURCES }, () => true);
    expect(hornOut(all, false)).toContain("horn-turn");
    expect(hornOut(all, true)).not.toContain("horn-turn");
  });
});
