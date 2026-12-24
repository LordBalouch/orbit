import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { MEASURED_MASS, lmcHtml, lmcMassOf, lmcOut, lmcSliderOf, reflexSpeed } from "./lmc-pull.ts";

describe("the Large Magellanic Cloud pulls on us", () => {
  it("pulls the inner Milky Way at some 30–40 km/s for the measured mass", () => {
    expect(reflexSpeed(MEASURED_MASS)).toBeGreaterThan(30);
    expect(reflexSpeed(MEASURED_MASS)).toBeLessThan(40);
  });

  it("runs the slider from ten to three hundred billion suns", () => {
    expect(lmcMassOf(0)).toBe(1e10);
    expect(lmcMassOf(100)).toBeCloseTo(3e11, -6);
    expect(lmcMassOf(lmcSliderOf(MEASURED_MASS)) / MEASURED_MASS).toBeCloseTo(1, 1);
  });

  it("sits under Try it yourself", () => {
    expect(lmcOut(MEASURED_MASS)).toContain("km/s");
    expect(lmcHtml(78)).toContain("data-lmc");
    expect(galaxyGroupOf("Den store magellanske skyen drar i oss")).toBe("try");
  });
});
