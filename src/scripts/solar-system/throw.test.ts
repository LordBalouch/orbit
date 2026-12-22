/* Throwing a stone: the integrator against orbits we know. */

import type { Vector } from "./kepler.ts";
import { MU_SUN, endingWords, fly, kms, stoneAt } from "./throw.ts";

const V = Math.sqrt(MU_SUN); // circular speed at 1 AU, AU a day

test("a stone on a circle at 1 AU is back after a year, still at 1 AU", () => {
  const f = fly([1, 0, 0], [0, V, 0], 0, 365.2568983, []);
  expect(f.ending).toBe("orbit");
  const n = f.path.length - 3;
  const end: Vector = [f.path[n], f.path[n + 1], f.path[n + 2]];
  expect(Math.hypot(...end)).toBeCloseTo(1, 3);
  expect(end[0]).toBeCloseTo(1, 1);
  expect(kms(V)).toBeCloseTo(29.78, 1);
});

test("with no sideways speed it falls into the Sun in about 65 days", () => {
  const f = fly([1, 0, 0], [0, 0, 0], 0, 200, []);
  expect(f.ending).toBe("sun");
  expect(f.endAt).toBeGreaterThan(60);
  expect(f.endAt).toBeLessThan(66);
});

test("one and a half times the circular speed escapes", () => {
  const f = fly([1, 0, 0], [0, 1.5 * V, 0], 0, 365 * 200, []);
  expect(f.ending).toBe("escape");
  expect(endingWords(f, [], 200)).toContain("slapp fri");
});

test("a planet in the way is hit", () => {
  const planet = { mu: MU_SUN / 1047, r: 0.05, at: (): Vector => [0, 1, 0] };
  const f = fly([1, 0, 0], [0, V, 0], 0, 365, [planet]);
  expect(f.ending).toBe("planet");
  expect(f.near).toBe(0);
});

test("the stone is found along its path", () => {
  const f = fly([1, 0, 0], [0, V, 0], 100, 365, []);
  expect(stoneAt(f, 99)).toBeNull();
  const p = stoneAt(f, 100 + 365.25 / 4)!;
  expect(p[1]).toBeCloseTo(1, 1);
});
