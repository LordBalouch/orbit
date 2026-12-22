import {
  CALENDAR,
  apophisNote,
  calendarHtml,
  diveHtml,
  happeningMs,
  orbitersHtml,
  perihelia,
  whereHtml,
} from "./missions.ts";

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

test("the closest passes of a circle with a bump are found and timed", () => {
  // An ellipse of a = 0.5 AU, e = 0.8 in the plane, period 129 days: perihelion every period.
  const P = 365.25 * 0.5 ** 1.5;
  const at = (t: number) => {
    const M = (2 * Math.PI * t) / P;
    let E = M;
    for (let i = 0; i < 30; i++) E = M + 0.8 * Math.sin(E);
    return [0.5 * (Math.cos(E) - 0.8), 0.5 * 0.6 * Math.sin(E), 0];
  };
  const p = perihelia(at, 1, 300);
  expect(p.length).toBe(2);
  expect(p[0].jd).toBeCloseTo(P, 2);
  expect(p[0].r).toBeCloseTo(0.1, 6);
  // Vis-viva at perihelion: v = sqrt(GM (2/r − 1/a)).
  expect(p[0].speed).toBeCloseTo(
    Math.sqrt((132712440041.9 * (2 / 0.1 - 1 / 0.5)) / 149597870.7),
    0,
  );
  expect(diveHtml(p)).toContain("millioner km fra sola");
  expect(diveHtml([])).toBe("");
});

test("Apophis counts down, and goes quiet after", () => {
  expect(apophisNote(Date.UTC(2026, 11, 22))).toMatch(/Om 8\d\d dager/);
  expect(apophisNote(Date.UTC(2029, 3, 13, 22))).toMatch(/^<p class="note">Fredag/);
  expect(apophisNote(Date.UTC(2029, 5, 1))).toBe("");
});
