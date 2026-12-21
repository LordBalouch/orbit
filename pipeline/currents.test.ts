import { CURRENT_GRID, WAVE_GRID, packCurrents, packWaves } from "./currents.ts";

function grid(g: typeof CURRENT_GRID, row: (lat: number, lon: number) => string) {
  const lines: string[] = [];
  for (let r = g.rows - 1; r >= 0; r--)
    for (let c = 0; c < g.columns; c++) lines.push(row(g.lat0 - r, g.lon0 + c));
  return lines.join("\n");
}

test("the currents are packed, and the equator left out", () => {
  const text = grid(
    CURRENT_GRID,
    (lat, lon) => `2026-12-02T00:00:00Z,${lat},${lon},${lat > 40 ? 0.5 : "NaN"},-0.1`,
  );
  const [data, stats] = packCurrents(text);
  const n = CURRENT_GRID.rows * CURRENT_GRID.columns;
  expect(data[0]).toBe(25);
  expect(data[n]).toBe(256 - 5);
  expect(data[n - 1]).toBe(0x80);
  expect(stats.day).toBe("2026-12-02");
  expect(stats.meanMs).toBeCloseTo(Math.hypot(0.5, 0.1), 2);
});

test("the waves are packed with their highest point", () => {
  const text = grid(
    WAVE_GRID,
    (lat, lon) =>
      `2026-12-21T09:00:00Z,0.0,${lat},${lon},${lat === 41.5 && lon === 306 ? 15.2 : 2},270,10`,
  );
  const [data, stats] = packWaves(text);
  const n = WAVE_GRID.rows * WAVE_GRID.columns;
  expect(data[0]).toBe(20);
  expect(data[n]).toBe(192);
  expect(data[2 * n]).toBe(40);
  expect(stats.highest).toEqual({ m: 15.2, lat: 41.5, lon: -54 });
  expect(stats.over4).toBeLessThan(0.001);
});

test("a missing point stops it", () => {
  expect(() => packWaves("2026-12-21T09:00:00Z,0.0,0,0,1,0,0")).toThrow(/ventet/);
});
