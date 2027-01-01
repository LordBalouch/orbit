import { expect, test } from "vitest";
import { balanceKg, hawkingKelvin, horizonMetres, lifetimeYears } from "./hawking.ts";

const SUN = 1.98892e30;

test("a black hole with the Sun's mass: 60 nanokelvin, 3 km, 10^67 years", () => {
  expect(hawkingKelvin(SUN) * 1e9).toBeCloseTo(61.7, 0);
  expect(horizonMetres(SUN) / 1000).toBeCloseTo(2.95, 2);
  expect(Math.log10(lifetimeYears(SUN))).toBeCloseTo(67.3, 1);
});

test("one of some 10^11 kg, a small mountain, evaporates about now", () => {
  const years = lifetimeYears(2e11);
  expect(years).toBeGreaterThan(5e9);
  expect(years).toBeLessThan(5e10);
});

test("anything heavier than about the Moon is colder than the background radiation", () => {
  expect(balanceKg()).toBeGreaterThan(3e22);
  expect(balanceKg()).toBeLessThan(7e22);
});
