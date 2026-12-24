import { describe, expect, it } from "vitest";
import { BURSTS, delayMs, frbHtml, frbOut, straight, travelGyr, zFromDm } from "./frb.ts";
import { galaxyGroupOf } from "./groups.ts";

describe("fast radio bursts", () => {
  it("delays the low end of the band by about a second for DM 557", () => {
    expect(delayMs(557, 1.5)).toBe(0);
    expect(delayMs(557, 1.1)).toBeGreaterThan(800);
    expect(delayMs(557, 1.1)).toBeLessThan(950);
  });

  it("only counts the sweep as straight within 3 %", () => {
    const b = BURSTS[1];
    expect(straight(b, 557)).toBe(true);
    expect(straight(b, 520)).toBe(false);
    expect(frbOut(1, 0)).not.toContain("Målt i vertsgalaksen");
    expect(frbOut(1, 560)).toContain("Målt i vertsgalaksen");
  });

  it("guesses the distance from the electrons, and overshoots for gas-rich hosts", () => {
    const far = BURSTS[2];
    expect(zFromDm(far)).toBeGreaterThan(far.z ?? 0);
    expect(travelGyr(1.016)).toBeGreaterThan(7);
    expect(travelGyr(1.016)).toBeLessThan(9);
    expect(frbOut(0, 333)).toContain("i Melkeveien");
  });

  it("sits under Try it yourself", () => {
    expect(frbHtml(0, 0)).toContain("data-frb");
    expect(galaxyGroupOf("Raske radioglimt")).toBe("try");
  });
});
