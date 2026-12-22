import { describe, expect, it } from "vitest";
import { crowdedBy, myPlanetOut, radiusOf, sliderAU, sliderMass, tempOf } from "./myplanet.ts";

const REAL = [
  { name: "Earth", a: 1 },
  { name: "Mars", a: 1.524 },
  { name: "Jupiter", a: 5.203 },
];

describe("sliders", () => {
  it("span 0.2–40 AU and 0.05–300 Earth masses", () => {
    expect(sliderAU(0)).toBeCloseTo(0.2, 9);
    expect(sliderAU(100)).toBeCloseTo(40, 9);
    expect(sliderMass(0)).toBeCloseTo(0.05, 9);
    expect(sliderMass(100)).toBeCloseTo(300, 9);
  });
});

describe("radiusOf", () => {
  it("is near the real sizes of the Earth, Neptune and Jupiter", () => {
    expect(radiusOf(1)).toBeCloseTo(1, 5);
    expect(radiusOf(17)).toBeGreaterThan(3.5);
    expect(radiusOf(17)).toBeLessThan(4.5);
    expect(radiusOf(318)).toBeCloseTo(11.2, 5);
  });
});

describe("tempOf", () => {
  it("gives the Earth −18 °C without a greenhouse", () => {
    expect(tempOf(1) - 273).toBeCloseTo(-18, 0);
  });
});

describe("crowdedBy", () => {
  it("finds Jupiter too close at 4.5 AU but nothing at 3 AU", () => {
    expect(crowdedBy(4.5, 1, REAL)?.name).toBe("Jupiter");
    expect(crowdedBy(3, 1, REAL)).toBeNull();
  });
});

describe("myPlanetOut", () => {
  it("says a planet at 1.25 AU could have seas", () => {
    expect(myPlanetOut(1.25, 1, null)).toContain("flytende");
  });
});
