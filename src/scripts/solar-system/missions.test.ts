import { CALENDAR, calendarHtml, happeningMs, orbitersHtml, whereHtml } from "./missions.ts";

test("the calendar is in time order and its dates parse", () => {
  const ms = CALENDAR.map((h) => happeningMs(h.date));
  expect(ms.every((t) => Number.isFinite(t))).toBe(true);
  expect([...ms].sort((a, b) => a - b)).toEqual(ms);
  // A month alone counts as the middle of it.
  expect(new Date(happeningMs("2029-08")).toISOString().slice(0, 10)).toBe("2029-08-15");
});

test("the calendar shows the last three months and what comes next", () => {
  const html = calendarHtml(Date.parse("2026-12-21T12:00:00Z"), (n) => (n === "Lucy" ? 7 : -1));
  expect(html).toContain('data-k="7"');
  // The Europa Clipper flyby (3 December) is recent, so it is there but marked past.
  expect(html).toMatch(/class="past"[^>]*><button[^>]*data-k="-1"/);
  expect(calendarHtml(Date.parse("2040-01-01T00:00:00Z"), () => -1)).not.toContain("<li");
});

const named = (n: string) => n;

test("who is where", () => {
  expect(orbitersHtml("Mars", named)).toContain("Mars Reconnaissance Orbiter");
  expect(orbitersHtml("Mars", named)).toContain("MAVEN");
  expect(orbitersHtml("Saturn", named)).toBe("");
  expect(whereHtml(named)).toContain("BepiColombo");
});
