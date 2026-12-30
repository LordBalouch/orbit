/* ORBIT, theme: the cosmic calendar. Where everything lies on the calendar floor: a metre for each
   day, seven days across and six weeks down in each month, the months three across and four
   down, as on a poster. x runs to the right and z towards the viewer, in metres from the middle of the floor. */

import { MONTH_DAYS, YEARS_PER_SECOND } from "./timeline.ts";
import { monthSheet } from "./sheets.ts";

const DAY = 86400;
/** Metres above each month's days for its name. */
export const HEADER = 1.2;
const GAP = 0.25;
const COLUMNS = 3;
export const MONTH_WIDTH = 7;
const MONTH_DEPTH = HEADER + 6;
export const FLOOR_WIDTH = COLUMNS * MONTH_WIDTH + (COLUMNS - 1) * GAP;
export const FLOOR_DEPTH = 4 * MONTH_DEPTH + 3 * GAP;

const FIRST_DAY: number[] = [];
for (let m = 0, d = 0; m < 12; d += MONTH_DAYS[m++]) FIRST_DAY.push(d);
const LEAD = FIRST_DAY.map((_, m) => monthSheet(m).lead);

/** The day of the year (from 0) a month starts on. */
export const firstDay = (month: number): number => FIRST_DAY[month];

/** The day of the year (0 to 364) of a calendar moment. */
export const dayOfMoment = (at: number): number =>
  Math.max(0, Math.min(364, Math.floor(at / DAY + 1e-9)));

/** The top-left corner of a month. */
export function monthCorner(month: number): { x: number; z: number } {
  return {
    x: -FLOOR_WIDTH / 2 + (month % COLUMNS) * (MONTH_WIDTH + GAP),
    z: -FLOOR_DEPTH / 2 + Math.floor(month / COLUMNS) * (MONTH_DEPTH + GAP),
  };
}

/** The middle of a month's days. */
export function monthMiddle(month: number): { x: number; z: number } {
  const c = monthCorner(month);
  return { x: c.x + MONTH_WIDTH / 2, z: c.z + HEADER + 3 };
}

/** The month a day of the year is in. */
export function monthOfDay(dayOfYear: number): number {
  let month = 11;
  while (month > 0 && FIRST_DAY[month] > dayOfYear) month--;
  return month;
}

/** The middle of a day's square. */
export function dayPlace(dayOfYear: number): { x: number; z: number } {
  const month = monthOfDay(dayOfYear);
  const cell = LEAD[month] + dayOfYear - FIRST_DAY[month];
  const c = monthCorner(month);
  return { x: c.x + (cell % 7) + 0.5, z: c.z + HEADER + Math.floor(cell / 7) + 0.5 };
}

/** The day of the year whose square is at a place on the floor, or -1. */
export function dayAt(x: number, z: number): number {
  for (let month = 0; month < 12; month++) {
    const c = monthCorner(month);
    const across = x - c.x;
    const down = z - c.z - HEADER;
    if (across < 0 || across >= 7 || down < 0 || down >= 6) continue;
    const day = Math.floor(down) * 7 + Math.floor(across) - LEAD[month];
    return day >= 0 && day < MONTH_DAYS[month] ? FIRST_DAY[month] + day : -1;
  }
  return -1;
}

/** How many metres of floor a stretch of years takes, at a metre a day. */
export const floorMetres = (years: number): number => years / YEARS_PER_SECOND / DAY;
