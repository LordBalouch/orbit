import { describe, expect, it } from "vitest";
import { V1 } from "./ladder.ts";
import { curve, distanceFromPeriod, nights, scatter } from "./fold.ts";

describe("folding a Cepheid", () => {
  it("is brightest at phase 0 and swings about the mean", () => {
    const samples = Array.from({ length: 200 }, (_, k) => curve(k / 200));
    expect(Math.min(...samples)).toBeCloseTo(curve(0), 5);
    const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
    expect(Math.abs(mean - V1.magnitude)).toBeLessThan(0.2);
    expect(Math.max(...samples) - Math.min(...samples)).toBeGreaterThan(1);
  });

  it("gives the same nights every time, over half a year", () => {
    const a = nights();
    expect(a).toEqual(nights());
    expect(a[a.length - 1].day).toBeGreaterThan(170);
  });

  it("lines the nights up best near the true period", () => {
    const list = nights();
    let best = 0;
    let bestScatter = Infinity;
    for (let p = 20; p <= 45; p += 0.05) {
      const s = scatter(list, p);
      if (s < bestScatter) {
        bestScatter = s;
        best = p;
      }
    }
    expect(Math.abs(best - V1.days)).toBeLessThan(0.3);
    expect(scatter(list, V1.days)).toBeLessThan(scatter(list, 27) / 4);
  });

  it("puts V1 about 2.4 million light years away", () => {
    const ly = distanceFromPeriod(V1.days);
    expect(ly / 1e6).toBeGreaterThan(2.2);
    expect(ly / 1e6).toBeLessThan(2.7);
  });
});
