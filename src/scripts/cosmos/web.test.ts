import { expect, test } from "vitest";
import { ageOf, clumped, createWeb, done, stepWeb, webOut } from "./web.ts";

const run = (dark: boolean) => {
  const w = createWeb(dark);
  while (!done(w)) stepWeb(w, 1 / 400);
  return w;
};

test("the web starts even", () => {
  expect(clumped(createWeb())).toBeLessThan(0.05);
  expect(ageOf(0)).toBeLessThan(0.001);
  expect(ageOf(1)).toBeCloseTo(13.8);
});

test("dark matter builds the web, ordinary matter alone does not", () => {
  const dark = clumped(run(true));
  const plain = clumped(run(false));
  expect(dark).toBeGreaterThan(0.4);
  expect(plain).toBeLessThan(dark / 2);
  expect(webOut(run(false))).toContain("uten mørk materie");
});
