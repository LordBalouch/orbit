import { describe, expect, it } from "vitest";
import { flyby, sliderRj, slingOut } from "./sling.ts";

const speed = (v: [number, number]) => Math.hypot(v[0], v[1]);

describe("flyby", () => {
  it("keeps the speed relative to Jupiter", () => {
    const f = flyby(3, true);
    expect(speed(f.inAfter)).toBeCloseTo(f.vInf, 9);
  });

  it("gains speed behind Jupiter and loses it in front", () => {
    const behind = flyby(10, true);
    const front = flyby(10, false);
    expect(speed(behind.after)).toBeGreaterThan(speed(behind.before));
    expect(speed(front.after)).toBeLessThan(speed(front.before));
  });

  it("turns less the further out it passes", () => {
    expect(flyby(50, true).turn).toBeLessThan(flyby(2, true).turn);
  });
});

describe("slingOut", () => {
  it("says the probe escapes after a close pass behind Jupiter", () => {
    const rj = sliderRj(10);
    expect(slingOut(flyby(rj, true), rj)).toContain("forlater solsystemet");
  });
});
