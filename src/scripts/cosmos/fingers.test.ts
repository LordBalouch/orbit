import { describe, expect, it } from "vitest";
import { skyAxes, slice } from "./fingers.ts";

const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

describe("the Fingers of God", () => {
  it("has axes at right angles", () => {
    const [u, e1, e2] = skyAxes([30, 40, 50]);
    expect(dot(u, e1)).toBeCloseTo(0);
    expect(dot(u, e2)).toBeCloseTo(0);
    expect(dot(e1, e2)).toBeCloseTo(0);
    expect(dot(e2, e2)).toBeCloseTo(1);
  });

  it("finds a cluster drawn out along the line of sight", () => {
    // A cluster at 100 Mpc along x: spread 1 Mpc across, 10 Mpc along.
    const x: number[] = [];
    const y: number[] = [];
    const z: number[] = [];
    for (let k = 0; k < 40; k++) {
      x.push(100 + Math.sin(k * 1.7) * 10);
      y.push(Math.cos(k * 2.3) * 1);
      z.push(Math.sin(k * 3.1) * 1);
    }
    x.push(100, 100);
    y.push(8, -8);
    z.push(0, 0);
    const s = slice({ x, y, z }, [100, 0, 0], 1000);
    expect(s.dots.length).toBe(42);
    expect(s.dots.filter((d) => d.round !== null).length).toBe(40);
    expect(s.stretch).toBeGreaterThan(5);
    const round = s.dots.map((d) => Math.abs(d.round ?? 0));
    expect(Math.max(...round)).toBeLessThan(1.5);
  });
});
