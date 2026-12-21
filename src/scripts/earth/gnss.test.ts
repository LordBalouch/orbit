import { expect, test } from "vitest";
import { dop } from "./gnss.ts";

const around = (elevation: number, n: number) =>
  Array.from({ length: n }, (_, k): [number, number, number] => {
    const e = (elevation * Math.PI) / 180,
      a = (k * 2 * Math.PI) / n;
    return [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];
  });

test("one overhead and three on the horizon", () => {
  // GᵀG is diag(1.5, 1.5) and [[1, −1], [−1, 4]], so PDOP = √(8/3) and GDOP = √3.
  const { pdop, gdop } = dop([[0, 0, 1], ...around(0, 3)]);
  expect(pdop).toBeCloseTo(Math.sqrt(8 / 3), 6);
  expect(gdop).toBeCloseTo(Math.sqrt(3), 6);
});

test("fewer than four, or all in one direction, gives no fix", () => {
  expect(dop(around(30, 3)).pdop).toBe(Infinity);
  expect(
    dop([
      [0, 0, 1],
      [0, 0, 1],
      [0, 0, 1],
      [0, 0, 1],
    ]).pdop,
  ).toBe(Infinity);
});

test("satellites bunched high in the sky are worse than spread low", () => {
  const spread = dop([[0, 0, 1], ...around(15, 6)]).pdop,
    bunched = dop([[0, 0, 1], ...around(70, 6)]).pdop;
  expect(spread).toBeLessThan(2);
  expect(bunched).toBeGreaterThan(spread * 2);
});
