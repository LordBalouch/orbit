/* The daily level 1 jobs: yesterday's picture of the Earth, the sea, the weather and the close
   calls in orbit. */

import { existsSync, mkdtempSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { approaches, daysLeft, decaying, nameOf } from "./encounters.ts";
import * as Sea from "./sea.ts";
import * as Weather from "./weather.ts";
import { fetchYesterday, url } from "./yesterday.ts";

const scratch = () => `${mkdtempSync(`${tmpdir()}/orbit-`)}/`;

// ---------- yesterday's picture ----------

test("the picture asks for the whole Earth on one day", () => {
  const q = new URL(url("LAYER", "2026-12-15")).searchParams;
  expect([q.get("BBOX"), q.get("TIME"), q.get("WIDTH"), q.get("HEIGHT")]).toEqual([
    "-90,-180,90,180",
    "2026-12-15",
    "2048",
    "1024",
  ]);
});

const jpeg = (size: number) => {
  const data = new Uint8Array(size).fill(0x78);
  data.set([0xff, 0xd8]);
  return data;
};

test("an empty day is refused, and the one before taken", async () => {
  const dir = scratch();
  const full = jpeg(300_000);
  // Yesterday is not processed yet (a tiny image); the day before is complete.
  const get = (u: string) => Promise.resolve(u.includes("2026-12-14") ? full : jpeg(12_000));
  const meta = await fetchYesterday({
    today: "2026-12-16",
    get,
    image: `${dir}yesterday.jpg`,
    meta: `${dir}yesterday.json`,
  });
  expect([meta.date, meta.satellite]).toEqual(["2026-12-14", "NOAA-20"]);
  expect(new Uint8Array(readFileSync(`${dir}yesterday.jpg`))).toEqual(full);
});

test("no picture is written when no day is complete", async () => {
  const dir = scratch();
  const run = fetchYesterday({
    today: "2026-12-16",
    get: () => Promise.resolve(new Uint8Array(0)),
    image: `${dir}yesterday.jpg`,
    meta: `${dir}yesterday.json`,
  });
  await expect(run).rejects.toThrow("Fikk ikke noe bilde");
  expect(existsSync(`${dir}yesterday.jpg`)).toBe(false);
});

// ---------- the sea ----------

const DAY = "2026-12-16T12:00:00Z";
const cell = (r: number, c: number) => `${r} ${c}`;

/** A whole 0.5 degree grid: 10 °C sea, +0.5 from normal, no ice, except as asked. */
function seaCsv({
  skip = "",
  land = new Set<string>(),
  ice = new Map<string, number>(),
} = {}): string {
  const rows: string[] = [];
  for (let r = 0; r < Sea.FETCH_ROWS; r++) {
    const lat = Math.round((Sea.LAT0 - r * Sea.STEP) * 1000) / 1000;
    for (let c = 0; c < Sea.FETCH_COLS; c++) {
      const k = cell(r, c);
      if (k === skip) continue;
      const lon = Math.round((Sea.LON0 + c * Sea.STEP) * 1000) / 1000;
      if (land.has(k)) rows.push(`${DAY},${lat},${lon},NaN,NaN,NaN`);
      else if (ice.has(k)) rows.push(`${DAY},${lat},${lon},-1.8,NaN,${ice.get(k)}`);
      else rows.push(`${DAY},${lat},${lon},10.0,0.5,NaN`);
    }
  }
  return rows.join("\n");
}

test("the sea query asks for the last day, every tenth point", () => {
  const q = Sea.query("https://x/erddap/griddap/dhw_5km");
  expect(q.startsWith("https://x/erddap/griddap/dhw_5km.csv0?CRW_SST")).toBe(true);
  const selection = "[(last)][(89.975):10:(-89.975)][(-179.975):10:(179.975)]";
  expect(decodeURIComponent(q).split(selection)).toHaveLength(4);
});

test("the whole grid is packed into three layers", () => {
  const [data, stats] = Sea.pack(seaCsv({ land: new Set([cell(0, 0)]) }));
  const n = Sea.NLAT * Sea.NLON;
  expect(data).toHaveLength(3 * n);
  expect([data[0], data[n], data[2 * n]]).toEqual([255, 0x80, 255]); // land at the first point
  expect(data[1]).toBe(12 * 7); // 10 °C sea
  expect(data[n + 1]).toBe(5); // +0.5 °C
  expect([stats.day, stats.meanC, stats.anomalyC]).toEqual(["2026-12-16", 10, 0.5]);
  expect([stats.iceNorthMkm2, stats.iceSouthMkm2]).toEqual([0, 0]);
});

test("sea ice counts from fifteen per cent", () => {
  // Two points near the North Pole: one with 80 % ice, one with 10 % (does not count).
  const ice = new Map([
    [cell(2, 0), 0.8],
    [cell(2, 1), 0.1],
  ]);
  const [, stats] = Sea.pack(seaCsv({ ice }));
  const area = ((6371 * 0.5 * Math.PI) / 180) ** 2 * 0.017; // cos(89°) ≈ 0.017
  expect(Math.abs(stats.iceNorthMkm2 - area / 1e6)).toBeLessThan(0.01);
  expect(stats.iceSouthMkm2).toBe(0);
});

test("a missing point of the sea writes nothing", () => {
  expect(() => Sea.pack(seaCsv({ skip: cell(100, 100) }))).toThrow("punkter");
});

// ---------- the weather ----------

const T0 = Date.UTC(2026, 11, 16, 18);

function weatherCsv({ skip = "", nan = "" } = {}): string {
  const rows: string[] = [];
  for (let k = 0; k < Weather.STEPS; k++) {
    const t = `${new Date(T0 + k * 3 * 3600e3).toISOString().slice(0, 19)}Z`;
    for (let r = 0; r < Weather.NLAT; r++)
      for (let c = 0; c < Weather.NLON; c++) {
        const key = `${k} ${r} ${c}`;
        if (key === skip) continue;
        const u = key === nan ? "NaN" : "-3.2";
        rows.push(`${t},${90 - r * Weather.DEG},${c * Weather.DEG},${u},10.4,253.4,0.0004`);
      }
  }
  return rows.join("\n");
}

test("the weather starts at a three-hour step", () => {
  expect(new Date(Weather.floor3h(Date.UTC(2026, 0, 1, 20, 48, 3))).getUTCHours()).toBe(18);
  expect(new Date(Weather.floor3h(Date.UTC(2026, 0, 1, 0, 5))).getUTCHours()).toBe(0);
});

test("the weather query asks for a day, every third point", () => {
  const q = Weather.query("https://x/erddap/griddap/gfs", T0);
  expect(q.startsWith("https://x/erddap/griddap/gfs.csv0?ugrd10m")).toBe(true);
  expect(q).toContain("2026-12-16T18%3A00%3A00Z");
  expect(q).toContain("2026-12-17T18%3A00%3A00Z");
  // stride 3 on lat and lon for all four variables
  expect(q.split("%3A3%3A").length - 1).toBeGreaterThanOrEqual(8);
});

test("the weather layers", () => {
  const [data, times] = Weather.pack(weatherCsv(), T0);
  const n = Weather.NLAT * Weather.NLON;
  expect([data.length, times.length]).toEqual([Weather.STEPS * 4 * n, Weather.STEPS]);
  const last = (Weather.STEPS - 1) * 4 * n;
  expect(data[last]).toBe(-6 & 0xff); // -3.2 m/s in half metres per second
  expect(data[last + n]).toBe(21); // 10.4 m/s
  expect(data[last + 2 * n]).toBe(-20 & 0xff); // 253.4 K is -19.75 C
  expect(data[last + 3 * n]).toBe(48); // 0.0004 kg/m2/s = 1.44 mm/h, 40 * 1.2
});

test("the weather refuses holes and missing values", () => {
  expect(() => Weather.pack(weatherCsv({ skip: "3 10 10" }), T0)).toThrow("punktene");
  expect(() => Weather.pack(weatherCsv({ nan: "0 0 0" }), T0)).toThrow("mangler");
  expect(() => Weather.pack(weatherCsv(), T0 + 3 * 3600e3)).toThrow("første");
});

test("the weather falls back to the second server, and is written", async () => {
  const dir = scratch();
  const good = weatherCsv();
  const get = (u: string) =>
    u.includes("pacioos") ? Promise.reject(new Error("nede")) : Promise.resolve(good);
  const meta = await Weather.fetchWeather({ now: T0 + 48 * 60e3, get, dir });
  expect(meta.source.startsWith("NOAA")).toBe(true);
  expect(meta.from).toBe("2026-12-16T18:00:00Z");
  expect(statSync(`${dir}weather.bin`).size).toBe(Weather.STEPS * 4 * Weather.NLAT * Weather.NLON);
});

// ---------- close calls ----------

const NOW = Date.UTC(2026, 11, 18, 12);

const pass = (
  a: number,
  b: number,
  t: string,
  km: number,
  kms: number,
  { p = "1.0E-03", n1 = "SAT A [+]", n2 = "SAT B [-]" } = {},
) => ({
  NORAD_CAT_ID_1: String(a),
  OBJECT_NAME_1: n1,
  NORAD_CAT_ID_2: String(b),
  OBJECT_NAME_2: n2,
  TCA: t,
  TCA_RANGE: String(km),
  TCA_RELATIVE_SPEED: String(kms),
  MAX_PROB: p,
});

test("the name loses the status", () => {
  expect(nameOf("ISS (ZARYA) [+]")).toBe("ISS (ZARYA)");
  expect(nameOf("STARLINK-1333 [P]")).toBe("STARLINK-1333");
  expect(nameOf("CZ-2C DEB")).toBe("CZ-2C DEB");
});

test("approaches keep crossings still to come, and stop at 1 km", () => {
  const rows = [
    pass(1, 2, "2026-12-17 10:00:00.000", 0.005, 10), // already past
    pass(3, 4, "2026-12-20 10:00:00.000", 0.01, 0.2), // side by side, not a crossing
    pass(5, 6, "2026-12-20 10:00:00.250", 0.02, 14.5, { n1: "STARLINK-1 [+]" }),
    pass(6, 5, "2026-12-21 10:00:00.000", 0.3, 9), // the same pair again
    pass(7, 8, "2026-12-22 10:00:00.000", 0.9, 7),
    pass(9, 10, "2026-12-22 10:00:00.000", 1.2, 7), // past 1 km: the list stops here
    pass(11, 12, "2026-12-22 10:00:00.000", 0.1, 7),
  ];
  const got = approaches(rows, NOW, new Set([5, 8]));
  expect(got.encounters.map((m) => [m.a.norad, m.b.norad])).toEqual([
    [5, 6],
    [7, 8],
  ]);
  const [first] = got.encounters;
  expect(first.time).toBe("2026-12-20T10:00:00.250Z");
  expect(first.a).toEqual({ norad: 5, name: "STARLINK-1", onMap: true });
  expect(first.b.onMap).toBe(false);
  expect([first.km, first.kms, first.probability]).toEqual([0.02, 14.5, 1e-3]);
  expect([got.under1km, got.under100m, got.withStarlink]).toEqual([3, 1, 1]);
});

test("a low, fast-sinking orbit comes down soon", () => {
  const epoch = NOW - 6 * 3600e3;
  const low = daysLeft(16.3, 0.0005, 0.02, epoch, NOW)!;
  const high = daysLeft(15.5, 0.0005, 0.0002, epoch, NOW)!;
  expect(low[0]).toBeLessThan(200);
  expect(low[2]).toBeLessThan(3);
  expect(high[0]).toBeGreaterThan(300);
  expect(high[2]).toBeGreaterThan(30);
  expect(daysLeft(15.5, 0.0005, -0.0001, epoch, NOW)).toBeNull();
});

test("what is falling is sorted by days, and marked when the page has it", () => {
  const text = [
    "OBJECT_NAME,OBJECT_ID,EPOCH,MEAN_MOTION,ECCENTRICITY,MEAN_MOTION_DOT,NORAD_CAT_ID",
    "SLOW,2020-001A,2026-12-18T06:00:00.000000,15.6,.0004,.0005,100",
    "FAST,2021-002B,2026-12-18T06:00:00.000000,16.3,.0004,.02,200",
    "RISING,2022-003C,2026-12-18T06:00:00.000000,15.6,.0004,-.0001,300",
  ].join("\n");
  const got = decaying(text, NOW, new Set([200]));
  expect(got.map((o) => o.name)).toEqual(["FAST", "SLOW"]);
  expect([got[0].onMap, got[0].cospar]).toEqual([true, "2021-002B"]);
});
