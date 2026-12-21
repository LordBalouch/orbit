/* The geoid on level 1 («Potetjorda»): how far the sea would stand above or below the smooth
   ellipsoid if it lay still and followed gravity alone, from the Earth Gravitational Model 2008
   (EGM2008, US National Geospatial-Intelligence Agency, public domain), as GeographicLib packs it
   on a 5-minute grid.

     node pipeline/geoid.ts fetch | build

   It does not change, so this is run by hand. Writes public/data/earth/geoid.bin: one point per
   degree, rows from 90° N to 90° S (181) and in each row longitudes 0°, 1°, … 359° E (360), as
   16-bit signed integers (little-endian) in decimetres; and public/data/earth/geoid.json with
   the grid, the highest and lowest point (from the full 5-minute grid) and the source. */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { OUT, RAW } from "./earth.ts";
import { ensureDir, round, writeJson } from "./shared/files.ts";
import { getBytes } from "./shared/http.ts";

const URL =
  "https://downloads.sourceforge.net/project/geographiclib/geoids-distrib/egm2008-5.tar.bz2";

interface Pgm {
  width: number;
  height: number;
  offset: number;
  scale: number;
  /** The raw 16-bit values, rows from 90° N, columns from 0° E. */
  data: Uint16Array;
}

/** A GeographicLib geoid file: a 16-bit PGM with the offset and scale in its comments. */
export function parsePgm(bytes: Uint8Array): Pgm {
  let pos = 0;
  const line = () => {
    const end = bytes.indexOf(10, pos);
    const text = new TextDecoder().decode(bytes.subarray(pos, end));
    pos = end + 1;
    return text;
  };
  if (line() !== "P5") throw new Error("ikke en P5-fil");
  let offset = Number.NaN,
    scale = Number.NaN,
    size = "";
  for (;;) {
    const l = line();
    if (l.startsWith("#")) {
      const [, key, value] = l.split(/\s+/);
      if (key === "Offset") offset = Number(value);
      if (key === "Scale") scale = Number(value);
    } else {
      size = l;
      break;
    }
  }
  const [width, height] = size.trim().split(/\s+/).map(Number);
  if (Number(line()) !== 65535) throw new Error("ventet 16 bit");
  if (!(width > 0 && height > 0 && Number.isFinite(offset) && Number.isFinite(scale)))
    throw new Error("mangler størrelse, offset eller skala");
  const data = new Uint16Array(width * height);
  for (let k = 0; k < data.length; k++)
    data[k] = (bytes[pos + 2 * k] << 8) | bytes[pos + 2 * k + 1];
  return { width, height, offset, scale, data };
}

/** The geoid height in metres at a grid point of the file. */
const heightAt = (p: Pgm, row: number, col: number) =>
  p.offset + p.scale * p.data[row * p.width + col];

/** One point per `step` degrees (rows from the north pole, columns from 0° E), in decimetres. */
export function sample(p: Pgm, step = 1) {
  const per = p.width / 360; // file points per degree
  const rows = Math.round(180 / step) + 1,
    columns = Math.round(360 / step);
  const out = new Int16Array(rows * columns);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < columns; c++)
      out[r * columns + c] = Math.round(
        heightAt(p, Math.round(r * step * per), Math.round(c * step * per)) * 10,
      );
  return { rows, columns, step, values: out };
}

/** The highest and lowest point of the whole file: [lon (−180…180), lat, metres]. */
export function extremes(p: Pgm) {
  let lo = 0,
    hi = 0;
  for (let k = 1; k < p.data.length; k++) {
    if (p.data[k] < p.data[lo]) lo = k;
    if (p.data[k] > p.data[hi]) hi = k;
  }
  const at = (k: number) => {
    const row = Math.floor(k / p.width),
      col = k % p.width,
      lon = (col * 360) / p.width;
    return [
      round(lon > 180 ? lon - 360 : lon, 2),
      round(90 - (row * 180) / (p.height - 1), 2),
      round(heightAt(p, row, col), 1),
    ];
  };
  return { high: at(hi), low: at(lo) };
}

if (import.meta.main) {
  const what = process.argv[2];
  if (what === "fetch") {
    ensureDir(RAW);
    writeFileSync(`${RAW}egm2008-5.tar.bz2`, await getBytes(URL));
    execFileSync("tar", ["-xjf", `${RAW}egm2008-5.tar.bz2`, "-C", RAW]);
  } else if (what === "build") {
    const p = parsePgm(new Uint8Array(readFileSync(`${RAW}geoids/egm2008-5.pgm`)));
    const g = sample(p);
    writeFileSync(`${OUT}geoid.bin`, new Uint8Array(g.values.buffer));
    const { high, low } = extremes(p);
    writeJson(`${OUT}geoid.json`, {
      rows: g.rows,
      columns: g.columns,
      step: g.step,
      lat0: 90,
      lon0: 0,
      unit: 0.1,
      high,
      low,
      source: "EGM2008 (NGA), 5-minute grid from GeographicLib",
    });
    console.log(
      `geoiden: ${g.rows}×${g.columns}, høyest ${high.join(" ")}, lavest ${low.join(" ")}`,
    );
  } else throw new Error("bruk: node pipeline/geoid.ts fetch | build");
}
