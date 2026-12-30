import { describe, expect, it } from "vitest";
import { decemberPart, evePart, pickQuestions } from "./quiz.ts";
import { YEARS_PER_SECOND, calendarDate, calendarEvents } from "./timeline.ts";

const DAY = 86400;
/** The age of a moment so many seconds before midnight. */
const before = (seconds: number) => seconds * YEARS_PER_SECOND;

describe("the quiz", () => {
  it("splits December in four", () => {
    expect(decemberPart(before(30.5 * DAY))).toBe(0); // 1 December
    expect(decemberPart(before(15.5 * DAY))).toBe(1); // 16 December
    expect(decemberPart(before(1.5 * DAY))).toBe(2); // 30 December
    expect(decemberPart(before(3600))).toBe(3); // 31 December
  });

  it("splits New Year's Eve in four", () => {
    expect(evePart(before(20 * 3600))).toBe(0);
    expect(evePart(before(5 * 3600))).toBe(1);
    expect(evePart(before(30 * 60))).toBe(2);
    expect(evePart(before(10))).toBe(3);
  });

  it("picks ten different events from all over the year", () => {
    const events = calendarEvents();
    let seed = 1;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const picked = pickQuestions(events, random);
    expect(picked).toHaveLength(10);
    expect(new Set(picked).size).toBe(10);
    const dates = picked.map((i) => calendarDate(events[i].age));
    expect(dates.filter((d) => d.month < 11)).toHaveLength(4);
    expect(dates.filter((d) => d.month === 11 && d.day === 31)).toHaveLength(3);
  });
});
