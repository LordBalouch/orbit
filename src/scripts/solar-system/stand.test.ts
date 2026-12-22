/* Standing on a world: the object low in the sky, the eye just above the ground. */

import type { Vector } from "./kepler.ts";
import { HEIGHT, angularSize, standPose, viewNote } from "./stand.ts";

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: Vector) => Math.hypot(a[0], a[1], a[2]);
const elevation = (from: Vector, up: Vector, to: Vector) => {
  const d = sub(to, from);
  return (Math.asin(dot(d, up) / len(d)) * 180) / Math.PI;
};

test("the Sun stands 8° up and the camera aims 4° up", () => {
  const centre: Vector = [1, 0, 0];
  const r = 4.26e-5;
  const pose = standPose(centre, r, [0, 0, 0]);
  expect(len(sub(pose.eye, centre))).toBeCloseTo(r * (1 + HEIGHT), 12);
  expect(len(pose.up)).toBeCloseTo(1, 9);
  expect(elevation(pose.eye, pose.up, [0, 0, 0])).toBeCloseTo(8, 1);
  expect(elevation(pose.eye, pose.up, pose.look)).toBeCloseTo(4, 6);
  expect(pose.near).toBeLessThan(r * HEIGHT);
});

test("a target straight above the ecliptic's pole still works", () => {
  const pose = standPose([0, 0, 0], 1e-5, [0, 0, 1]);
  expect(pose.eye.every(Number.isFinite)).toBe(true);
});

test("sizes in the sky", () => {
  expect(angularSize(695700, 149597870.7)).toBeCloseTo(0.533, 3);
  expect(viewNote("sun", 0.533 / 1.524, "")).toMatch(/1\/1,5 så bred/);
  expect(viewNote("sun", 0.533 * 2.6, "")).toMatch(/2,6 ganger/);
  expect(viewNote("sun", 0.533 / 40, "")).toMatch(/stjerne/);
  expect(viewNote("parent", 2.02, "Jorda")).toMatch(/^Jorda fyller 2,02°/);
  expect(viewNote("earth", 0.01, "Jorda")).toMatch(/blå stjerne/);
});
