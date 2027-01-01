import { expect, test } from "vitest";
import { cosmicFate } from "./physics.ts";
import { crossing, DESI_FATE, sizeAt, speedingStops } from "./desi.ts";

const CONSTANT = cosmicFate({
  components: [
    { omega: 0.3111, w: 0 },
    { omega: 0.6889, w: -1 },
  ],
  from: -16,
  until: 60,
});

test("wa = 0 gives the same universe as a constant w", () => {
  const withWa = cosmicFate({
    components: [
      { omega: 0.3111, w: 0, wa: 0 },
      { omega: 0.6889, w: -1, wa: 0 },
    ],
  });
  expect(withWa.age).toBeCloseTo(CONSTANT.age ?? 0, 6);
});

test("DESI's universe is as old as Planck's, and w crossed −1 near z = 0.4", () => {
  expect(DESI_FATE.age).toBeCloseTo(13.76, 1);
  expect(1 / crossing() - 1).toBeCloseTo(0.405, 2);
});

test("followed on, DESI's expansion stops speeding up; a constant never does", () => {
  const stops = speedingStops(DESI_FATE) ?? 0;
  expect(stops).toBeGreaterThan(4);
  expect(stops).toBeLessThan(7);
  expect(speedingStops(CONSTANT)).toBeNull();
  expect(DESI_FATE.ending).toBeNull();
  expect(sizeAt(DESI_FATE, 59.9)).toBeLessThan(sizeAt(CONSTANT, 59.9) / 5);
});
