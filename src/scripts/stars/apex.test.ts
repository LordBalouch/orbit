import { describe, expect, it } from "vitest";
import { type StarColumns } from "./catalogue.ts";
import { apexHtml, lonLat, solarMotion, travelLy } from "./apex.ts";

// Three neighbours all drifting the same way (towards -x), one without a measured radial
// velocity and one far too fast: the Sun is moving towards +x.
function columns(): StarColumns {
  const n = 4;
  const velocity = Float32Array.from([-10, 0, 0, -20, 0, 0, 500, 0, 0, -99, 0, 0]);
  return {
    n,
    position: new Float32Array(n * 3),
    velocity,
    magnitude: new Float32Array(n),
    colour: new Float32Array(n),
    flags: Uint8Array.from([8, 8, 8, 0]),
    distance: new Float32Array(n).fill(10),
    speed: new Float32Array(n),
    type: new Uint8Array(n),
    inSample: new Uint8Array(n).fill(1),
    inHr: new Uint8Array(n),
  };
}

describe("the Sun on its way", () => {
  it("is the average of the neighbours, turned round", () => {
    const m = solarMotion(columns(), 8);
    expect(m.count).toBe(2);
    expect(m.v[0]).toBeCloseTo(15);
    expect(lonLat([0, 1, 0])[0]).toBeCloseTo(90);
    expect(lonLat([1, 0, 1])[1]).toBeCloseTo(45);
  });

  it("goes about 66 light years in a million years at 20 km/s", () => {
    expect(travelLy(20, 1e6)).toBeCloseTo(66.7, 0);
    expect(apexHtml({ v: [10, 15, 7], count: 2 }, "Hercules", false)).toContain("Hercules");
  });
});
