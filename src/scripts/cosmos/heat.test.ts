import { describe, expect, it } from "vitest";
import { bandOf, kelvinOf, kevOf, wavelengthOf } from "./heat.ts";

describe("how hot the cluster is", () => {
  it("gives Coma about 6 keV, some 70 million degrees", () => {
    const kev = kevOf(1008);
    expect(kev).toBeGreaterThan(6);
    expect(kev).toBeLessThan(7);
    expect(kelvinOf(kev) / 1e6).toBeGreaterThan(70);
  });

  it("puts the light in X-rays", () => {
    expect(wavelengthOf(6)).toBeCloseTo(0.207, 2);
    expect(bandOf(0.2)).toMatch(/røntgen|X-rays/);
    expect(bandOf(500)).toMatch(/synlig|visible/);
  });

  it("grows with the square of the speed", () => {
    expect(kevOf(2000) / kevOf(1000)).toBeCloseTo(4);
  });
});
