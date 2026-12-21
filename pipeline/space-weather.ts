/* The Sun for level 2: the coronal mass ejections of the last month, with where NASA's model
   says they arrive, and today's picture of the visible surface with its sunspots.

    node pipeline/space-weather.ts      # to public/data/space-weather.json and public/img/sun/hmi.jpg

The ejections are from DONKI, the space weather database at NASA's Community Coordinated
Modeling Center, through api.nasa.gov (NASA_API_KEY if set, else the open DEMO_KEY, which allows
a few calls an hour: this is one a day). For each, the most accurate analysis: speed, direction
(Stonyhurst: longitude from the Sun–Earth line, positive west, which is the way the Earth goes)
and half-width, and the WSA-ENLIL model's arrivals at Earth, the planets and the spacecraft.

The picture is SDO's HMI intensitygram, the Sun in visible light; the page lays it on the side
of the Sun that faces the Earth. SDO does not let other sites read its pictures from a script,
so a copy is kept with the page. */

import { mkdirSync, writeFileSync } from "node:fs";

import type { Cme, SpaceWeatherFile } from "../src/scripts/solar-system/data.ts";
import { writeJson } from "./shared/files.ts";
import { getBytes, getText } from "./shared/http.ts";
import { DATA_DIR, ROOT } from "./shared/paths.ts";

const OUT = `${DATA_DIR}space-weather.json`;
const IMG_DIR = `${ROOT}public/img/sun/`;
const HMI = "https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_HMIIC.jpg";
const DAYS = 30;

interface Analysis {
  isMostAccurate: boolean;
  speed: number | null;
  halfAngle: number | null;
  latitude: number | null;
  longitude: number | null;
  time21_5?: string;
  enlilList?:
    | {
        estimatedShockArrivalTime: string | null;
        isEarthGB: boolean | null;
        impactList: { location: string; arrivalTime: string; isGlancingBlow: boolean }[] | null;
      }[]
    | null;
}
interface DonkiCme {
  activityID: string;
  startTime: string;
  sourceLocation: string;
  note?: string;
  cmeAnalyses: Analysis[] | null;
}

const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const iso = (t: string) => (t.endsWith("Z") ? t : `${t}Z`).replace(/(T\d\d:\d\d)Z$/, "$1:00Z");

/** The ejections with a direction and a speed, oldest first. */
export function ejections(rows: readonly DonkiCme[]): Cme[] {
  const out: Cme[] = [];
  for (const c of rows) {
    const a =
      c.cmeAnalyses?.find((x) => x.isMostAccurate) ?? c.cmeAnalyses?.[c.cmeAnalyses.length - 1];
    if (!a || a.speed === null || a.longitude === null || a.halfAngle === null) continue;
    // The newest model run, if any: arrival at Earth and elsewhere.
    const run = a.enlilList?.[a.enlilList.length - 1];
    const impacts = new Map<string, string>();
    for (const i of run?.impactList ?? []) impacts.set(i.location, iso(i.arrivalTime));
    out.push({
      start: iso(c.startTime),
      speed: Math.round(a.speed),
      half: a.halfAngle,
      lat: a.latitude ?? 0,
      lon: a.longitude,
      source: c.sourceLocation || null,
      earth: run?.estimatedShockArrivalTime ? iso(run.estimatedShockArrivalTime) : null,
      glancing: Boolean(run?.isEarthGB),
      impacts: [...impacts.entries()].sort((x, y) => (x[1] < y[1] ? -1 : 1)),
    });
  }
  return out.sort((x, y) => (x.start < y.start ? -1 : 1));
}

export async function fetchSpaceWeather(now = new Date()): Promise<SpaceWeatherFile> {
  const key = process.env.NASA_API_KEY || "DEMO_KEY";
  const url = `https://api.nasa.gov/DONKI/CME?startDate=${day(now.getTime() - DAYS * 864e5)}&endDate=${day(now.getTime())}&api_key=${key}`;
  const cmes = ejections(JSON.parse(await getText(url, { timeoutSeconds: 120 })) as DonkiCme[]);
  let hmi: string | null = null;
  try {
    const bytes = await getBytes(HMI, { timeoutSeconds: 60 });
    mkdirSync(IMG_DIR, { recursive: true });
    writeFileSync(`${IMG_DIR}hmi.jpg`, bytes);
    hmi = `${now.toISOString().slice(0, 16)}Z`;
  } catch (error) {
    console.error(`SDO: ${(error as Error).message}; the picture in the repository is kept`);
  }
  return { fetched: `${now.toISOString().slice(0, 16)}Z`, hmi, cmes };
}

if (import.meta.main) {
  const data = await fetchSpaceWeather();
  // Without a new picture, keep the time of the one already there.
  if (!data.hmi) {
    try {
      const old = (await import(OUT, { with: { type: "json" } })) as { default: SpaceWeatherFile };
      data.hmi = old.default.hmi;
    } catch {
      // no earlier file
    }
  }
  writeJson(OUT, data);
  const toEarth = data.cmes.filter((c) => c.earth).length;
  console.error(
    `Space weather: ${data.cmes.length} ejections in ${DAYS} days, ${toEarth} towards Earth; picture ${data.hmi ?? "none"}`,
  );
}
