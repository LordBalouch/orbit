import { expect, test } from "vitest";
import { bulletOut, bulletSvg, gasAt, massAt } from "./bullet.ts";

test("before the hit the gas follows the mass", () => {
  expect(gasAt(0.2)).toEqual(massAt(0.2));
  expect(massAt(0.2).small).toBeLessThan(massAt(0.2).big);
});

test("after the hit the mass has gone on and the gas is left in the middle", () => {
  const m = massAt(1);
  const g = gasAt(1);
  expect(m.small).toBeGreaterThan(m.big);
  expect(Math.abs(g.small - 150)).toBeLessThan(Math.abs(m.small - 150));
  expect(Math.abs(g.big - 150)).toBeLessThan(Math.abs(m.big - 150));
  expect(bulletOut(1000)).toContain("mørk materie");
  expect(bulletSvg(1000)).toContain("bc-bow");
  expect(bulletSvg(0)).not.toContain("bc-bow");
});
