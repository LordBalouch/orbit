import { describe, expect, it } from "vitest";
import { RUNGS } from "./ladder.ts";
import { STEP_COLORS, STEP_NAMES, TARGETS, carried, weakest } from "./pedigree.ts";

describe("the pedigree of a distance", () => {
  it("adds the errors in quadrature and never lets them shrink", () => {
    const steps = [0.03, 0.04].map((error) => ({
      on: "radar" as const,
      what: ["", ""] as [string, string],
      error,
    }));
    expect(carried(steps)[1]).toBeCloseTo(0.05, 10);
    for (const t of TARGETS) {
      const after = carried(t.steps);
      for (let k = 1; k < after.length; k++) expect(after[k]).toBeGreaterThanOrEqual(after[k - 1]);
    }
  });

  it("knows the Moon to about a millimetre and Andromeda to a few per cent", () => {
    const moon = TARGETS.find((t) => t.key === "moon");
    const andromeda = TARGETS.find((t) => t.key === "andromeda");
    expect(carried(moon?.steps ?? []).pop()).toBeLessThan(1e-11);
    const a = carried(andromeda?.steps ?? []).pop() ?? 0;
    expect(a).toBeGreaterThan(0.015);
    expect(a).toBeLessThan(0.04);
  });

  it("finds the weakest step, and NGC 4258 skips the ladder", () => {
    const coma = TARGETS.find((t) => t.key === "coma");
    expect(weakest(coma?.steps ?? []).on).toBe("supernovae");
    const maser = TARGETS.find((t) => t.key === "ngc4258");
    expect(maser?.steps.map((s) => s.on)).toEqual(["maser"]);
  });

  it("puts the targets in order outward, with a name and colour for every step", () => {
    for (let k = 1; k < TARGETS.length; k++)
      expect(TARGETS[k].ly).toBeGreaterThan(TARGETS[k - 1].ly);
    const rungs = new Set<string>(RUNGS.map((r) => r.key));
    for (const t of TARGETS)
      for (const s of t.steps)
        expect(rungs.has(s.on) || (s.on in STEP_NAMES && s.on in STEP_COLORS)).toBe(true);
    const cmb = TARGETS[TARGETS.length - 1];
    expect(cmb.ly / 1e9).toBeGreaterThan(44);
    expect(cmb.ly / 1e9).toBeLessThan(47);
  });
});
