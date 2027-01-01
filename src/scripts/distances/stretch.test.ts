import { describe, expect, it } from "vitest";
import { AGE } from "../cosmos/cosmology.ts";
import { SOURCES, trip, turning } from "./stretch.ts";

const source = (key: string) => {
  const s = SOURCES.find((x) => x.key === key);
  if (!s) throw new Error(key);
  return s;
};

describe("the ant on the rubber band", () => {
  it("starts at the galaxy and ends here, today", () => {
    const moments = trip(source("gnz11").z);
    const first = moments[0];
    const last = moments[moments.length - 1];
    expect(first.photon).toBeCloseTo(first.galaxy, 6);
    expect(last.photon).toBeCloseTo(0, 6);
    expect(last.t).toBeCloseTo(AGE, 6);
    expect(last.galaxy).toBeGreaterThan(31);
    expect(last.galaxy).toBeLessThan(33);
    expect(first.galaxy).toBeCloseTo(last.galaxy / 11.603, 3);
  });

  it("carries the light from GN-z11 further away before it gains", () => {
    const moments = trip(source("gnz11").z);
    const top = turning(moments);
    expect(top.photon).toBeGreaterThan(moments[0].photon * 1.5);
    expect(top.photon).toBeGreaterThan(5);
    expect(top.photon).toBeLessThan(6.5);
  });

  it("brings the light from a near quasar straight in", () => {
    const moments = trip(source("3c273").z);
    expect(turning(moments).photon).toBeCloseTo(moments[0].photon, 6);
  });
});
