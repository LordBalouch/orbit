/* The Earth as it looked yesterday: one global true-colour picture from the VIIRS instrument on
   NOAA-20 (or Suomi NPP), from NASA's Global Imagery Browse Services (GIBS), for the globe on
   level 1. Free, no key, and new every day.

     node pipeline/yesterday.ts   # to public/img/earth/yesterday.jpg and data/earth/yesterday.json

   A day is complete only once the satellites have flown over the whole Earth, so this asks for
   yesterday (UTC), then the day before. A day not yet processed comes back as an almost empty
   image of a few kB; that is refused. The picture also has the night side of that day black
   (the polar night in winter), which the page fills in with another picture. */

import { dirname } from "node:path";
import { writeFileSync } from "node:fs";
import { OUT } from "./earth.ts";
import { ensureDir, writeJson } from "./shared/files.ts";
import { getBytes } from "./shared/http.ts";
import { ROOT } from "./shared/paths.ts";

export const IMAGE = `${ROOT}public/img/earth/yesterday.jpg`;
export const META = `${OUT}yesterday.json`;
const WMS = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi";
const LAYERS = [
  ["VIIRS_NOAA20_CorrectedReflectance_TrueColor", "NOAA-20"],
  ["VIIRS_SNPP_CorrectedReflectance_TrueColor", "Suomi NPP"],
] as const;
const MIN_BYTES = 200_000; // a full day is about 500 kB; an empty one about 12 kB

export function url(layer: string, day: string, width = 2048): string {
  const query = new URLSearchParams({
    SERVICE: "WMS",
    REQUEST: "GetMap",
    VERSION: "1.3.0",
    LAYERS: layer,
    CRS: "EPSG:4326",
    BBOX: "-90,-180,90,180",
    WIDTH: String(width),
    HEIGHT: String(width / 2),
    FORMAT: "image/jpeg",
    TIME: day,
  });
  return `${WMS}?${query}`;
}

export interface Yesterday {
  date: string;
  satellite: string;
  layer: string;
}

const dayBefore = (today: string, back: number) =>
  new Date(Date.parse(`${today}T00:00:00Z`) - back * 864e5).toISOString().slice(0, 10);

/** The newest complete day of the last three, written to `image` and `meta`. */
export async function fetchYesterday({
  today = new Date().toISOString().slice(0, 10),
  get = (u: string) => getBytes(u, { timeoutSeconds: 180 }),
  image = IMAGE,
  meta = META,
}: {
  today?: string;
  get?: (url: string) => Promise<Uint8Array>;
  image?: string;
  meta?: string;
} = {}): Promise<Yesterday> {
  const errors: string[] = [];
  for (const back of [1, 2, 3]) {
    const day = dayBefore(today, back);
    for (const [layer, satellite] of LAYERS) {
      let data: Uint8Array;
      try {
        data = await get(url(layer, day));
      } catch (error) {
        errors.push(`${day} ${satellite}: ${(error as Error).message}`);
        continue;
      }
      if (data.length < MIN_BYTES || data[0] !== 0xff || data[1] !== 0xd8) {
        errors.push(`${day} ${satellite}: bare ${data.length} byte`);
        continue;
      }
      ensureDir(`${dirname(image)}/`);
      writeFileSync(image, data);
      const facts = { date: day, satellite, layer };
      writeJson(meta, facts);
      console.log(`Jorda ${day} fra ${satellite}: ${Math.trunc(data.length / 1000)} kB`);
      return facts;
    }
  }
  throw new Error(`Fikk ikke noe bilde av jorda: ${errors.join("; ")}`);
}

if (import.meta.main) await fetchYesterday();
