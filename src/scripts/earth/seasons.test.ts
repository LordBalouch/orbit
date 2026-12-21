import { expect, test } from "vitest";
import { monthBlend } from "./seasons.ts";

test("the middle of a month is that month's picture alone", () => {
  const [a, b, f] = monthBlend(Date.UTC(2026, 0, 16, 12));
  expect([a, b]).toEqual([0, 1]);
  expect(f).toBeLessThan(0.02);
  const [c, , g] = monthBlend(Date.UTC(2026, 6, 16, 12));
  expect(c).toBe(6);
  expect(g).toBeLessThan(0.03);
});

test("the turn of a month is half-way between the two", () => {
  const [a, b, f] = monthBlend(Date.UTC(2026, 2, 1));
  expect([a, b]).toEqual([1, 2]);
  expect(f).toBeGreaterThan(0.4);
  expect(f).toBeLessThan(0.6);
});

test("new year lies between December and January", () => {
  for (const t of [Date.UTC(2026, 11, 31, 20), Date.UTC(2027, 0, 1, 2)]) {
    const [a, b, f] = monthBlend(t);
    expect([a, b]).toEqual([11, 0]);
    expect(f).toBeGreaterThan(0.45);
    expect(f).toBeLessThan(0.55);
  }
});
