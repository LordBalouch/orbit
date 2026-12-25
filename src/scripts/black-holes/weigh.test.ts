import { describe, expect, it } from "vitest";
import { darkMass, massFunction, starOf, SYSTEMS, weighStarSlider } from "./weigh.ts";

describe("weighing a black hole", () => {
  it("gives the published mass functions", () => {
    const [cyg, v404, a0620] = SYSTEMS();
    expect(massFunction(cyg.period, cyg.k)).toBeCloseTo(0.25, 2);
    expect(massFunction(v404.period, v404.k)).toBeCloseTo(6.08, 1);
    expect(massFunction(a0620.period, a0620.k)).toBeCloseTo(2.76, 1);
  });

  it("gives the published masses with the measured tilt and star", () => {
    const masses = SYSTEMS().map((s) => darkMass(massFunction(s.period, s.k), s.tilt, s.star));
    expect(masses[0]).toBeGreaterThan(19);
    expect(masses[0]).toBeLessThan(23.5);
    expect(masses[1]).toBeCloseTo(9, 0);
    expect(masses[2]).toBeCloseTo(6.6, 0);
  });

  it("never goes below the mass function", () => {
    expect(darkMass(6.08, 90, 0.1)).toBeGreaterThan(6.08);
    // Seen from above the star hardly moves, so it takes a huge mass.
    expect(darkMass(0.25, 10, 40)).toBeGreaterThan(50);
  });

  it("maps the star slider on a log scale", () => {
    expect(starOf(0)).toBeCloseTo(0.1, 9);
    expect(starOf(1000)).toBeCloseTo(60, 9);
    expect(weighStarSlider(starOf(700))).toBe(700);
  });
});
