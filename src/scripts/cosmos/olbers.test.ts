import { expect, test } from "vitest";
import { FREE_PATH, SEEN, covered, paintSky, reachOf, sliderOfReach } from "./olbers.ts";

test("a line of sight needs about 10^24 light years to hit a star", () => {
  expect(Math.log10(FREE_PATH)).toBeCloseTo(24.3, 1);
});

test("today the sky is almost bare, endlessly it is full", () => {
  expect(covered(SEEN)).toBeLessThan(1e-13);
  expect(covered(1e27)).toBeGreaterThan(0.99);
  expect(covered(FREE_PATH)).toBeCloseTo(1 - Math.exp(-1));
});

test("the slider runs from 10^9 to 10^27 light years", () => {
  expect(reachOf(0)).toBeCloseTo(1e9);
  expect(reachOf(1000) / 1e27).toBeCloseTo(1);
  expect(reachOf(sliderOfReach(SEEN)) / SEEN).toBeCloseTo(1, 1);
});

test("the painted sky lights about the share covered", () => {
  const n = 20000;
  const pixels = new Uint8ClampedArray(n * 4);
  paintSky(pixels, n, 0.5);
  let lit = 0;
  for (let i = 0; i < n; i++) if (pixels[i * 4 + 2] === 190) lit++;
  expect(lit / n).toBeCloseTo(0.5, 1);
});
