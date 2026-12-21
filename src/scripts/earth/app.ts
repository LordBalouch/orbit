/* What the parts of the Earth page share. main.ts builds one App and hands it to each part
   (modes/*, ui/*); a part reaches the others through it, at the time it runs, so the order the
   parts are made in does not matter for the calls between them. */

import type { OrbitScene } from "./scene.ts";
import type { Charts, Box } from "./charts.ts";
import type { Catalogue, EarthMeta, History, Launch } from "./data.ts";
import type { NowInfo } from "./worker.ts";
import type { EventKey, Observer } from "./words.ts";
import type { Mode } from "./links.ts";
import type { createFilters } from "./ui/filters.ts";
import type { createDossier } from "./ui/dossier.ts";
import type { createRide } from "./ui/ride.ts";
import type { createPlace } from "./ui/place.ts";
import type { createPointer } from "./ui/pointer.ts";
import type { createSearch } from "./ui/search.ts";
import type { createLayers } from "./ui/layers.ts";
import type { createHistory } from "./modes/history.ts";
import type { createCrash } from "./modes/crash.ts";
import type { createDebris } from "./modes/debris.ts";
import type { createConstellations } from "./modes/constellations.ts";
import type { createEncounters } from "./modes/encounters.ts";
import type { createEclipses } from "./modes/eclipses.ts";
import type { createNow } from "./modes/now.ts";
import type { createLight } from "./modes/light.ts";
import type { createNorway } from "./modes/norway.ts";
import type { createWeather } from "./modes/weather.ts";
import type { createPlates } from "./modes/plates.ts";
import type { createMagnetic } from "./modes/magnetic.ts";
import type { createGeoid } from "./modes/geoid.ts";
import type { createClimate } from "./modes/climate.ts";

/** What the page shows and which filters are on. */
export interface State {
  mode: Mode;
  hidden: Set<number>;
  owner: string | null;
  alt: [number, number] | null;
  box: Box | null;
  years: [number, number] | null;
  event: EventKey | null;
  selected: number;
  following: boolean;
  observer: Observer;
}

/** What the worker sends back (see worker.ts). */
export interface TickReply {
  type: "tick";
  t: number;
  pos: Float32Array;
  vel: Float32Array;
  gmst: number;
}
export interface Reply {
  type: string;
  i?: number;
  t?: number;
  pts?: Float32Array | null;
  now?: number;
  list?: unknown;
  info?: NowInfo | null;
}

/** Simulated time: real time times the warp, from the moment the warp was last changed. */
export interface Clock {
  base: number;
  perf: number;
  warp: number;
  /** The warp before pausing, to go back to. */
  before: number;
}

/** The worker's positions: the last ones, whether it is ready, and a hook for the next tick. */
export interface Ticks {
  last: TickReply | null;
  ready: boolean;
  /** True once the first positions have been drawn. */
  first: boolean;
  hook: ((m: TickReply) => void) | null;
}

type Part<F extends (app: App) => unknown> = ReturnType<F>;

export interface App {
  meta: EarthMeta;
  D: Catalogue;
  n: number;
  /** The objects that are not debris from the three events. */
  active: number[];
  owners: Record<string, string>;
  history: History;
  launches: Launch[];
  scene: OrbitScene;
  worker: Worker;
  /** Replies from the worker that someone waits for, by type. */
  pending: Record<string, (m: Reply) => void>;
  ticks: Ticks;
  clock: Clock;
  state: State;
  /** The side panel. */
  panel: HTMLElement;
  charts: Charts | null;

  simNow(): number;
  setWarp(w: number): void;
  backToNow(): void;
  setMode(mode: Mode): Promise<void>;
  /** Draws the side panel for the mode, when nothing is locked. */
  side(): void;
  /** The name to show for an object: Wikipedia's when there is one. */
  nice(i: number): string;
  setObserver(o: Observer): void;
  select(i: number, fly?: boolean): void;

  filters: Part<typeof createFilters>;
  dossier: Part<typeof createDossier>;
  ride: Part<typeof createRide>;
  place: Part<typeof createPlace>;
  pointer: Part<typeof createPointer>;
  search: Part<typeof createSearch>;
  layers: Part<typeof createLayers>;
  tm: Part<typeof createHistory>;
  crash: Part<typeof createCrash>;
  debris: Part<typeof createDebris>;
  fam: Part<typeof createConstellations>;
  meet: Part<typeof createEncounters>;
  ecl: Part<typeof createEclipses>;
  now: Part<typeof createNow>;
  light: Part<typeof createLight>;
  norway: Part<typeof createNorway>;
  wx: Part<typeof createWeather>;
  plates: Part<typeof createPlates>;
  magnetic: Part<typeof createMagnetic>;
  geoid: Part<typeof createGeoid>;
  climate: Part<typeof createClimate>;
}

export async function load<T>(name: string): Promise<T> {
  const r = await fetch(`data/earth/${name}.json`);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return r.json();
}
