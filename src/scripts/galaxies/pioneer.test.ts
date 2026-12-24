import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import {
  HYDROGEN_S,
  PULSARS,
  inHydrogen,
  periodAfter,
  pioneerHtml,
  pioneerOut,
  plateBinary,
  yearsFrom,
  yearsOf,
} from "./pioneer.ts";

describe("the pulsar map on the Pioneer plaque", () => {
  it("has the plate's 14 pulsars", () => {
    expect(PULSARS).toHaveLength(14);
  });

  it("counts in ticks of hydrogen's 21 cm line, about 0.704 ns", () => {
    expect(HYDROGEN_S * 1e9).toBeCloseTo(0.704, 3);
    expect(inHydrogen(HYDROGEN_S * 5)).toBe(5);
    expect(plateBinary(5)).toBe("|—|");
  });

  it("dates the plate from the Crab pulsar's slowdown", () => {
    const crab = PULSARS[2];
    const later = periodAfter(crab, 1000);
    expect(later).toBeGreaterThan(crab.p);
    expect(yearsFrom(crab, later)).toBeCloseTo(1000, 6);
  });

  it("runs the slider from one year to ten million", () => {
    expect(yearsOf(0)).toBe(1);
    expect(yearsOf(70)).toBeCloseTo(1e7, 0);
  });

  it("sits under Try it yourself", () => {
    expect(pioneerOut(2, 40)).toContain("Krabbepulsaren");
    expect(pioneerHtml(2, 40)).toContain('data-act="pulsar"');
    expect(galaxyGroupOf("Pulsarkartet på Pioneer-platen")).toBe("try");
  });
});
