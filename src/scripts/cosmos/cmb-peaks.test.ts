import { expect, test } from "vitest";
import { PLANCK, firstPeak, peakRatio, spectrum, spotDegrees } from "./cmb-peaks.ts";

test("Planck's recipe puts the first peak at 220 and the spots at about a degree", () => {
  expect(firstPeak(PLANCK)).toBeCloseTo(220, -1);
  expect(spectrum(220, PLANCK)).toBeCloseTo(5720, -2);
  expect(spotDegrees(PLANCK)).toBeCloseTo(0.8, 0);
});

function peakNear(from: number, to: number): number {
  let best = from;
  for (let l = from; l <= to; l++) if (spectrum(l, PLANCK) > spectrum(best, PLANCK)) best = l;
  return best;
}

test("the second and third peaks fall near Planck's", () => {
  expect(Math.abs(peakNear(450, 650) - 537)).toBeLessThan(40);
  expect(Math.abs(peakNear(700, 950) - 813)).toBeLessThan(40);
});

test("more ordinary matter, taller first peak; closed space, bigger spots", () => {
  expect(peakRatio({ ...PLANCK, baryons: 0.1 })).toBeGreaterThan(peakRatio(PLANCK));
  expect(spotDegrees({ ...PLANCK, total: 1.3 })).toBeGreaterThan(spotDegrees(PLANCK));
});
