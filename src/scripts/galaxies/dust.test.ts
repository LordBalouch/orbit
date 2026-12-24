import { describe, expect, it } from "vitest";
import { dustHtml, dustMag, getsThrough, oneIn, sliderOf, waveOf } from "./dust.ts";
import { galaxyGroupOf } from "./groups.ts";

describe("the dust that hides the centre", () => {
  it("lets one photon in a trillion through in green light", () => {
    expect(dustMag(0.55)).toBeCloseTo(30, 6);
    expect(getsThrough(0.55)).toBeCloseTo(1e-12, 15);
    expect(oneIn(0.55)).toBe("1 av 1 billion");
  });

  it("lets about one in ten through in the K band and nearly all in radio", () => {
    expect(dustMag(2.2)).toBeCloseTo(2.42, 6);
    expect(oneIn(2.2)).toBe("1 av 9,3");
    expect(getsThrough(210_000)).toBeGreaterThan(0.99);
  });

  it("joins the pieces without big jumps", () => {
    expect(Math.abs(dustMag(0.999) - dustMag(1))).toBeLessThan(1);
    expect(Math.abs(dustMag(3.799) - dustMag(3.8))).toBeLessThan(0.1);
  });

  it("runs the slider from violet to 21 cm", () => {
    expect(waveOf(0)).toBeCloseTo(0.4, 9);
    expect(waveOf(100)).toBeCloseTo(210_000, 3);
    expect(sliderOf(210_000)).toBe(100);
  });

  it("sits under Try it yourself", () => {
    expect(dustHtml(2)).toContain("data-dust");
    expect(galaxyGroupOf("Støvet som skjuler sentrum")).toBe("try");
  });
});
