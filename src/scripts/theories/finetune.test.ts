import { expect, test } from "vitest";
import { finalGrowth, timeAt, verdict } from "./finetune.ts";

test("our universe is 13.8 billion years old", () => {
  expect(timeAt(1, 1)).toBeCloseTo(13.79, 1);
});

test("with our dark energy, galaxies form; growth ends a little above today", () => {
  expect(verdict(1)).toBe("many");
  expect(finalGrowth(1)).toBeGreaterThan(1.2);
  expect(finalGrowth(1)).toBeLessThan(1.6);
});

test("a few hundred times stronger, ordinary galaxies are lost; far stronger, all of them", () => {
  expect(verdict(100)).toBe("many");
  expect(verdict(1000)).toBe("few");
  expect(verdict(1e5)).toBe("none");
});
