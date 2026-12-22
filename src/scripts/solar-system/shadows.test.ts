/* The shadows: a moon on the line from the Sun through the planet, and the crossings timed. */

import type { Vector } from "./kepler.ts";
import { shadowOn, shadowTransits, shadowsHtml } from "./shadows.ts";

test("a moon between the Sun and the planet throws its shadow on it", () => {
  expect(shadowOn([5, 0, 0], [4.99, 0, 0], 0.0005)).toBe(true);
  expect(shadowOn([5, 0, 0], [4.99, 0.001, 0], 0.0005)).toBe(false);
  // Behind the planet: no shadow on it.
  expect(shadowOn([5, 0, 0], [5.01, 0, 0], 0.0005)).toBe(false);
});

const planet = (): Vector => [5, 0, 0];

test("a moon on a circle crosses once per round, as long as the planet is wide", () => {
  const R = 0.0005;
  const a = 0.003;
  const P = 2;
  const moon = (t: number): Vector => [
    5 - a * Math.cos((2 * Math.PI * t) / P),
    a * Math.sin((2 * Math.PI * t) / P),
    0,
  ];
  const list = shadowTransits(planet, [moon], R, -0.5, 5.5);
  expect(list.length).toBe(3);
  // The crossing lasts the time the moon takes to go one planet width: 2R / (2πa/P).
  const width = (2 * R) / ((2 * Math.PI * a) / P);
  expect(list[0].end - list[0].start).toBeCloseTo((P / Math.PI) * Math.asin(R / a), 3);
  expect(list[0].end - list[0].start).toBeLessThan(width * 1.05);
  expect((list[0].start + list[0].end) / 2).toBeCloseTo(0, 3);
  expect(shadowsHtml("Jupiter", list, () => "Io")).toContain('data-act="shadow"');
  expect(shadowsHtml("Jupiter", [], () => "Io")).toBe("");
});
