import { expect, test } from "vitest";
import { horizon, largestTearing, swallowed, tdeOut, tidalRadius } from "./tde.ts";

test("Sgr A* tears the Sun apart well outside its horizon", () => {
  const m = 4.3e6;
  expect(tidalRadius(m) / horizon(m)).toBeGreaterThan(5);
  expect(swallowed(m)).toBe(false);
});

test("above about 100 million suns the Sun is swallowed whole", () => {
  expect(largestTearing()).toBeGreaterThan(5e7);
  expect(largestTearing()).toBeLessThan(2e8);
  expect(swallowed(1e9)).toBe(true);
  expect(tdeOut(1e9, 1)).toContain("hel");
  expect(tdeOut(1e9, 2)).toContain("river");
});
