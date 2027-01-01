import { describe, expect, it } from "vitest";
import { SUPERNOVAE, distanceError, magnitude, spread, template } from "./phillips.ts";

describe("stretching the supernovae", () => {
  it("peaks at zero and fades about a magnitude in fifteen days", () => {
    expect(template(0)).toBe(0);
    expect(template(-15)).toBeCloseTo(1.6, 6);
    expect(template(15)).toBeGreaterThan(1);
    expect(template(15)).toBeLessThan(1.4);
  });

  it("makes the broad ones brighter", () => {
    const first = SUPERNOVAE[0];
    const last = SUPERNOVAE[SUPERNOVAE.length - 1];
    expect(last.stretch).toBeGreaterThan(first.stretch);
    expect(last.peak).toBeLessThan(first.peak);
    // a broad one is still bright later on, before the correction
    expect(magnitude(last, 20, 0) - last.peak).toBeLessThan(magnitude(first, 20, 0) - first.peak);
  });

  it("shrinks the spread from about ten per cent in distance to a few", () => {
    expect(distanceError(spread(0))).toBeGreaterThan(0.07);
    expect(distanceError(spread(1))).toBeLessThan(0.03);
    for (let s = 0.1; s <= 1; s += 0.1) expect(spread(s)).toBeLessThan(spread(s - 0.1) + 1e-9);
  });
});
