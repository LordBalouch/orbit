import { expect, test } from "vitest";
import { VIEW, einsteinRadius, lensScale, paintLens } from "./lens.ts";

test("Abell 1689 bends light by about half a minute of arc in this model", () => {
  expect(einsteinRadius(8.392e14, 0.1832)).toBeGreaterThan(25);
  expect(einsteinRadius(8.392e14, 0.1832)).toBeLessThan(35);
  expect(einsteinRadius(8e14, 1.2)).toBe(0);
});

test("the slider: the ring grows as the mass to the two thirds", () => {
  expect(lensScale(100)).toBe(1);
  expect(lensScale(0)).toBe(0);
  expect(lensScale(800)).toBeCloseTo(4);
});

test("a galaxy right behind becomes a ring at the Einstein radius", () => {
  const size = 104;
  const pixels = new Uint8ClampedArray(size * size * 4);
  const source = { x: 0, y: 0, size: 0.08, flat: 1, angle: 0, rgb: [0, 0, 255] as const };
  paintLens(pixels, size, 1, [source]);
  const blueAt = (theta: number, angle: number) => {
    const px = Math.floor((0.5 + (theta * Math.cos(angle)) / (2 * VIEW)) * size);
    const py = Math.floor((0.5 - (theta * Math.sin(angle)) / (2 * VIEW)) * size);
    return pixels[(py * size + px) * 4 + 2];
  };
  for (const angle of [0, 1, 2, 3, 4, 5]) expect(blueAt(1, angle)).toBeGreaterThan(200);
  expect(blueAt(2, 0.5)).toBeLessThan(40);
});
