import {
  AGE,
  CMB_DISTANCE,
  CMB_REDSHIFT,
  HORIZON,
  HUBBLE,
  LIGHT_SPEED_KMS,
  MLY_PER_MPC,
  comoving,
  lookback,
  redshiftAtLookback,
} from "./cosmology.ts";

test("the Planck universe", () => {
  // Planck 2018 (TT,TE,EE+lowE+lensing+BAO): 13.787 ± 0.020 billion years.
  expect(Math.abs(AGE - 13.787)).toBeLessThan(0.02);
  // The edge of the observable universe, 46 billion light years away today.
  expect(Math.abs((HORIZON * MLY_PER_MPC) / 1000 - 46.2)).toBeLessThan(0.2);
  // At z = 1 the usual calculators give about 3 395 Mpc and 7.9 billion years.
  expect(Math.abs(comoving(1) - 3395)).toBeLessThan(5);
  expect(Math.abs(lookback(1) - 7.93)).toBeLessThan(0.02);
  // The microwave background: 45 billion light years away, sent 380 000 years after the start.
  expect(Math.abs((CMB_DISTANCE * MLY_PER_MPC) / 1000 - 45.3)).toBeLessThan(0.2);
  expect(Math.abs((AGE - lookback(CMB_REDSHIFT)) * 1e9 - 375_000)).toBeLessThan(15_000);
  // Close by, Hubble's law.
  expect(comoving(0.001) / ((LIGHT_SPEED_KMS * 0.001) / HUBBLE)).toBeCloseTo(1, 2);
  expect(comoving(0)).toBe(0);
  expect(lookback(0)).toBe(0);
});

test("lookups run both ways", () => {
  expect(redshiftAtLookback(lookback(3))).toBeCloseTo(3, 2);
});
