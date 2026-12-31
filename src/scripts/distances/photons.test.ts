import { expect, test } from "vitest";
import {
  REFLECTORS,
  ROUND_TRIP_S,
  funnel,
  photonsPerPulse,
  poisson,
  returnSpotKm,
  spotKm,
} from "./photons.ts";

test("a pulse holds 3 · 10¹⁷ photons and about one in 10¹⁷ comes back", () => {
  expect(photonsPerPulse() / 1e17).toBeCloseTo(3.08, 1);
  const [sent, , , counted] = funnel(1, REFLECTORS.apollo15.cubes, 3.5);
  expect(counted).toBeGreaterThan(1);
  expect(counted).toBeLessThan(5);
  expect(Math.log10(sent / counted)).toBeCloseTo(17, 0);
});

test("the spots: about 2 km on the Moon, about 13 km back on the Earth", () => {
  expect(spotKm(1)).toBeCloseTo(1.86, 1);
  expect(returnSpotKm()).toBeCloseTo(13.1, 0);
  expect(ROUND_TRIP_S).toBeCloseTo(2.56, 2);
});

test("worse air, a smaller reflector or a smaller telescope gives fewer photons", () => {
  const best = funnel(1, 300, 3.5)[3];
  expect(funnel(2, 300, 3.5)[3]).toBeCloseTo(best / 4, 5);
  expect(funnel(1, 100, 3.5)[3]).toBeCloseTo(best / 3, 5);
  expect(funnel(1, 300, 0.7)[3]).toBeCloseTo(best / 25, 5);
});

test("the random counts average to the mean", () => {
  let seed = 1;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (const mean of [0.5, 40, 900]) {
    let sum = 0;
    for (let i = 0; i < 20000; i++) sum += poisson(mean, random);
    expect(sum / 20000 / mean).toBeCloseTo(1, 1);
  }
});
