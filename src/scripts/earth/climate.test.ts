import { expect, test } from "vitest";
import { climateCell, type ClimateFile } from "./climate.ts";

const f = { rows: 45, columns: 90, lat0: 89, lon0: 1, step: 4 } as ClimateFile;

test("the cell of a place on the 4° grid", () => {
  expect(climateCell(f, 1, 89)).toBe(0);
  expect(climateCell(f, 5, 89)).toBe(1);
  expect(climateCell(f, 1, 85)).toBe(90);
  // Oslo (10.75° E, 59.9° N): row (89 − 59.9) / 4 ≈ 7, column (10.75 − 1) / 4 ≈ 2.
  expect(climateCell(f, 10.75, 59.9)).toBe(7 * 90 + 2);
});

test("west longitudes wrap round and the poles stay in the grid", () => {
  // −3° is 357° E, the last column.
  expect(climateCell(f, -3, 89)).toBe(89);
  expect(climateCell(f, 0, -89)).toBe(44 * 90);
  expect(climateCell(f, 0, 90)).toBe(0);
});
