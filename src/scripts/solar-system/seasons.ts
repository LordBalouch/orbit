/* ORBIT, level 2: the time on each world. How old you would be in its years and when your next
   birthday there falls, how long a day lasts from sunrise to sunrise, and the season now.

   The season comes from the tilt of the axis: the IAU's north pole (Archinal et al. 2018), turned
   into ecliptic coordinates, against the world's own orbit. Ls is the Sun's longitude seen from
   the world, counted from the northern spring equinox, as is done for Mars: 0° spring, 90° summer,
   180° autumn and 270° winter in the north. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./kepler.ts";
import { season } from "./mars.ts";

const DEG = Math.PI / 180;
const OBLIQUITY = 23.4392911 * DEG;

/** The north pole (right ascension and declination, J2000, degrees) and the sidereal rotation
    (hours; negative is backwards). Moons in the table are those that do not just follow their
    planet's equator, or that have no planet. */
const POLES: Record<string, readonly [number, number, number]> = {
  Mercury: [281.0103, 61.4155, 1407.5104],
  Venus: [272.76, 67.16, -5832.4436],
  Earth: [0, 90, 23.9344696],
  Mars: [317.681, 52.887, 24.6229622], // with the slow terms of the IAU model at 2027
  Jupiter: [268.056595, 64.495303, 9.925],
  Saturn: [40.589, 83.537, 10.5606],
  Uranus: [257.311, -15.175, -17.24],
  Neptune: [299.36, 43.46, 16.11],
  Moon: [269.9949, 66.5392, 655.7199],
  Ceres: [291.418, 66.764, 9.07417],
  Pluto: [132.993, -6.163, -153.2935],
};

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vector): Vector => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** A direction given in equatorial coordinates (degrees), as a unit vector in the ecliptic. */
export function eclipticOf(ra: number, dec: number): Vector {
  const x = Math.cos(dec * DEG) * Math.cos(ra * DEG);
  const y = Math.cos(dec * DEG) * Math.sin(ra * DEG);
  const z = Math.sin(dec * DEG);
  const c = Math.cos(OBLIQUITY);
  const s = Math.sin(OBLIQUITY);
  return [x, c * y + s * z, -s * y + c * z];
}

/** The pole a world's seasons follow: its own, or its planet's for the moons that circle in
    their planet's equator. */
export function poleOf(name: string, parent?: string): Vector | null {
  const p = POLES[name] ?? (parent ? POLES[parent] : undefined);
  return p ? eclipticOf(p[0], p[1]) : null;
}

/** Tilt of the axis against the orbit (degrees), from the pole and the orbit's normal. */
export const tilt = (pole: Vector, normal: Vector): number =>
  Math.acos(Math.max(-1, Math.min(1, dot(pole, unit(normal))))) / DEG;

/** Ls: the Sun's longitude seen from a world at `r` moving along `v` (heliocentric), from the
    northern spring equinox (degrees, 0–360). */
export function solarLongitude(pole: Vector, r: Vector, v: Vector): number {
  const n = unit(cross(r, v));
  const spring = unit(cross(pole, n)); // the Sun's direction at the northern spring equinox
  const sun = unit([-r[0], -r[1], -r[2]]);
  const ls = Math.atan2(dot(cross(n, spring), sun), dot(spring, sun)) / DEG;
  return (ls + 360) % 360;
}

/** The latitude where the Sun stands straight overhead (degrees). */
export const subsolar = (pole: Vector, r: Vector): number => Math.asin(-dot(pole, unit(r))) / DEG;

/** From sunrise to sunrise (hours), from the rotation (hours, negative backwards) and the year
    (days). A world that turns once per round of the Sun has no day at all: Infinity. */
export function solarDay(rotation: number, yearDays: number): number {
  const f = 1 / rotation - 1 / (yearDays * 24);
  return Math.abs(f) < 1e-12 ? Infinity : Math.abs(1 / f);
}

/** The sidereal rotation of a world in the table (hours), or undefined. */
export const rotationOf = (name: string): number | undefined => POLES[name]?.[2];

/** Sunrise to sunrise (hours) for a world in the table, from its year (days). */
export function dayOf(name: string, yearDays: number): number | undefined {
  const rot = rotationOf(name);
  return rot === undefined ? undefined : solarDay(rot, yearDays);
}

