import { expect, test } from "vitest";
import { EYE, NEAREST, magnitudeAt, voidHtml } from "./void.ts";

test("Andromeda's brightness comes out right at its own distance", () => {
  expect(magnitudeAt(2.5)).toBeCloseTo(3.4, 0);
});

test("from the middle of the void no galaxy is seen with the eye", () => {
  expect(magnitudeAt(NEAREST)).toBeGreaterThan(EYE + 5);
  expect(voidHtml()).toContain("Boötes");
});
