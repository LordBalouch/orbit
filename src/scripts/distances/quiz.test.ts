import { expect, test } from "vitest";
import { LOG_KM_MAX, LOG_KM_MIN, QUESTIONS, points } from "./quiz.ts";

test("every answer fits on the slider, and the questions go outward", () => {
  const logs = QUESTIONS.map((q) => Math.log10(q.km));
  for (const l of logs) {
    expect(l).toBeGreaterThan(LOG_KM_MIN);
    expect(l).toBeLessThan(LOG_KM_MAX);
  }
  expect([...logs].sort((a, b) => a - b)).toEqual(logs);
});

test("a factor of ten costs 25 points, near or far", () => {
  expect(points(384_400, 384_400)).toBe(100);
  expect(points(3_844_000, 384_400)).toBe(75);
  expect(points(1e15, 1e16)).toBe(75);
  expect(points(1, 1e8)).toBe(0);
});