/** Age in a world's years, from the birth and now (ms). */
export const ageOn = (born: number, now: number, yearDays: number): number =>
  (now - born) / 86400000 / yearDays;

/** The next birthday there: the time (ms) the age passes the next whole year. */
export const nextBirthday = (born: number, now: number, yearDays: number): number =>
  born + Math.floor(ageOn(born, now, yearDays) + 1) * yearDays * 86400000;

/** When the season next turns: the time (Julian day) Ls passes the next multiple of 90°, and
    which (0 spring, 1 summer, 2 autumn, 3 winter, in the north). `at` is the heliocentric
    position at a Julian day. */
export function nextTurn(
  pole: Vector,
  at: (jd: number) => Vector,
  jd: number,
  yearDays: number,
): { jd: number; turn: number } {
  const ls = (t: number) => solarLongitude(pole, at(t), sub(at(t + 0.5), at(t - 0.5)));
  const start = ls(jd);
  const turn = (Math.floor(start / 90) + 1) % 4;
  const target = turn * 90;
  const past = (t: number) => ((ls(t) - target + 540) % 360) - 180 >= 0;
  const step = yearDays / 720;
  let a = jd;
  let b = jd + step;
  for (let i = 0; i < 1000 && !past(b); i++) [a, b] = [b, b + step];
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (past(m)) b = m;
    else a = m;
  }
  return { jd: b, turn };
}
const sub = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

const BORN_KEY = "orbit-born";
const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const dateFmt = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long", year: "numeric" });
const TURNS = [
  ["vårjevndøgn i nord", "northern spring equinox"],
  ["sommersolverv i nord", "northern summer solstice"],
  ["høstjevndøgn i nord", "northern autumn equinox"],
  ["vintersolverv i nord", "northern winter solstice"],
] as const;

function myBirth(): string {
  const v = localStorage.getItem(BORN_KEY) ?? "";
  return /^\d{4}-\d\d-\d\d$/.test(v) ? v : "2000-01-01";
}

/** A span of hours in words: hours, days or years. */
export function span(hours: number): string {
  if (!Number.isFinite(hours))
    return tr(
      "ingen: samme side vender alltid mot sola",
      "none: the same side always faces the Sun",
    );
  if (hours < 48) {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return m === 60 ? `${h + 1} t` : `${h} t ${m} min`;
  }
  const d = hours / 24;
  if (d < 1000) return `${nf1.format(d)} ${tr("jorddøgn", "Earth days")}`;
  return `${nf1.format(d / 365.25)} ${tr("jordår", "Earth years")}`;
}

export interface Clock {
  /** English name. */
  name: string;
  /** The planet a moon circles, which gives it its year and, mostly, its seasons. */
  parent?: string;
  /** The round of the Sun (days). */
  yearDays: number;
  /** Hours from sunrise to sunrise, if known. */
  dayHours?: number;
  /** Heliocentric ecliptic position (AU) at a Julian day: the world's, or its planet's. */
  at: (jd: number) => Vector;
  jd: number;
}

/** The section «Tiden der» for a world. `named` gives a world's name in the page's language. */
export function clockHtml(c: Clock, named: (n: string) => string): string {
  return `<div class="kicker" style="margin-top:14px">${tr("Tiden der", "Time there")}</div>
    <div class="clock" data-world="${c.name}">
      <label>${tr("Født", "Born")} <input type="date" min="1900-01-01" max="2100-12-31" value="${myBirth()}" data-born></label>
      <div data-clock-out>${clockOut(c, myBirth(), named)}</div>
    </div>`;
}

