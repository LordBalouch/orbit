import { expect, test } from "vitest";
import { deuterium, helium, lithium, miss, PLANCK_ETA } from "./bbn.ts";

test("Planck's baryons give about 6.1 per 10 billion photons", () => {
  expect(PLANCK_ETA).toBeCloseTo(6.13, 2);
});

test("helium and deuterium fit Planck's number, lithium does not", () => {
  expect(helium(PLANCK_ETA)).toBeCloseTo(0.249, 3);
  expect(deuterium(PLANCK_ETA)).toBeCloseTo(2.46, 1);
  expect(Math.abs(miss(0, PLANCK_ETA))).toBeLessThan(2);
  expect(lithium(PLANCK_ETA) / 1.6).toBeGreaterThan(2.5);
  expect(Math.abs(miss(1, PLANCK_ETA))).toBeLessThan(2);
  expect(miss(2, PLANCK_ETA)).toBeGreaterThan(4);
});

test("more matter burns more deuterium away", () => {
  expect(deuterium(8)).toBeLessThan(deuterium(4));
  expect(helium(8)).toBeGreaterThan(helium(4));
});
