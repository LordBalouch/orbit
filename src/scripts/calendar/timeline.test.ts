import { readdirSync, readFileSync } from "node:fs";
import {
  LEGACY_EVENT_KEYS,
  YEARS_PER_SECOND,
  YEAR_SECONDS,
  calendarDate,
  calendarEvents,
  futureEvents,
  secondsBeforeMidnight,
} from "./timeline.ts";

const at = Object.fromEntries(
  calendarEvents(false, 2026.96).map((e) => [
    e.key,
    { ...calendarDate(e.age), before: secondsBeforeMidnight(e.age) },
  ]),
);

test("one calendar second is about 437 years", () => {
  expect(YEARS_PER_SECOND).toBeCloseTo(437.2, 1);
});

test("the familiar dates", () => {
  expect(at["big-bang"]).toMatchObject({ month: 0, day: 1, time: 0 });
  expect(at["big-bang"].before).toBeCloseTo(YEAR_SECONDS);
  expect([at.sun.month, at.sun.day]).toEqual([8, 2]); // 2 September
  expect([at.asteroid.month, at.asteroid.day]).toEqual([11, 30]); // 30 December
  expect(at.asteroid.time).toBeGreaterThan(5 * 3600);
  expect(at.asteroid.time).toBeLessThan(7 * 3600);
  // All of written history in the last eleven or twelve seconds, spaceflight in the last tenth.
  expect(at.writing.before).toBeGreaterThan(11);
  expect(at.writing.before).toBeLessThan(12.5);
  expect(at["moon-landing"].before).toBeLessThan(0.15);
});

test("events come in order and have both languages", () => {
  const no = calendarEvents(false);
  const en = calendarEvents(true);
  const ages = no.map((e) => e.age);
  expect(ages).toEqual([...ages].sort((a, b) => b - a));
  expect(new Set(no.map((e) => e.key)).size).toBe(no.length);
  for (const e of [...no, ...en]) expect(e.name && e.text).toBeTruthy();
  expect(en.map((e) => e.key)).toEqual(no.map((e) => e.key));
});

test("old event keys lead to events that exist", () => {
  const keys = new Set(calendarEvents().map((e) => e.key));
  for (const key of Object.values(LEGACY_EVENT_KEYS)) expect(keys).toContain(key);
});

test("every page has the menu, and the menu has the calendar", () => {
  const dir = new URL("../../pages/", import.meta.url);
  const pages = readdirSync(dir).filter((f) => f.endsWith(".astro") && !f.startsWith("["));
  expect(pages.length).toBeGreaterThanOrEqual(11);
  // The levels' pages have the menu in their top bar, the document pages on their own.
  for (const page of pages)
    expect(readFileSync(new URL(page, dir), "utf8")).toMatch(/<(LevelNav|TopBar)\b/);
  const menu = readFileSync(new URL("../shared/pages.ts", import.meta.url), "utf8");
  expect(menu).toContain('href: "calendar.html"');
});

test("every event has its own key, and the year is well filled", () => {
  const events = calendarEvents(false, 2026);
  expect(new Set(events.map((e) => e.key)).size).toBe(events.length);
  expect(events.length).toBeGreaterThan(60);
  // Something to find in December's last day, hour and minute.
  const lastMinute = events.filter((e) => e.age / YEARS_PER_SECOND < 60);
  expect(lastMinute.length).toBeGreaterThan(15);
});

test("the next year: what is to come, soonest first", () => {
  const future = futureEvents(false);
  expect(future.every((e) => e.age < 0 && e.kind === "future")).toBe(true);
  const ages = future.map((e) => e.age);
  expect(ages).toEqual(future.map((e) => e.age).sort((a, b) => b - a));
  const keys = new Set([...calendarEvents(false), ...future].map((e) => `${e.kind}:${e.key}`));
  expect(keys.size).toBe(calendarEvents(false).length + future.length);
});
