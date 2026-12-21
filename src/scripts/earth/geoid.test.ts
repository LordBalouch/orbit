import { expect, test } from "vitest";
import { geoidAt, type GeoidGrid } from "./geoid.ts";

// One point per degree; the value is the column (in decimetres) plus 1000 × the row.
const grid: GeoidGrid = {
  rows: 181,
  columns: 360,
  step: 1,
  lat0: 90,
  lon0: 0,
  unit: 0.1,
  high: [0, 0, 0],
  low: [0, 0, 0],
  source: "",
};
const values = new Int16Array(181 * 360);
for (let r = 0; r < 181; r++)
  for (let c = 0; c < 360; c++) values[r * 360 + c] = c + (r % 30) * 1000;

test("a grid point gives its own value", () => {
  expect(geoidAt(grid, values, 10, 90)).toBeCloseTo(1);
  expect(geoidAt(grid, values, 10, 89)).toBeCloseTo(101);
});

test("between points it blends", () => {
  expect(geoidAt(grid, values, 10.5, 90)).toBeCloseTo(1.05);
  expect(geoidAt(grid, values, 10, 89.5)).toBeCloseTo(51);
});

test("west longitudes and the seam at 0° wrap round", () => {
  expect(geoidAt(grid, values, -1, 90)).toBeCloseTo(35.9);
  // Between 359° and 0°: half of 35.9 and 0.
  expect(geoidAt(grid, values, -0.5, 90)).toBeCloseTo(17.95);
});

test("the south pole is the last row", () => {
  // Row 180: (180 % 30) = 0, so just the column.
  expect(geoidAt(grid, values, 20, -90)).toBeCloseTo(2);
});
