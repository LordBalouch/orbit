import { describe, expect, it } from "vitest";
import { densityOf, hundredOf, sharesAt } from "./dressler.ts";

describe("from blue to red", () => {
  it("has mostly spirals in empty space and few in the middle of a cluster", () => {
    expect(sharesAt(-1)[2]).toBeCloseTo(0.7);
    expect(sharesAt(2.6)[2]).toBeLessThan(0.15);
    expect(sharesAt(5)).toEqual(sharesAt(2.6));
  });

  it("always adds up to a hundred galaxies", () => {
    for (let s = 0; s <= 100; s += 7) {
      const n = hundredOf(sharesAt(densityOf(s)));
      expect(n[0] + n[1] + n[2]).toBe(100);
    }
  });
});
