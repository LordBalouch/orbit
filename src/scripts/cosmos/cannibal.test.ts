import { describe, expect, it } from "vitest";
import {
  cannibalMass,
  cannibalRadius,
  createMeal,
  radiusAt,
  sinkTime,
  stepMeal,
} from "./cannibal.ts";

describe("the cannibal in the middle", () => {
  it("eats a heavy galaxy near the middle in about a billion years", () => {
    const t = sinkTime(100, 1e12);
    expect(t).toBeGreaterThan(1);
    expect(t).toBeLessThan(1.5);
  });

  it("takes far longer for a light galaxy far out", () => {
    expect(sinkTime(500, 1e11)).toBeGreaterThan(10 * 13.8);
    expect(sinkTime(200, 1e12) / sinkTime(100, 1e12)).toBeCloseTo(4);
  });

  it("shrinks the orbit to nothing at the sinking time", () => {
    expect(radiusAt(100, 0, 2)).toBe(100);
    expect(radiusAt(100, 1.5, 2)).toBeCloseTo(50);
    expect(radiusAt(100, 2, 2)).toBe(0);
    const m = createMeal(100, 1e12);
    for (let k = 0; k < 200; k++) stepMeal(m, 0.01);
    expect(m.trail.length).toBe(400);
  });

  it("runs the sliders on log scales", () => {
    expect(cannibalMass(0)).toBeCloseTo(1e10);
    expect(cannibalMass(100)).toBeCloseTo(1e13);
    expect(cannibalRadius(0)).toBeCloseTo(30);
    expect(cannibalRadius(100)).toBeCloseTo(1000);
  });
});