function clockOut(c: Clock, birth: string, named: (n: string) => string): string {
  const born = Date.parse(`${birth}T12:00:00Z`);
  const now = Date.now();
  const age = ageOn(born, now, c.yearDays);
  const next = nextBirthday(born, now, c.yearDays);
  const fmtAge =
    age >= 10
      ? nf1
      : age >= 0.01
        ? nf2
        : new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
  const where = c.parent ? named(c.parent) : named(c.name);
  const year =
    c.yearDays < 1000
      ? `${nf0.format(c.yearDays)} ${tr("jorddøgn", "Earth days")}`
      : `${nf1.format(c.yearDays / 365.25)} ${tr("jordår", "Earth years")}`;
  const ageText = tr(
    `Du er <b>${fmtAge.format(age)}</b> år gammel her. Et år, én runde rundt sola${c.parent ? ` sammen med ${where}` : ""}, varer ${year}.`,
    `You are <b>${fmtAge.format(age)}</b> years old here. A year, one round of the Sun${c.parent ? ` together with ${where}` : ""}, lasts ${year}.`,
  );
  const birthday =
    next - now < 200 * 365.25 * 86400000
      ? tr(
          ` Neste bursdag, ${nf0.format(Math.floor(age) + 1)} år, er <b>${dateFmt.format(next)}</b>.`,
          ` Your next birthday, ${nf0.format(Math.floor(age) + 1)}, is on <b>${dateFmt.format(next)}</b>.`,
        )
      : tr(" Du rekker ikke å fylle ett år her.", " You will not live to be one here.");
  const day =
    c.dayHours === undefined
      ? ""
      : `<p>${tr("Fra soloppgang til soloppgang", "From sunrise to sunrise")}: <b>${span(c.dayHours)}</b>.${dayNote(c)}</p>`;
  return `<p>${ageText}${birthday}</p>${day}${seasonHtml(c)}`;
}

function dayNote(c: Clock): string {
  if (c.name === "Mercury")
    return tr(
      " Merkur snurrer tre ganger for hver to runder rundt sola, så ett døgn varer to år.",
      " Mercury turns three times for every two rounds of the Sun, so one day lasts two years.",
    );
  if (c.name === "Venus")
    return tr(
      " Venus snurrer baklengs: sola står opp i vest.",
      " Venus turns backwards: the Sun rises in the west.",
    );
  if (c.parent && c.parent !== "Earth")
    return tr(
      ` Den vender alltid samme side mot ${c.parent === "Pluto" ? "Pluto" : "planeten"}, så dagen følger runden rundt den.`,
      ` It always turns the same face to ${c.parent === "Pluto" ? "Pluto" : "the planet"}, so the day follows the round of it.`,
    );
  return "";
}

function seasonHtml(c: Clock): string {
  const pole = poleOf(c.name, c.parent);
  if (!pole) return "";
  const r = c.at(c.jd);
  const v = sub(c.at(c.jd + 0.5), c.at(c.jd - 0.5));
  const t = tilt(pole, cross(r, v));
  // The Moon's pole in the IAU model swings round with its nodes; its mean tilt is 1.5°.
  const lean = c.name === "Moon" ? 1.54 : Math.min(t, 180 - t);
  const leanText = (lean < 1 ? nf2 : nf1).format(lean);
  if (lean < 4)
    return `<p>${tr(
      `Aksen heller bare ${leanText}°, så her er det nesten ingen årstider.`,
      `The axis leans only ${leanText}°, so there are hardly any seasons here.`,
    )}</p>`;
  const ls = solarLongitude(pole, r, v);
  const turn = nextTurn(pole, c.at, c.jd, c.yearDays);
  const when = (turn.jd - 2440587.5) * 86400000;
  const sideways =
    lean > 70
      ? tr(
          " Aksen ligger nesten ned, så om sommeren står sola nesten rett over polen, og halve kloden har natt i årevis.",
          " The axis lies almost flat, so in summer the Sun stands nearly over the pole, and half the world has night for years.",
        )
      : "";
  return `<p>${tr("Årstiden nå", "The season now")}: <b>${season(ls)}</b> <span class="muted">(Ls ${nf0.format(ls)}°, ${tr("aksen heller", "axis tilt")} ${nf1.format(lean)}°)</span>.${sideways} ${tr(
    `Neste ${TURNS[turn.turn][0]}: ${dateFmt.format(when)}.`,
    `Next ${TURNS[turn.turn][1]}: ${dateFmt.format(when)}.`,
  )}</p>`;
}

/** Wire the time box in a panel: a new birth date updates the numbers and is remembered. */
export function wireClock(
  panel: HTMLElement,
  clockFor: () => Clock | null,
  named: (n: string) => string,
): void {
  panel.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    if (!input.matches("[data-born]") || !/^\d{4}-\d\d-\d\d$/.test(input.value)) return;
    if (Date.parse(input.value) > Date.now()) return;
    localStorage.setItem(BORN_KEY, input.value);
    const out = input.closest(".clock")?.querySelector("[data-clock-out]");
    const c = clockFor();
    if (out && c) out.innerHTML = clockOut(c, input.value, named);
  });
}
