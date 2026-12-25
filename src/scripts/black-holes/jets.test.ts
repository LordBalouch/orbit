import { describe, expect, it } from "vitest";
import { apparentSpeed, fastestSeen, jetSpeedOf, jetSpeedSlider } from "./jets.ts";

describe("a jet that seems faster than light", () => {
  it("gives about 6 for M87 and about 20 for 3C 279", () => {
    expect(apparentSpeed(0.99, 14)).toBeGreaterThan(5.5);
    expect(apparentSpeed(0.99, 14)).toBeLessThan(6.5);
    expect(apparentSpeed(0.999, 2.6)).toBeGreaterThan(18);
    expect(apparentSpeed(0.999, 2.6)).toBeLessThan(24);
  });

  it("is just the speed seen from the side, and at most γβ", () => {
    expect(apparentSpeed(0.9, 90)).toBeCloseTo(0.9, 9);
    const best = fastestSeen(0.99);
    expect(best.speed).toBeCloseTo(7.02, 2);
    expect(apparentSpeed(0.99, best.angle)).toBeCloseTo(best.speed, 6);
    expect(apparentSpeed(0.99, best.angle + 3)).toBeLessThan(best.speed);
  });

  it("maps the speed slider", () => {
    expect(jetSpeedOf(0)).toBeCloseTo(0.5, 9);
    expect(jetSpeedOf(1000)).toBeCloseTo(0.999, 3);
    expect(jetSpeedSlider(jetSpeedOf(640))).toBe(640);
  });
});
