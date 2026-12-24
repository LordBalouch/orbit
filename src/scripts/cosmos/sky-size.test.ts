import { describe, expect, it } from "vitest";
import { highestOverOslo, r500Of, widthOnSky } from "./sky-size.ts";

describe("the cluster in the sky", () => {
  it("gives a big cluster a radius of about a megaparsec", () => {
    const r = r500Of(7, 0.023);
    expect(r).toBeGreaterThan(1.1);
    expect(r).toBeLessThan(1.5);
  });

  it("makes Coma a couple of degrees wide", () => {
    const w = widthOnSky(r500Of(7, 0.023), 102, 0.023);
    expect(w).toBeGreaterThan(1.2);
    expect(w).toBeLessThan(2);
  });

  it("knows what rises over Oslo", () => {
    expect(highestOverOslo(28)).toBeCloseTo(58.1);
    expect(highestOverOslo(-40)).toBeLessThan(0);
  });
});
