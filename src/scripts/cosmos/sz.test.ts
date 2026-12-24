import { describe, expect, it } from "vitest";
import { arcminutes, found, xrayShare, zOf } from "./sz.ts";

describe("the shadow in the background radiation", () => {
  it("runs the slider from z 0.05 to 2", () => {
    expect(zOf(0)).toBeCloseTo(0.05);
    expect(zOf(100)).toBeCloseTo(2);
  });

  it("dims the X-rays as (1+z)⁻⁴", () => {
    expect(xrayShare(0.05)).toBeCloseTo(1);
    expect(xrayShare(1)).toBeCloseTo(0.076, 3);
  });

  it("shrinks the cluster and lets it grow again past z ≈ 1.6", () => {
    expect(arcminutes(0.05)).toBeGreaterThan(30);
    expect(arcminutes(1)).toBeLessThan(5);
    expect(arcminutes(2)).toBeGreaterThan(arcminutes(1.5));
  });

  it("finds the Planck clusters further out", () => {
    const f = found([0, 0, 0, 1, 1, 1, 2], [0.05, 0.1, 0.6, 0.3, 0.6, 0.8, 0.9]);
    expect(f.xray).toBeCloseTo(0.1);
    expect(f.planck).toBeCloseTo(0.6);
    expect(f.planckFar).toBeCloseTo(2 / 3);
  });
});
