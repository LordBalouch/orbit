import { describe, expect, it } from "vitest";
import type { MergerColumns } from "./data.ts";
import { binsOf, gapCounts, massesOf } from "./gaps.ts";

const E = {
  name: ["A", "B", "C"],
  mass1: [36, 3.6, 137],
  mass2: [29, 1.4, 101],
  finalMass: [62, null, 222],
  kind: ["BBH", "NSBH", "BBH"],
} as unknown as MergerColumns;

describe("the mass gaps", () => {
  it("counts both partners before and what was left after", () => {
    expect(massesOf(E, "before")).toHaveLength(6);
    expect(massesOf(E, "after")).toEqual([62, 222]);
  });

  it("finds the masses in the gaps", () => {
    expect(gapCounts(massesOf(E, "before"))).toEqual({ lower: 1, upper: 1 });
    expect(gapCounts(massesOf(E, "after"))).toEqual({ lower: 0, upper: 1 });
  });

  it("puts every mass from 1 to 300 in a bin", () => {
    const bins = binsOf([1, 10, 10, 299, 400]);
    expect(bins).toHaveLength(36);
    expect(bins.reduce((a, b) => a + b, 0)).toBe(4);
    expect(bins[0]).toBe(1);
  });
});
