import { describe, expect, it } from "vitest";
import { equatorialOf, fanOf } from "./cfa.ts";

const fromGalactic = (l: number, b: number): [number, number, number] => {
  const r = Math.PI / 180;
  return [Math.cos(b * r) * Math.cos(l * r), Math.cos(b * r) * Math.sin(l * r), Math.sin(b * r)];
};

describe("the 1986 slice", () => {
  it("finds the north galactic pole and the Coma Cluster on the sky", () => {
    const [ra, dec] = equatorialOf(...fromGalactic(0, 90));
    expect(ra).toBeCloseTo(12.857, 2);
    expect(dec).toBeCloseTo(27.13, 1);
    const [raComa, decComa] = equatorialOf(...fromGalactic(58.08, 87.96));
    expect(raComa).toBeCloseTo(12.99, 1);
    expect(decComa).toBeCloseTo(27.98, 0);
  });

  it("keeps the galaxies between 8 and 17 hours and closer than 12,000 km/s", () => {
    const [x, y, z] = fromGalactic(58.08, 87.96);
    const points = fanOf({ x: [x, x, -x], y: [y, y, -y], z: [z, z, -z], cz: [6925, 20000, 5000] });
    expect(points.length).toBe(1);
  });
});
