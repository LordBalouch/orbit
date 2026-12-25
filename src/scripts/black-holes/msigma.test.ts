import { describe, expect, it } from "vitest";
import type { GalaxyHole } from "./data.ts";
import { fitLine, kormendyHo, msigmaOut, sigmaPoints } from "./msigma.ts";

const galaxy = (name: string, logMass: number, logSigma?: number, upperLimit = false) =>
  ({ name, logMass, logSigma, upperLimit }) as GalaxyHole;

describe("hole and galaxy grow together", () => {
  it("follows Kormendy and Ho", () => {
    expect(kormendyHo(Math.log10(200))).toBeCloseTo(Math.log10(3.09e8), 9);
    // Twice the speed, 2^4.38 ≈ 21 times the mass.
    expect(10 ** (kormendyHo(Math.log10(400)) - kormendyHo(Math.log10(200)))).toBeCloseTo(20.8, 0);
  });

  it("keeps measured masses with a speed, and the Milky Way first", () => {
    const points = sigmaPoints([
      galaxy("M87", 9.58, 2.42),
      galaxy("NGC 205", 4.34, undefined, true),
      galaxy("NGC 300", 5, 1.12, true),
      galaxy("X", 7, undefined),
    ]);
    expect(points.map((p) => p.name).slice(1)).toEqual(["M87"]);
    expect(points[0].logMass).toBeCloseTo(6.63, 2);
  });

  it("fits a straight line", () => {
    const pts = [1.8, 2, 2.2, 2.4].map((s) => ({ name: "", logSigma: s, logMass: 4 * s }));
    const [slope, intercept] = fitLine(pts);
    expect(slope).toBeCloseTo(4, 9);
    expect(intercept).toBeCloseTo(0, 9);
    expect(msigmaOut(pts, 1)).toContain("ms-dot on");
  });
});
