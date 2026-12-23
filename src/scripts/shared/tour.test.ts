import { expect, test } from "vitest";
import { ATOM, ORDER } from "./tour-steps.ts";

test("the atom goes inwards, from the edge of the universe to the Earth", () => {
  const at = ATOM.map((s) => ORDER.indexOf(s.level));
  expect(at.every((k) => k >= 0)).toBe(true);
  at.slice(1).forEach((k, i) => expect(k).toBeLessThanOrEqual(at[i]));
  expect(ATOM[0].level).toBe(7);
  expect(ATOM[ATOM.length - 1].level).toBe(1);
});
