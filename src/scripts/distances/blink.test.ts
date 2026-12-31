import { describe, expect, it } from "vitest";
import { BLINK_STARS, closeEnough, farStars, hopArcsec, lightYearsFromHop } from "./blink.ts";

describe("the blink comparator", () => {
  it("turns the hop into the known distance", () => {
    const proxima = BLINK_STARS.find((s) => s.name[1] === "Proxima Centauri");
    expect(proxima).toBeDefined();
    if (!proxima) return;
    expect(hopArcsec(proxima)).toBeCloseTo(1.536, 3);
    expect(lightYearsFromHop(hopArcsec(proxima))).toBeCloseTo(4.246, 2);
    const cygni = BLINK_STARS[0];
    expect(lightYearsFromHop(hopArcsec(cygni))).toBeCloseTo(11.4, 1);
  });
  it("every hop fits the picture and the ruler", () => {
    for (const s of BLINK_STARS) {
      expect(hopArcsec(s)).toBeGreaterThan(0.1);
      expect(hopArcsec(s)).toBeLessThan(2);
    }
  });
  it("is the same sky for the same seed, and judges a measurement", () => {
    expect(farStars(5)).toEqual(farStars(5));
    expect(farStars(5)).not.toEqual(farStars(6));
    expect(closeEnough(1.0, 1.03)).toBe(true);
    expect(closeEnough(1.0, 1.1)).toBe(false);
  });
});
