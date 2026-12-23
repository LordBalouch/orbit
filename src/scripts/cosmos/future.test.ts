import { expect, test } from "vitest";
import { eventBy, futureOf, inContact, sliderOfFuture } from "./future.ts";

test("the slider goes 150 billion years ahead, slowly at first", () => {
  expect(futureOf(0)).toBe(0);
  expect(futureOf(1000)).toBe(150);
  expect(futureOf(500)).toBeCloseTo(37.5);
  expect(futureOf(sliderOfFuture(42))).toBeCloseTo(42, 0);
});

test("galaxies drift out of touch, but the Local Group stays", () => {
  // Mpc: the Local Group, Virgo, Coma, a galaxy 2 billion light years out.
  const d = [0.8, 16.5, 100, 600];
  expect(inContact(d, 0)).toBe(4);
  expect(inContact(d, 50)).toBe(3);
  expect(inContact(d, 100)).toBe(1);
  expect(inContact(d, 150)).toBe(1);
});

test("the events come in order", () => {
  expect(eventBy(1)).toBeNull();
  expect(eventBy(5)).toMatch(/rød kjempe|red giant/);
  expect(eventBy(120)).toMatch(/Virgo/);
});
