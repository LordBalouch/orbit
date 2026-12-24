import { describe, expect, it } from "vitest";
import { flowOf, follow, pullAt, supergalactic } from "./laniakea.ts";

describe("how Laniakea was found", () => {
  it("puts the supergalactic pole on its axis", () => {
    const r = Math.PI / 180;
    const pole: [number, number, number] = [
      Math.cos(6.32 * r) * Math.cos(47.37 * r),
      Math.cos(6.32 * r) * Math.sin(47.37 * r),
      Math.sin(6.32 * r),
    ];
    const [x, y, z] = supergalactic(pole);
    expect(z).toBeCloseTo(1);
    expect(Math.hypot(x, y)).toBeCloseTo(0);
  });

  it("pulls towards a mass and ends there", () => {
    const lumps = [{ x: 50, y: 0, z: 0, mass: 5 }];
    const [ax, ay] = pullAt(lumps, 0, 0);
    expect(ax).toBeGreaterThan(0);
    expect(ay).toBeCloseTo(0);
    expect(follow(lumps, [0], 0, 10).sink).toBe(0);
  });

  it("splits the plane between two heavy clusters", () => {
    const lumps = [
      { x: 80, y: 0, z: 0, mass: 5 },
      { x: -80, y: 0, z: 0, mass: 5 },
    ];
    const f = flowOf(lumps);
    const sinks = new Set(f.streams.map((s) => s.sink));
    expect(sinks.has(0)).toBe(true);
    expect(sinks.has(1)).toBe(true);
  });
});
