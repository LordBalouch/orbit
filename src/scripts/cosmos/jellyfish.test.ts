import { describe, expect, it } from "vitest";
import {
  createJelly,
  densityAt,
  gasInside,
  holdAt,
  stepJelly,
  stripRadius,
  windOf,
} from "./jellyfish.ts";

describe("jellyfish in the cluster", () => {
  it("thins the gas of the cluster outwards", () => {
    expect(densityAt(0)).toBeCloseTo(3.4e-3);
    expect(densityAt(1.5)).toBeLessThan(densityAt(0) / 20);
  });

  it("tears the gas off beyond about 5 kpc in the middle of Coma at 1000 km/s", () => {
    const wind = windOf(densityAt(0), 1000);
    expect(wind).toBeGreaterThan(5e-11);
    expect(wind).toBeLessThan(8e-11);
    const r = stripRadius(wind);
    expect(r).toBeGreaterThan(4);
    expect(r).toBeLessThan(6.5);
    expect(holdAt(r)).toBeCloseTo(wind);
  });

  it("strips less at the edge and none at rest", () => {
    expect(stripRadius(windOf(densityAt(1.5), 1000))).toBeGreaterThan(10);
    expect(stripRadius(0)).toBe(Infinity);
    expect(gasInside(Infinity)).toBe(1);
    expect(gasInside(5)).toBeCloseTo(1 - 2 / Math.E);
  });

  it("loses gas on the way in and never gets it back", () => {
    const j = createJelly(1.5, 1500);
    for (let k = 0; k < 400; k++) stepJelly(j, true);
    expect(j.at).toBeLessThan(0.1);
    const free = j.gas.filter((g) => g.free).length;
    expect(free).toBeGreaterThan(100);
    for (let k = 0; k < 400; k++) stepJelly(j, true);
    expect(j.gas.filter((g) => g.free).length).toBeGreaterThanOrEqual(free);
  });
});
