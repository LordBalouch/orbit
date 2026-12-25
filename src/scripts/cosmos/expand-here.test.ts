import { describe, expect, it } from "vitest";
import { PER_YEAR, expandHtml, expandOut } from "./expand-here.ts";

describe("how much space grows where you are", () => {
  it("is one part in 14.5 billion a year", () => {
    expect(1 / PER_YEAR / 1e9).toBeCloseTo(14.5, 1);
    expect(expandHtml(0)).toContain("14,5 milliarder");
  });
  it("would move the Moon 2.7 cm a year", () => {
    expect(384400e3 * PER_YEAR * 100).toBeCloseTo(2.65, 1);
    expect(expandOut(2)).toContain("2,7 cm");
  });
});
