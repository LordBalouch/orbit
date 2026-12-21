import { expect, test } from "vitest";
import { csvColumns, globalMean, parseDods, yearMean } from "./climate.ts";

test("reads the first array after «Data:» in a binary DAP answer", () => {
  const head = new TextEncoder().encode("Dataset {\n  Float32 air[time = 3];\n} x;\nData:\n");
  const body = new DataView(new ArrayBuffer(8 + 12 + 8));
  body.setUint32(0, 3);
  body.setUint32(4, 3);
  [1.5, -2.25, 9999].forEach((v, k) => body.setFloat32(8 + 4 * k, v));
  const bytes = new Uint8Array(head.length + body.byteLength);
  bytes.set(head);
  bytes.set(new Uint8Array(body.buffer), head.length);
  expect(Array.from(parseDods(bytes))).toEqual([1.5, -2.25, 9999]);
});

test("a year is the mean of its months, in tenths; too few months is missing", () => {
  // Two cells: the first has all twelve months, the second only five.
  const m = new Float32Array(24);
  for (let k = 0; k < 12; k++) {
    m[k * 2] = k < 6 ? 1 : 2;
    m[k * 2 + 1] = k < 5 ? 3 : 9999;
  }
  expect(Array.from(yearMean(m, 2))).toEqual([15, -128]);
});

test("the global mean weights the cells by their area and skips the missing", () => {
  // Two rows of one column: at the equator (+1.0 °C) and at 60° (−1.0 °C), weights 1 and ½.
  const g = new Int8Array([10, -10, -128]);
  expect(globalMean(g, 0, 60, 1)).toBeCloseTo(1 / 3, 2);
});

test("reads the columns of a small CSV", () => {
  const text = "# comment\nyear,mean,unc\n1959,315.98,0.12\n1960,316.91,0.12\n";
  expect(csvColumns(text, [0, 1])).toEqual([
    [1959, 315.98],
    [1960, 316.91],
  ]);
  const ice =
    "year, mo,source_dataset, region, extent,   area\n1979,  9,    NSIDC-0051,      N,   7.05,   4.58\n";
  expect(csvColumns(ice, [0, 4])).toEqual([[1979, 7.05]]);
});
