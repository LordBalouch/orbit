import { describe, expect, it } from "vitest";
import {
  kerrEfficiency,
  kerrHorizon,
  kerrIsco,
  kerrPhoton,
  kerrShadow,
  kerrSpinOf,
} from "./kerr.ts";

const span = (points: [number, number][]) => {
  const xs = points.map(([x]) => x);
  return [Math.min(...xs), Math.max(...xs)];
};

describe("a spinning hole", () => {
  it("has the textbook radii", () => {
    expect(kerrHorizon(0)).toBe(2);
    expect(kerrHorizon(1)).toBe(1);
    expect(kerrIsco(0, true)).toBeCloseTo(6, 9);
    expect(kerrIsco(0, false)).toBeCloseTo(6, 9);
    expect(kerrIsco(1, true)).toBeCloseTo(1, 6);
    expect(kerrIsco(1, false)).toBeCloseTo(9, 6);
    expect(kerrIsco(0.998, true)).toBeCloseTo(1.237, 2);
    expect(kerrPhoton(0, true)).toBeCloseTo(3, 9);
    expect(kerrPhoton(1, true)).toBeCloseTo(1, 9);
    expect(kerrPhoton(1, false)).toBeCloseTo(4, 9);
  });

  it("turns 6 to 42 per cent of the mass into light", () => {
    expect(kerrEfficiency(0)).toBeCloseTo(0.0572, 4);
    expect(kerrEfficiency(0.998)).toBeCloseTo(0.32, 2);
    expect(kerrEfficiency(1)).toBeCloseTo(0.423, 3);
  });

  it("has a round shadow without spin and a lopsided one with", () => {
    const [l0, r0] = span(kerrShadow(0));
    expect(r0 - l0).toBeCloseTo(2 * 3 * Math.sqrt(3), 6);
    expect(l0 + r0).toBeCloseTo(0, 6);
    const [l, r] = span(kerrShadow(0.998));
    // The side coming towards you is pulled in; the whole shadow moves away from it.
    expect(-l).toBeLessThan(r);
    expect(l + r).toBeGreaterThan(1);
    // The same height as without spin, give or take.
    const tall = Math.max(...kerrShadow(0.998).map(([, y]) => y));
    expect(tall).toBeGreaterThan(4.5);
    expect(tall).toBeLessThan(5.3);
  });

  it("maps the slider to the spin", () => {
    expect(kerrSpinOf(0)).toBe(0);
    expect(kerrSpinOf(1000)).toBe(0.998);
  });
});
