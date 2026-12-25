import { describe, expect, it } from "vitest";
import { areaOf, areasOf, growthOver } from "./area.ts";
import type { MergerColumns } from "./data.ts";

const E = {
  name: ["GW150914", "GW170817"],
  mass1: [34.6, 1.46],
  mass2: [30, 1.27],
  finalMass: [61.5, null],
  kind: ["BBH", "BNS"],
} as unknown as MergerColumns;

describe("the area law", () => {
  it("gives the area of a horizon", () => {
    // One solar mass without spin: 16π (1.4766 km)² ≈ 110 km².
    expect(areaOf(1)).toBeCloseTo(109.6, 0);
    // Spin shrinks the area, to half at the most.
    expect(areaOf(1, 1) / areaOf(1)).toBeCloseTo(0.5, 9);
  });

  it("grows the area in GW150914 by about half", () => {
    const a = areasOf(E, 0)!;
    expect(a.after / (a.one + a.two)).toBeGreaterThan(1.5);
    expect(a.after / (a.one + a.two)).toBeLessThan(1.6);
    expect(areasOf(E, 1)).toBeNull();
  });

  it("counts only mergers of two holes", () => {
    const g = growthOver(E);
    expect(g.n).toBe(1);
    expect(g.least).toBe(g.most);
  });
});
