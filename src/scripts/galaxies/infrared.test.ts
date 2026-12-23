import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { PANELS, eyeSees, irHtml, irOut, rulerX, wienKelvin } from "./infrared.ts";

describe("visible against infrared", () => {
  it("puts warm dust at 24 microns near 120 kelvin and the Sun's peak near 5800", () => {
    expect(Math.round(wienKelvin(24))).toBe(121);
    expect(wienKelvin(0.5)).toBeGreaterThan(5700);
    expect(wienKelvin(0.5)).toBeLessThan(5900);
  });

  it("goes from what the eye sees to infrared only", () => {
    expect(PANELS).toHaveLength(4);
    expect(PANELS[0].microns.every(eyeSees)).toBe(true);
    expect(PANELS[2].microns.some(eyeSees)).toBe(false);
    expect(Math.max(...PANELS[3].microns)).toBe(24);
  });

  it("lays the ruler out from 0.1 to 100 microns", () => {
    expect(rulerX(0.1)).toBe(0);
    expect(rulerX(1)).toBeCloseTo(1 / 3);
    expect(rulerX(100)).toBe(1);
    expect(rulerX(1000)).toBe(1);
  });

  it("shows NASA's pictures under the See tab", () => {
    expect(irHtml(0, 2)).toContain("PIA23128~medium.jpg");
    expect(irHtml(1, 0)).toContain("PIA08093");
    expect(irOut(3)).toContain("24 µm");
    expect(galaxyGroupOf("Synlig mot infrarødt")).toBe("see");
    expect(galaxyGroupOf("Visible against infrared")).toBe("see");
  });
});
