import { describe, expect, it } from "vitest";
import { RUNGS } from "./ladder.ts";
import { PIECES, moved, rightPlaces, shuffled } from "./puzzle.ts";

describe("building the ladder", () => {
  it("keeps the rungs in the ladder's own order", () => {
    const order = RUNGS.map((r) => r.key).filter((k) => PIECES.some((p) => p.key === k));
    expect(PIECES.map((p) => p.key)).toEqual(order);
  });

  it("never hands out a ladder that is already built", () => {
    for (let k = 0; k < 50; k++) {
      const order = shuffled();
      expect([...order].sort()).toEqual(PIECES.map((_, i) => i));
      expect(rightPlaces(order).every(Boolean)).toBe(false);
    }
  });

  it("swaps neighbours and stops at the ends", () => {
    expect(moved([1, 0, 2], 0, 1)).toEqual([0, 1, 2]);
    expect(moved([0, 1, 2], 0, -1)).toEqual([0, 1, 2]);
    expect(rightPlaces([0, 2, 1])).toEqual([true, false, false]);
  });
});
