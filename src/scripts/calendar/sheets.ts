/* ORBIT, theme: the cosmic calendar. The calendar as sheets to zoom down through, as on a wall:
   the whole year, a month, a day of 24 hours, an hour of 60 minutes, a minute of 60 seconds, a
   second of ten tenths, and a tenth of ten hundredths. Each sheet is a grid of cells; a cell opens
   the sheet under it.

   Times are calendar seconds from midnight on 1 January; the year ends, today, at YEAR_SECONDS. */

import { MONTH_DAYS, YEAR_SECONDS, secondsBeforeMidnight } from "./timeline.ts";

type Level = "year" | "month" | "day" | "hour" | "minute" | "second" | "tenth";

export interface Sheet {
  level: Level;
  /** Calendar seconds from 1 January to the start of the sheet. */
  start: number;
  /** Seconds in one cell (0 for the year, whose cells are the months). */
  cell: number;
  count: number;
  columns: number;
  /** Empty cells before the first, so a month starts on its weekday. */
  lead: number;
}

const DAY = 86400;
const MONTH_STARTS: number[] = [];
for (let m = 0, at = 0; m < 12; at += MONTH_DAYS[m++] * DAY) MONTH_STARTS.push(at);

export const YEAR_SHEET: Sheet = {
  level: "year",
  start: 0,
  cell: 0,
  count: 12,
  columns: 4,
  lead: 0,
};
/** The year after midnight: what is to come. */
export const NEXT_YEAR_SHEET: Sheet = { ...YEAR_SHEET, start: YEAR_SECONDS };

/** The month (0 to 11) and the day of the month (from 1) of a calendar moment. */
export function dayOf(at: number): { month: number; day: number } {
  const inYear = at >= YEAR_SECONDS ? at - YEAR_SECONDS : at;
  const dayOfYear = Math.floor(inYear / DAY + 1e-9);
  let month = 11;
  while (month > 0 && MONTH_STARTS[month] > dayOfYear * DAY) month--;
  return { month, day: dayOfYear - MONTH_STARTS[month] / DAY + 1 };
}

/** The weekday of a day of the year, 0 for Monday, with 1 January a Monday. */
const weekday = (dayOfYear: number): number => dayOfYear % 7;

/** A month of this year, or of the next with base at the year's end. */
export function monthSheet(month: number, base = 0): Sheet {
  const start = MONTH_STARTS[month];
  return {
    level: "month",
    start: base + start,
    cell: DAY,
    count: MONTH_DAYS[month],
    columns: 7,
    lead: weekday(start / DAY + (base ? 365 : 0)),
  };
}

/** Today's date as a day in the calendar (29 February counts as the 28th). */
export function todayCell(date = new Date()): { month: number; day: number } {
  const month = date.getMonth();
  return { month, day: Math.min(date.getDate(), MONTH_DAYS[month]) };
}

/** What each level opens to: its level, cell length, cells and columns. */
const UNDER: Partial<Record<Level, readonly [Level, number, number, number]>> = {
  month: ["day", 3600, 24, 6],
  day: ["hour", 60, 60, 10],
  hour: ["minute", 1, 60, 10],
  minute: ["second", 0.1, 10, 5],
  second: ["tenth", 0.01, 10, 5],
};

/** The sheet under a cell, or null at the bottom. */
export function sheetUnder(sheet: Sheet, index: number): Sheet | null {
  if (sheet.level === "year") return monthSheet(index, sheet.start);
  const under = UNDER[sheet.level];
  if (!under) return null;
  const [level, cell, count, columns] = under;
  return { level, start: sheet.start + index * sheet.cell, cell, count, columns, lead: 0 };
}

/** Where a cell starts and ends, in calendar seconds. */
export function cellSpan(sheet: Sheet, index: number): readonly [number, number] {
  if (sheet.level === "year")
    return [
      sheet.start + MONTH_STARTS[index],
      sheet.start + (index === 11 ? YEAR_SECONDS : MONTH_STARTS[index + 1]),
    ];
  return [sheet.start + index * sheet.cell, sheet.start + (index + 1) * sheet.cell];
}

/** The cell a moment falls in, or -1 outside the sheet. */
export function cellAt(sheet: Sheet, at: number): number {
  for (let i = 0; i < sheet.count; i++) {
    const [from, to] = cellSpan(sheet, i);
    if (at >= from && at < to) return i;
  }
  return -1;
}

/** The calendar moment of an age in years. */
export const momentOf = (age: number): number => YEAR_SECONDS - secondsBeforeMidnight(age);

/** The sheets from the year down to where an event stands clear of midnight: each step goes on
    while a cell is still long next to how close to midnight the event is. */
export function pathTo(age: number): Sheet[] {
  const at = momentOf(age);
  const before = Math.abs(secondsBeforeMidnight(age));
  const path = [age < 0 ? NEXT_YEAR_SHEET : YEAR_SHEET];
  for (;;) {
    const sheet = path[path.length - 1];
    const index = cellAt(sheet, at);
    if (index < 0) break;
    const [from, to] = cellSpan(sheet, index);
    if (to - from <= before / 5) break;
    const under = sheetUnder(sheet, index);
    if (!under) break;
    path.push(under);
  }
  return path;
}

/** The sheets from the year down to the last cell of each, towards midnight. */
export function pathToMidnight(): Sheet[] {
  const path = [YEAR_SHEET];
  for (;;) {
    const sheet = path[path.length - 1];
    const under = sheetUnder(sheet, sheet.count - 1);
    if (!under) return path;
    path.push(under);
  }
}
