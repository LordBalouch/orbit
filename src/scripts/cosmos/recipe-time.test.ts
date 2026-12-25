import { describe, expect, it } from "vitest";
import { AGE } from "./cosmology.ts";
import {
  LIGHT_TO_MATTER,
  MATTER_TO_DARK,
  NOW,
  scaleAt,
  sharesAt,
  timeAt,
  timeText,
} from "./recipe-time.ts";

describe("what the universe is made of, through time", () => {
  it("agrees with the age from cosmology.ts", () => {
    expect(NOW).toBeCloseTo(AGE, 2);
    expect(scaleAt(NOW)).toBeCloseTo(1, 3);
    expect(scaleAt(timeAt(1e-3))).toBeCloseTo(1e-3, 6);
  });
  it("puts the changes of rule at 50 000 years and 10 billion years", () => {
    expect(LIGHT_TO_MATTER * 1e9).toBeGreaterThan(45000);
    expect(LIGHT_TO_MATTER * 1e9).toBeLessThan(55000);
    expect(NOW - MATTER_TO_DARK).toBeGreaterThan(3);
    expect(NOW - MATTER_TO_DARK).toBeLessThan(4.5);
  });
  it("is mostly light at the start and mostly dark energy today", () => {
    expect(sharesAt(1e-8)[0] + sharesAt(1e-8)[1]).toBeGreaterThan(0.99);
    expect(sharesAt(1)[4]).toBeCloseTo(0.689, 2);
    expect(sharesAt(1).reduce((s, x) => s + x, 0)).toBeCloseTo(1, 10);
  });
  it("tells a time in words", () => {
    expect(timeText(1 / (1e9 * 365.25 * 86400))).toBe("1 sekund");
    expect(timeText(1)).toBe("1 milliard år");
  });
});
