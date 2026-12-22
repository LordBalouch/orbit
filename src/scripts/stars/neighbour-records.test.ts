import { describe, expect, it } from "vitest";
import { type StarColumns } from "./catalogue.ts";
import { neighbourRecords, properMotion } from "./neighbour-records.ts";

// Star 0 at 1 pc moving 4.74 km/s across the line of sight: 1″ a year. Star 1 a near dwarf
// marked as a giant by mistake, star 2 a real giant farther out.
function columns(): StarColumns {
  const n = 3;
  return {
    n,
    position: Float32Array.from([1, 0, 0, 2, 0, 0, 10, 0, 0]),
    velocity: Float32Array.from([0, 4.74047, 0, 0, 0, 0, 3, 0, 0]),
    magnitude: Float32Array.from([10, 12, -0.5]),
    colour: Float32Array.from([2, 3, 1]),
    flags: new Uint8Array(n),
    distance: Float32Array.from([1, 2, 10]),
    speed: new Float32Array(n),
    type: Uint8Array.from([5, 6, 6]),
    inSample: new Uint8Array(n).fill(1),
    inHr: new Uint8Array(n).fill(1),
  };
}

describe("the records among the neighbours", () => {
  it("measures how fast a star crosses the sky", () => {
    expect(properMotion(columns(), 0)).toBeCloseTo(1);
    expect(properMotion(columns(), 2)).toBeCloseTo(0);
  });

  it("finds each record, and only bright giants", () => {
    const r = neighbourRecords(columns());
    expect(r.brightest).toBe(2);
    expect(r.faintest).toBe(1);
    expect(r.acrossSky).toBe(0);
    expect(r.coolest).toBe(1);
    expect(r.giant).toBe(2);
    expect(r.whiteDwarf).toBe(-1);
  });
});
