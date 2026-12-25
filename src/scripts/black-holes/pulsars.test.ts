import { describe, expect, it } from "vitest";
import { clearness, hellingsDowns, simulate } from "./pulsars.ts";

describe("the waves from the pulsars", () => {
  it("has the Hellings–Downs shape", () => {
    expect(hellingsDowns(1e-9)).toBeCloseTo(0.5, 6);
    expect(hellingsDowns(Math.PI)).toBeCloseTo(0.25, 9);
    // The dip below zero is deepest near 82°.
    const dip = hellingsDowns((82 * Math.PI) / 180);
    expect(dip).toBeLessThan(-0.14);
    expect(dip).toBeLessThan(hellingsDowns((60 * Math.PI) / 180));
  });

  it("stands out more the longer we watch", () => {
    const short = clearness(simulate(2, 7));
    const long = clearness(simulate(25, 7));
    expect(short).toBeLessThan(2);
    expect(long).toBeGreaterThan(4);
  });

  it("gives the same sky for the same seed", () => {
    expect(simulate(10, 3)).toEqual(simulate(10, 3));
  });
});
