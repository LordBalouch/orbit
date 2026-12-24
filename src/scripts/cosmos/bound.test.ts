import { describe, expect, it } from "vitest";
import {
  LUMPS,
  massNeeded,
  massOf,
  massSlider,
  maxRadius,
  radiusOf,
  radiusSlider,
} from "./bound.ts";

describe("bound or not", () => {
  it("gives a limit of about a megaparsec for 10¹² solar masses", () => {
    expect(maxRadius(1e12)).toBeGreaterThan(1);
    expect(maxRadius(1e12)).toBeLessThan(1.3);
    expect(massNeeded(maxRadius(5e14))).toBeCloseTo(5e14, -10);
  });

  it("holds the groups and clusters together, but not Laniakea", () => {
    const bound = LUMPS.map(([, , m, r]) => r <= maxRadius(m));
    expect(bound).toEqual([true, true, true, false]);
  });

  it("runs the sliders both ways", () => {
    expect(massOf(0)).toBeCloseTo(1e11);
    expect(massSlider(1e15)).toBe(57);
    expect(radiusOf(100)).toBeCloseTo(300);
    expect(radiusSlider(radiusOf(40))).toBe(40);
  });
});
