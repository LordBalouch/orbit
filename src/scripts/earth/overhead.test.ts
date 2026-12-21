import { expect, test } from "vitest";
import { altAz, domeXY, sunlit } from "./overhead.ts";

const up = [0, 0, 1] as const,
  north = [0, 1, 0] as const,
  east = [1, 0, 0] as const;

test("altitude and azimuth", () => {
  expect(altAz([0, 0, 1], up, north, east)[0]).toBeCloseTo(90);
  const [alt, az] = altAz([1, 0, 0], up, north, east);
  expect(alt).toBeCloseTo(0);
  expect(az).toBeCloseTo(90);
  expect(altAz([-Math.SQRT1_2, 0, Math.SQRT1_2], up, north, east)).toEqual([
    expect.closeTo(45),
    expect.closeTo(270),
  ]);
});

test("the dome: zenith in the middle, north up, east to the left", () => {
  expect(domeXY(90, 0).map((v) => Math.abs(v))).toEqual([0, 0]);
  expect(domeXY(0, 0)[1]).toBeCloseTo(-1);
  expect(domeXY(0, 90)[0]).toBeCloseTo(-1);
  expect(domeXY(45, 180)[1]).toBeCloseTo(0.5);
});

test("sunlight: in front of the Earth, or beside its shadow", () => {
  const sun = [1, 0, 0] as const;
  expect(sunlit([1.1, 0, 0], sun)).toBe(true);
  expect(sunlit([-1.1, 0, 0], sun)).toBe(false);
  expect(sunlit([-1.1, 1.05, 0], sun)).toBe(true);
  // A GPS satellite behind the Earth, about 4 radii out, is in the shadow only near the line.
  expect(sunlit([-4.2, 0.5, 0], sun)).toBe(false);
  expect(sunlit([-4.2, 1.5, 0], sun)).toBe(true);
});
