/* Level 1, daily: what is happening on the Earth that changes from day to day, kept with the
   site so the page does not have to ask NASA on every visit.
   - The natural events still open from the last 30 days (wildfires, volcanoes, storms and
     icebergs), from NASA's EONET.
   - The latest day of pictures of the whole Earth from NASA's EPIC camera on DSCOVR. The
     pictures themselves stay at NASA; this is the list of them.

     node pipeline/earth-now.ts   # to data/earth/events.json and data/earth/epic.json

   The page reads these first. If one is missing or more than two days old, it asks NASA itself,
   as before. */

import { OUT } from "./earth.ts";
import { ensureDir, writeJson } from "./shared/files.ts";
import { getText } from "./shared/http.ts";

export const EVENTS = `${OUT}events.json`;
export const EPIC = `${OUT}epic.json`;
export const EONET_URL = "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=30";
export const EPIC_URL = "https://epic.gsfc.nasa.gov/api/natural";
/** The kinds of event the page shows (the EONET category ids). */
export const EVENT_CATEGORIES = ["wildfires", "volcanoes", "severeStorms", "seaLakeIce"];

/** An open event from EONET, with only what the page uses. */
export interface EonetEvent {
  id: string;
  title: string;
  categories: { id: string }[];
  sources?: { url: string }[];
  geometry: {
    type: string;
    date: string;
    coordinates: number[];
    magnitudeValue: number | null;
    magnitudeUnit: string | null;
  }[];
}
/** One EPIC picture, as the API lists it, with only what the page uses. */
export interface EpicRow {
  date: string;
  image: string;
  centroid_coordinates: { lat: number; lon: number };
  dscovr_j2000_position?: { x: number; y: number; z: number };
}
export interface EventsFile {
  fetched: string;
  events: EonetEvent[];
}
export interface EpicFile {
  fetched: string;
  pictures: EpicRow[];
}

/** Keep the events the page shows, and of each only the fields it reads. */
export function trimEvents(events: readonly EonetEvent[]): EonetEvent[] {
  return events
    .filter((e) => EVENT_CATEGORIES.includes(e.categories[0]?.id))
    .map((e) => ({
      id: e.id,
      title: e.title,
      categories: [{ id: e.categories[0].id }],
      ...(e.sources?.[0]?.url ? { sources: [{ url: e.sources[0].url }] } : {}),
      geometry: e.geometry
        .filter((g) => g.type === "Point")
        .map((g) => ({
          type: g.type,
          date: g.date,
          coordinates: g.coordinates.map((x) => Math.round(x * 1000) / 1000),
          magnitudeValue: g.magnitudeValue ?? null,
          magnitudeUnit: g.magnitudeUnit ?? null,
        })),
    }))
    .filter((e) => e.geometry.length > 0);
}

export function trimPictures(rows: readonly EpicRow[]): EpicRow[] {
  return rows.map((r) => ({
    date: r.date,
    image: r.image,
    centroid_coordinates: { lat: r.centroid_coordinates.lat, lon: r.centroid_coordinates.lon },
    ...(r.dscovr_j2000_position
      ? {
          dscovr_j2000_position: {
            x: Math.round(r.dscovr_j2000_position.x),
            y: Math.round(r.dscovr_j2000_position.y),
            z: Math.round(r.dscovr_j2000_position.z),
          },
        }
      : {}),
  }));
}

type Get = (url: string) => Promise<string>;

export async function fetchEvents(
  get: Get = (u) => getText(u, { timeoutSeconds: 60 }),
  now = new Date(),
): Promise<EventsFile> {
  const { events } = JSON.parse(await get(EONET_URL)) as { events: EonetEvent[] };
  if (!Array.isArray(events)) throw new Error("EONET: no list of events");
  return { fetched: now.toISOString(), events: trimEvents(events) };
}

export async function fetchPictures(
  get: Get = (u) => getText(u, { timeoutSeconds: 60 }),
  now = new Date(),
): Promise<EpicFile> {
  const rows = JSON.parse(await get(EPIC_URL)) as EpicRow[];
  // An empty list would leave the page with nothing; then the old file stays.
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("EPIC: no pictures");
  return { fetched: now.toISOString(), pictures: trimPictures(rows) };
}

async function main(): Promise<void> {
  ensureDir(OUT);
  // Each is on its own: if one source is down, the other is still saved.
  let failed = 0;
  for (const [what, path, job] of [
    ["EONET", EVENTS, fetchEvents],
    ["EPIC", EPIC, fetchPictures],
  ] as const) {
    try {
      const file = await job();
      writeJson(path, file);
      const n = "events" in file ? file.events.length : file.pictures.length;
      console.log(`${what}: ${n} til ${path.slice(path.indexOf("public/"))}`);
    } catch (error) {
      failed++;
      console.error(`${what}: ${(error as Error).message}`);
    }
  }
  if (failed) process.exitCode = 1;
}

if (import.meta.main) await main();
