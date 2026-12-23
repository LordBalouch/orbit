import { expect, test } from "vitest";
import { MLY_PER_MPC } from "./cosmology.ts";
import { EVENT_HORIZON, HUBBLE_SPHERE, reachAfter, redshiftAt } from "./horizon.ts";

const gly = (mpc: number) => (mpc * MLY_PER_MPC) / 1000;

test("the event horizon is about 16.6 billion light years, beyond the Hubble sphere", () => {
  expect(gly(EVENT_HORIZON)).toBeGreaterThan(16.3);
  expect(gly(EVENT_HORIZON)).toBeLessThan(16.9);
  expect(gly(HUBBLE_SPHERE)).toBeCloseTo(14.45, 1);
});

test("light sent today creeps towards the horizon but never passes it", () => {
  expect(reachAfter(0)).toBe(0);
  expect(gly(reachAfter(1))).toBeCloseTo(0.97, 1);
  expect(reachAfter(100)).toBeLessThan(EVENT_HORIZON);
  expect(reachAfter(1000)).toBeLessThanOrEqual(EVENT_HORIZON);
  expect(reachAfter(50)).toBeGreaterThan(reachAfter(20));
});

test("galaxies at the horizon have redshift about 1.85", () => {
  expect(redshiftAt(EVENT_HORIZON)).toBeCloseTo(1.85, 1);
});
