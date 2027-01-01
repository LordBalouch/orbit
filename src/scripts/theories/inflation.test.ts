import { expect, test } from "vitest";
import { patchCount, patchDegrees } from "./inflation.ts";

test("without inflation, a patch that could even out is about two degrees across", () => {
  expect(patchDegrees() * 2).toBeGreaterThan(1.8);
  expect(patchDegrees() * 2).toBeLessThan(2.8);
});

test("the sky holds some ten thousand such patches", () => {
  expect(patchCount()).toBeGreaterThan(6000);
  expect(patchCount()).toBeLessThan(15_000);
});
