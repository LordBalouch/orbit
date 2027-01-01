/* The Earth's transit zone, for the theme «Life in space»: the stars in the star map (level 3)
   from which the Earth can be seen passing in front of the Sun. From there the Earth's orbit is
   seen edge on, so the star lies within 0.264° of the plane of the Earth's orbit (the Sun's
   radius seen from 1 AU; Kaltenegger and Pepper 2020). Reads public/data/stars/ and writes a
   small file with the count, the stars by distance and the named stars and planet hosts.

    node pipeline/life.ts      # to public/data/life/transit.json

Run again after the stars are rebuilt. */

import { readFileSync } from "node:fs";
import type { Exoplanets, StarMeta, StarName } from "../src/scripts/stars/data.ts";
import { ensureDir, round, writeJson } from "./shared/files.ts";
import { DATA_DIR } from "./shared/paths.ts";

const OUT_DIR = `${DATA_DIR}life/`;
/** The Sun's radius seen from 1 AU, in degrees. */
const ZONE_DEGREES = 0.264;
const OBLIQUITY = (23.4392911 * Math.PI) / 180;
const LIGHT_YEARS_PER_PARSEC = 3.26156;

/** Galactic to equatorial (ICRS): the transpose of the standard matrix from ICRS to galactic. */
const GAL_TO_ICRS = [
  [-0.0548755604162154, 0.4941094278755837, -0.8676661490190047],
  [-0.873437090234885, -0.4448296299600112, -0.1980763734312015],
  [-0.4838350155487132, 0.746982244497219, 0.4559837761750669],
];

/** Ecliptic longitude and latitude (degrees) of a point in galactic x, y, z. */
export function eclipticOf(x: number, y: number, z: number): [longitude: number, latitude: number] {
  const [ex, ey, ez] = GAL_TO_ICRS.map((row) => row[0] * x + row[1] * y + row[2] * z);
  const ye = ey * Math.cos(OBLIQUITY) + ez * Math.sin(OBLIQUITY);
  const ze = -ey * Math.sin(OBLIQUITY) + ez * Math.cos(OBLIQUITY);
  const r = Math.hypot(ex, ye, ze);
  const lon = (Math.atan2(ye, ex) * 180) / Math.PI;
  return [(lon + 360) % 360, (Math.asin(ze / r) * 180) / Math.PI];
}

function build(): void {
  const dir = `${DATA_DIR}stars/`;
  const meta = JSON.parse(readFileSync(`${dir}meta.json`, "utf8")) as StarMeta;
  const names = JSON.parse(readFileSync(`${dir}names.json`, "utf8")) as StarName[];
  const bin = readFileSync(`${dir}stars.bin`);
  const view = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const { position, flags } = meta.layout;
  const nameOf = new Map(names.map(([k, name]) => [k, name]));

  const stars: [lightYears: number, longitude: number, latitude: number, host: number][] = [];
  const named: { name: string; ly: number }[] = [];
  let inSample = 0;
  for (let k = 0; k < meta.n; k++) {
    const f = view.getUint8(flags.offset + k);
    if (f & meta.flags.outside) continue;
    inSample++;
    const at = position.offset + k * 12;
    const x = view.getFloat32(at, true);
    const y = view.getFloat32(at + 4, true);
    const z = view.getFloat32(at + 8, true);
    const [lon, lat] = eclipticOf(x, y, z);
    if (Math.abs(lat) > 1.2) continue;
    const ly = Math.hypot(x, y, z) * LIGHT_YEARS_PER_PARSEC;
    const host = f & meta.flags.host ? 1 : 0;
    stars.push([round(ly, 1), round(lon, 2), round(lat, 3), host]);
    const name = nameOf.get(k);
    if (Math.abs(lat) <= ZONE_DEGREES && name) named.push({ name, ly: round(ly, 1) });
  }
  const zone = stars.filter((s) => Math.abs(s[2]) <= ZONE_DEGREES);
  // Every known planet system in the zone, near or far, from the exoplanet file.
  const exo = JSON.parse(readFileSync(`${dir}exoplanets.json`, "utf8")) as Exoplanets;
  const count = new Map<number, number>();
  for (const s of exo.planets.system) count.set(s, (count.get(s) ?? 0) + 1);
  const systems: { name: string; ly: number; planets: number }[] = [];
  exo.systems.name.forEach((name, k) => {
    const [x, y, z] = [exo.systems.x[k], exo.systems.y[k], exo.systems.z[k]];
    if (x === null || y === null || z === null) return;
    if (Math.abs(eclipticOf(x, y, z)[1]) > ZONE_DEGREES) return;
    const ly = Math.hypot(x, y, z) * LIGHT_YEARS_PER_PARSEC;
    systems.push({
      name: exo.systems.iau[k] ?? name,
      ly: round(ly, 1),
      planets: count.get(k) ?? 0,
    });
  });
  ensureDir(OUT_DIR);
  writeJson(`${OUT_DIR}transit.json`, {
    starsFetched: meta.starsFetched,
    inSample,
    inZone: zone.length,
    zoneDegrees: ZONE_DEGREES,
    named: named.filter((n) => n.name).sort((a, b) => a.ly - b.ly),
    systems: systems.sort((a, b) => a.ly - b.ly),
    /** Stars within 1.2° of the plane: light years, ecliptic longitude and latitude, has planets. */
    near: stars,
  });
  console.log(
    `${zone.length} of ${inSample} stars in the transit zone, ${systems.length} planet systems`,
  );
}

if (import.meta.url === `file://${process.argv[1]}`) build();
