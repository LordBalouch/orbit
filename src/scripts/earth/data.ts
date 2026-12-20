/* ORBIT, level 1: the shapes of the files in data/earth/, as the data job writes them. */

import type { History, Objects } from "../../../pipeline/earth.ts";

export type {
  EarthMeta,
  EventCounts,
  History,
  Launch,
  Objects,
  TimeMachineMeta,
  WikiRow,
} from "../../../pipeline/earth.ts";

/** The objects' columns with what the page adds: the count, the history and the launch year. */
export interface Catalogue extends Objects {
  n: number;
  history: History;
  year: number[];
}
