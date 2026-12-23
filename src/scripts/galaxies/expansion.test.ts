import { expect, test } from "vitest";
import { scaleAt, shrink } from "./expansion.ts";

test("today the scale factor is one, and it shrinks going back", () => {
  expect(scaleAt(0)).toBe(1);
  expect(scaleAt(5)).toBeLessThan(scaleAt(1));
  // Half the size about 7.9 billion years ago (z = 1).
  expect(scaleAt(7.94)).toBeCloseTo(0.5, 2);
});

test("every galaxy draws towards the centre by the same factor", () => {
  const centre: [number, number, number] = [10, 0, 0];
  expect(shrink([30, 0, 0], centre, 0.5)).toEqual([20, 0, 0]);
  expect(shrink(centre, centre, 0.1)).toEqual(centre);
});
