import { describe, expect, it } from "vitest";
import { betaOf, shipYears, travelHtml, travelYears, yearsWords } from "./travel.ts";

describe("travelling to the stars", () => {
  it("takes Voyager 1 about 75 000 years to Proxima's distance", () => {
    expect(travelYears(4.24, 299792.458)).toBeCloseTo(4.24);
    expect(travelYears(4.24, 17) / 1000).toBeCloseTo(74.8, 0);
    expect(yearsWords(2e9).replace(/\s/g, " ")).toMatch(/2 (milliarder|billion)/);
  });

  it("makes the trip shorter on board near the speed of light", () => {
    const t = shipYears(10, 0.99);
    expect(t.home).toBeCloseTo(10.1, 1);
    expect(t.aboard).toBeCloseTo(1.42, 2);
    expect(betaOf(1000)).toBeCloseTo(0.999);
    expect(betaOf(1)).toBeGreaterThan(0);
    expect(travelHtml(4.24, 700)).toContain("data-ship");
  });
});
