import { expect, test } from "vitest";
import { extremes, parsePgm, sample } from "./geoid.ts";

// A small file in GeographicLib's layout: 720 columns (half a degree), 361 rows, value = row.
function pgm(width: number, height: number, value: (row: number, col: number) => number) {
  const head = new TextEncoder().encode(
    `P5\n# Geoid file\n# Offset -108\n# Scale 0.003\n${width} ${height}\n65535\n`,
  );
  const out = new Uint8Array(head.length + width * height * 2);
  out.set(head);
  for (let r = 0; r < height; r++)
    for (let c = 0; c < width; c++) {
      const v = value(r, c),
        k = head.length + 2 * (r * width + c);
      out[k] = v >> 8;
      out[k + 1] = v & 255;
    }
  return out;
}

test("reads the header and the big-endian values", () => {
  const p = parsePgm(pgm(720, 361, (r, c) => r * 100 + (c % 7)));
  expect([p.width, p.height, p.offset, p.scale]).toEqual([720, 361, -108, 0.003]);
  expect(p.data[0]).toBe(0);
  expect(p.data[720 * 2 + 3]).toBe(203);
});

test("samples one point per degree in decimetres", () => {
  // 36000 raw is −108 + 108 = 0 m; each row 1 cm higher.
  const p = parsePgm(pgm(720, 361, (r) => 36000 + (r * 10) / 3));
  const g = sample(p);
  expect([g.rows, g.columns]).toEqual([181, 360]);
  expect(g.values[0]).toBe(0);
  // Row 90 of the sample (the equator) is row 180 of the file: 180 × 1 cm = 1.8 m.
  expect(g.values[90 * 360 + 5]).toBe(18);
});

test("finds the highest and lowest point", () => {
  const p = parsePgm(
    pgm(720, 361, (r, c) =>
      r === 100 && c === 300 ? 60000 : r === 250 && c === 10 ? 1000 : 36000,
    ),
  );
  const { high, low } = extremes(p);
  expect(high).toEqual([150, 40, 72]);
  expect(low).toEqual([5, -35, -105]);
});
