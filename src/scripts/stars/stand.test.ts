import { describe, expect, it } from "vitest";
import { gravity, lightOn, standOut, starDegrees } from "./stand.ts";

describe("standing on an exoplanet", () => {
  it("gives the Earth its own sky", () => {
    expect(starDegrees(1, 1)).toBeCloseTo(0.533, 2);
    expect(lightOn(1, 5772, 1)).toBeCloseTo(1);
    expect(gravity(1, 1)).toBe(1);
  });

  it("writes what is known and skips the rest", () => {
    const html = standOut(
      { a: 0.0115, radius: 1.1, mass: 1.37, period: 1.51, temperature: 400 },
      { radius: 0.12, temperature: 2566 },
    );
    expect(html).toContain("<svg");
    expect(html).toMatch(/36 timer|36 hours/);
    expect(
      standOut(
        { a: null, radius: null, mass: null, period: null, temperature: null },
        {
          radius: null,
          temperature: null,
        },
      ),
    ).toMatch(/For lite|Too little/);
  });
});
