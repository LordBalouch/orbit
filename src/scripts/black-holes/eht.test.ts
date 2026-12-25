import { describe, expect, it } from "vitest";
import { EHT_FIRST, sharpness, tracksOf } from "./eht.ts";

const only = (...ks: number[]) => EHT_FIRST().map((_, k) => ks.includes(k));

describe("a telescope as big as the Earth", () => {
  it("resolves the ring with the dishes of 2017", () => {
    const { x, y } = sharpness(tracksOf(EHT_FIRST()));
    expect(x).toBeGreaterThan(15);
    expect(x).toBeLessThan(42);
    expect(y).toBeLessThan(60);
  });

  it("gets nothing from the South Pole, which never sees M87", () => {
    // SPT (5) with ALMA (0): no track.
    expect(tracksOf(only(0, 5))).toHaveLength(0);
    expect(sharpness(tracksOf(only(0, 5))).x).toBe(Infinity);
  });

  it("is blurry with a short baseline", () => {
    // SMT and LMT are both in North America.
    const { x, y } = sharpness(tracksOf(only(1, 2)));
    expect(Math.min(x, y)).toBeGreaterThan(100);
  });
});
