import { describe, expect, it } from "vitest";
import { FINDINGS, historyOut, knownAt } from "./cluster-history.ts";

describe("the story of the clusters", () => {
  it("runs in order from Messier to eROSITA", () => {
    for (let i = 1; i < FINDINGS.length; i++)
      expect(FINDINGS[i].year).toBeGreaterThan(FINDINGS[i - 1].year);
    expect(FINDINGS[0].year).toBe(1781);
  });

  it("counts the known clusters after each catalogue", () => {
    expect(knownAt(0)).toBe(0);
    expect(knownAt(5)).toBe(2712);
    expect(knownAt(FINDINGS.length - 1)).toBe(12247);
    expect(historyOut(4)).toContain("2 712");
  });
});
