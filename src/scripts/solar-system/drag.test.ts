import { describe, expect, it } from "vitest";
import { daysFor, shiftWords, turn } from "./drag.ts";

describe("daysFor", () => {
  it("takes a year for the Earth to go once round", () => {
    expect(daysFor(2 * Math.PI, 1, 1, 0)).toBeCloseTo(365.25, 0);
  });

  it("is quicker near the Sun on an oval orbit", () => {
    const e = 0.2;
    expect(daysFor(0.1, 1 - e, 1, e)).toBeLessThan(daysFor(0.1, 1 + e, 1, e));
  });
});

describe("turn", () => {
  it("goes the short way round", () => {
    expect(turn(3, -3)).toBeCloseTo(2 * Math.PI - 6, 9);
    expect(turn(-3, 3)).toBeCloseTo(6 - 2 * Math.PI, 9);
    expect(turn(0.2, 0.5)).toBeCloseTo(0.3, 9);
  });
});

describe("shiftWords", () => {
  it("says which way and how far", () => {
    expect(shiftWords(40)).toBe("40 dager fram i tiden");
    expect(shiftWords(-4383)).toBe("12 år tilbake i tiden");
    expect(shiftWords(0.3)).toBe("under en dag");
  });
});
