import { describe, expect, it } from "vitest";
import { eclipticOf } from "./life.ts";

/** ICRS to galactic, the standard matrix. */
const A = [
  [-0.0548755604162154, -0.873437090234885, -0.4838350155487132],
  [0.4941094278755837, -0.4448296299600112, 0.746982244497219],
  [-0.8676661490190047, -0.1980763734312015, 0.4559837761750669],
];
function galactic(ra: number, dec: number): [number, number, number] {
  const r = (ra * Math.PI) / 180;
  const d = (dec * Math.PI) / 180;
  const v = [Math.cos(d) * Math.cos(r), Math.cos(d) * Math.sin(r), Math.sin(d)];
  const [x, y, z] = A.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);
  return [x, y, z];
}

describe("the transit zone", () => {
  it("puts the pole of the Earth's orbit at latitude 90°", () => {
    expect(eclipticOf(...galactic(270, 66.560709))[1]).toBeCloseTo(90, 3);
  });

  it("puts the spring equinox at longitude 0 and latitude 0", () => {
    const [lon, lat] = eclipticOf(...galactic(0, 0));
    expect(lat).toBeCloseTo(0, 5);
    expect(Math.min(lon, 360 - lon)).toBeCloseTo(0, 5);
  });

  it("puts Regulus, near the ecliptic, at latitude +0.46°", () => {
    expect(eclipticOf(...galactic(152.0929625, 11.9672083))[1]).toBeCloseTo(0.465, 2);
  });
});
