import { describe, expect, it } from "vitest";
import type { StarColumns } from "./catalogue.ts";
import { closePasses, neighbours } from "./encounters.ts";

const RV = 8;
/** Stars from [x, y, z] (pc) and [vx, vy, vz] (km/s), with or without a measured radial speed. */
function stars(list: [number[], number[], boolean][]): StarColumns {
  const n = list.length;
  const S = {
    n,
    position: new Float32Array(list.flatMap(([p]) => p)),
    velocity: new Float32Array(list.flatMap(([, v]) => v)),
    flags: new Uint8Array(list.map(([, , rv]) => (rv ? RV : 0))),
    distance: new Float32Array(list.map(([p]) => Math.hypot(p[0], p[1], p[2]))),
  };
  return S as unknown as StarColumns;
}

describe("closePasses", () => {
  // 1 pc away, coming straight at us, passing 0.1 pc to the side.
  const S = stars([
    [[5, 0.1, 0], [-20, 0, 0], true],
    [[5, 0.1, 0], [-20, 0, 0], false],
    [[5, 0.1, 0], [-400, 0, 0], true],
  ]);
  it("finds the pass, and leaves out stars without a radial speed or too fast", () => {
    const got = closePasses(S, RV, 2016);
    expect(got).toHaveLength(1);
    expect(got[0].i).toBe(0);
    expect(got[0].distance).toBeCloseTo(0.1, 3);
    // 5 pc at 20 km/s is about 244 000 years.
    expect(got[0].year - 2016).toBeGreaterThan(240000);
    expect(got[0].year - 2016).toBeLessThan(248000);
  });
});

describe("neighbours", () => {
  it("hands over to a star that comes closer", () => {
    const S = stars([
      [[1.5, 0, 0], [0, 0, 0], true],
      [[3, 0.5, 0], [-20, 0, 0], true],
    ]);
    const got = neighbours(S, RV, 2016, 2016 + 300000, 1000);
    expect(got.map((p) => p.i)).toEqual([0, 1, 0]);
    expect(got[1].distance).toBeCloseTo(0.5, 1);
  });
});
