import { describe, expect, it } from "vitest";
import { einsteinArcsec, sunHoleOut } from "./sun-hole.ts";

describe("if the Sun became a black hole", () => {
  it("bends starlight within about 41 arcseconds seen from the Earth", () => {
    expect(einsteinArcsec(1.496e8)).toBeCloseTo(41, 0);
  });

  it("keeps the planets going round either way", () => {
    expect(sunHoleOut(true)).toContain("sh-hole");
    expect(sunHoleOut(false)).toContain("sh-sun");
    expect(sunHoleOut(true).match(/animateTransform/g)).toHaveLength(4);
  });
});
