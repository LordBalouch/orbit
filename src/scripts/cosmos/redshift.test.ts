import { expect, test } from "vitest";
import {
  cmbThen,
  recessionNow,
  redshiftOf,
  sliderOfRedshift,
  sphereLines,
  stretched,
} from "./redshift.ts";

test("the slider runs from today to the background radiation", () => {
  expect(redshiftOf(0)).toBe(0);
  expect(redshiftOf(1000)).toBeCloseTo(1089.9, 6);
  expect(redshiftOf(sliderOfRedshift(10.6))).toBeCloseTo(10.6, 0);
});

test("the background radiation was about 3000 K when it was sent out", () => {
  expect(cmbThen(1089.9)).toBeCloseTo(2973, -1);
  expect(cmbThen(0)).toBeCloseTo(2.7255, 4);
});

test("sources beyond z ≈ 1.5 move away faster than light now", () => {
  expect(recessionNow(1.4)).toBeLessThan(1);
  expect(recessionNow(1.6)).toBeGreaterThan(1);
});

test("green light becomes infrared for JWST, and microwaves from the background radiation", () => {
  expect(stretched(0).nm).toBe(500);
  expect(stretched(10.6).nm).toBeCloseTo(5800);
  expect(stretched(1089.9).band).toMatch(/mikrobølger|microwaves/);
});

test("three unit circles", () => {
  const p = sphereLines(16);
  expect(p.length).toBe(3 * 16 * 6);
  for (let i = 0; i < p.length; i += 3) expect(Math.hypot(p[i], p[i + 1], p[i + 2])).toBeCloseTo(1);
});
