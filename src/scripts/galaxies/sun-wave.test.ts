import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import {
  AMPLITUDE,
  PERIOD,
  crossings,
  lastCrossing,
  sunHeight,
  sunWaveHtml,
  sunWaveOut,
} from "./sun-wave.ts";

describe("the Sun's wavy path", () => {
  it("starts 20.8 parsecs up and swings about 78 parsecs each way", () => {
    expect(sunHeight(0)).toBeCloseTo(20.8, 5);
    expect(AMPLITUDE).toBeGreaterThan(75);
    expect(AMPLITUDE).toBeLessThan(82);
  });

  it("last crossed the middle about three million years ago, going up", () => {
    expect(lastCrossing()).toBeGreaterThan(-3.5);
    expect(lastCrossing()).toBeLessThan(-2);
    expect(sunHeight(lastCrossing() - 1)).toBeLessThan(0);
    expect(sunHeight(lastCrossing() + 1)).toBeGreaterThan(0);
  });

  it("crosses twice in each swing", () => {
    expect(crossings(-PERIOD * 5, -PERIOD * 5 + PERIOD * 5)).toBe(10);
    expect(crossings(0, 0)).toBe(0);
    expect(crossings(-1, 0)).toBe(0);
    expect(crossings(-4, 0)).toBe(1);
  });

  it("tells what happened on Earth then and sits under See", () => {
    expect(sunWaveOut(-66)).toContain("dinosaurene");
    expect(sunWaveHtml(0)).toContain("data-sun-wave");
    expect(galaxyGroupOf("Solas bølgende bane")).toBe("see");
    expect(galaxyGroupOf("The Sun's wavy path")).toBe("see");
  });
});
