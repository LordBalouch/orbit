import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import {
  FROM_YEAR,
  TO_YEAR,
  PREDICTED,
  WITH_STARS,
  missingHtml,
  missingOut,
  satellitesKnown,
} from "./missing.ts";

describe("the missing satellites", () => {
  it("knew of eleven when the models gave five hundred", () => {
    expect(satellitesKnown(1999)).toBe(11);
    expect(PREDICTED).toBe(500);
  });

  it("only ever finds more, and about sixty by today", () => {
    let last = 0;
    for (let y = FROM_YEAR; y <= TO_YEAR; y++) {
      expect(satellitesKnown(y)).toBeGreaterThanOrEqual(last);
      last = satellitesKnown(y);
    }
    expect(satellitesKnown(2025)).toBe(60);
    expect(satellitesKnown(TO_YEAR)).toBeLessThan(WITH_STARS);
  });

  it("draws one dot per halo and marks the forecast", () => {
    expect(missingOut(2025).match(/<circle/g)).toHaveLength(PREDICTED);
    expect(missingOut(2030)).toContain("spådd");
    expect(missingOut(2025)).not.toContain("spådd");
    expect(missingHtml(1999)).toContain("data-missing");
    expect(galaxyGroupOf("Satellittproblemet")).toBe("facts");
  });
});
