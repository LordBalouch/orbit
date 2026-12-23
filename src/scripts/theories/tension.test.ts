import { expect, test } from "vitest";
import { sigmaApart, tensionOut } from "./tension.ts";

test("as measured, Planck and SH0ES are about 5 σ apart", () => {
  expect(sigmaApart({ ede: 0, cepheid: 0 })).toBeGreaterThan(4.5);
  expect(sigmaApart({ ede: 0, cepheid: 0 })).toBeLessThan(5.5);
});

test("either knob can close the gap, at a price", () => {
  expect(sigmaApart({ ede: 12, cepheid: 0 })).toBeLessThan(2);
  expect(sigmaApart({ ede: 0, cepheid: -0.15 })).toBeLessThan(2);
  expect(tensionOut({ ede: 12, cepheid: 0 })).toContain("Prisen");
});
