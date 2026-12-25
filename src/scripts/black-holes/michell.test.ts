import { describe, expect, it } from "vitest";
import { darkAt, escapeSpeed, lightRise, michellROf, michellSlider } from "./michell.ts";

describe("Michell's dark star", () => {
  it("turns dark at about 500 solar radii at the Sun's density", () => {
    expect(darkAt("grow")).toBeGreaterThan(480);
    expect(darkAt("grow")).toBeLessThan(500);
    expect(escapeSpeed("grow", 500)).toBeGreaterThan(299_792);
  });

  it("turns dark at the Schwarzschild radius when squeezed", () => {
    expect(darkAt("squeeze") * 695_700).toBeCloseTo(2.95, 1);
  });

  it("lets light away below the speed of light and turns it back above", () => {
    expect(lightRise(200_000)).toBe(Infinity);
    expect(lightRise(2 * 299_792.458)).toBeCloseTo(4 / 3, 9);
  });

  it("maps the slider both ways", () => {
    expect(michellROf("grow", 0)).toBe(1);
    expect(michellROf("grow", 1000)).toBeCloseTo(1000, 6);
    expect(michellROf("squeeze", 1000) * 695_700).toBeCloseTo(1, 6);
    expect(michellSlider("squeeze", michellROf("squeeze", 420))).toBe(420);
  });
});
