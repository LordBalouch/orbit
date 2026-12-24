import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import {
  PER_CENTURY,
  peakSeen,
  dustTo,
  newCounter,
  runYears,
  seenByEye,
  supernovaHtml,
  supernovaOut,
} from "./supernova.ts";

describe("the supernova counter", () => {
  it("puts about 30 magnitudes of dust towards the centre and 1 per kpc near the Sun", () => {
    expect(dustTo(0, 0, 0)).toBeGreaterThan(28);
    expect(dustTo(0, 0, 0)).toBeLessThan(38);
    expect(dustTo(-7.2, 0, 0)).toBeGreaterThan(0.9);
    expect(dustTo(-7.2, 0, 0)).toBeLessThan(1.3);
  });

  it("makes a supernova 10 pc away as bright as its absolute magnitude", () => {
    expect(peakSeen(-17, 0.01, 0)).toBeCloseTo(-17, 9);
  });

  it("makes about 1.6 a century and lets a minority be seen", () => {
    const c = newCounter();
    runYears(c, 50_000);
    expect(c.blasts.length / 500).toBeGreaterThan(PER_CENTURY * 0.9);
    expect(c.blasts.length / 500).toBeLessThan(PER_CENTURY * 1.1);
    const seen = c.blasts.filter(seenByEye).length / c.blasts.length;
    expect(seen).toBeGreaterThan(0.15);
    expect(seen).toBeLessThan(0.5);
  });

  it("sits under Try it yourself", () => {
    expect(supernovaOut(newCounter())).toContain("Sett med øyet");
    expect(supernovaHtml(newCounter())).toContain('data-act="sn-run"');
    expect(galaxyGroupOf("Supernovatelleren")).toBe("try");
  });
});
