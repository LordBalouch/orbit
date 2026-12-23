import { expect, test } from "vitest";
import { OURS, fateOf, shapeOf, sliderOf, universeOut, valueOf } from "./own-universe.ts";

test("ours is 13.8 billion years old, flat, and grows forever", () => {
  const f = fateOf(OURS);
  expect(f.age).toBeCloseTo(13.8, 0);
  expect(f.ending).toBeNull();
  expect(shapeOf(OURS)).toBe("flat");
});

test("lots of matter falls back, too much dark energy has no Big Bang", () => {
  const heavy = fateOf({ matter: 3, lambda: 0, hubble: 67.4 });
  expect(heavy.ending).toBe("crunch");
  expect(shapeOf({ matter: 3, lambda: 0, hubble: 67.4 })).toBe("closed");
  expect(fateOf({ matter: 0.1, lambda: 2.5, hubble: 67.4 }).age).toBeNull();
  expect(universeOut({ matter: 0.1, lambda: 2.5, hubble: 67.4 })).toContain("Ingen Big Bang");
});

test("a faster universe is younger", () => {
  const fast = fateOf({ ...OURS, hubble: 90 }).age ?? 0;
  expect(fast).toBeLessThan(11);
});

test("the sliders go there and back", () => {
  expect(valueOf("hubble", sliderOf("hubble", 67.4))).toBeCloseTo(67.4, 0);
  expect(valueOf("lambda", 0)).toBe(-1);
});
