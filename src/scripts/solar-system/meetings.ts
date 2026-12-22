/* ORBIT, level 2: planets that meet in the sky. Seen from the Earth the planets all keep to the
   same band of sky, and now and then one overtakes another: for a night or two they stand close
   together, though in space they may be hundreds of millions of kilometres apart. And sometimes
   four or five of them are up in the evening or morning sky at once: a «planet parade».

   Everything is worked out from the same orbits that move the planets on the page. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./kepler.ts";

const DEG = 180 / Math.PI;
type At = (jd: number) => Vector;

const unit = (p: Vector, e: Vector): Vector => {
  const d: Vector = [p[0] - e[0], p[1] - e[1], p[2] - e[2]];
  const l = Math.hypot(d[0], d[1], d[2]);
  return [d[0] / l, d[1] / l, d[2] / l];
};
/** The angle between two unit vectors, in degrees (precise also when it is small). */
const angle = (u: Vector, v: Vector) =>
  Math.atan2(
    Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]),
    u[0] * v[0] + u[1] * v[1] + u[2] * v[2],
  ) * DEG;
const wrap = (x: number) => ((x + 540) % 360) - 180;

/** How far from the Sun `p` stands in the sky seen from `e`, in degrees: positive east of the
    Sun (it sets after the Sun, in the evening sky), negative west (the morning sky). */
export function elongation(p: Vector, e: Vector): number {
  const d = unit(p, e);
  const s = unit([0, 0, 0], e);
  const east = wrap(Math.atan2(d[1], d[0]) * DEG - Math.atan2(s[1], s[0]) * DEG) > 0;
  return east ? angle(d, s) : -angle(d, s);
}

export interface Meeting {
  /** Julian day of the closest meeting. */
  jd: number;
  /** Indices into the list of planets. */
  a: number;
  b: number;
  /** Distance in the sky (degrees). */
  sep: number;
  /** Elongation of the pair (degrees, + evening, − morning). */
  elong: number;
}

/** The meetings closer than `maxSep` degrees between `from` and `to`, of planets at least
    `minElong` degrees from the Sun (closer they are lost in its glare), in date order. */
export function meetings(
  list: readonly At[],
  earth: At,
  from: number,
  to: number,
  maxSep = 3,
  minElong = 10,
): Meeting[] {
  const out: Meeting[] = [];
  const sepAt = (a: number, b: number, t: number) => {
    const e = earth(t);
    return angle(unit(list[a](t), e), unit(list[b](t), e));
  };
  for (let a = 0; a < list.length; a++)
    for (let b = a + 1; b < list.length; b++) {
      let s0 = sepAt(a, b, from - 1);
      let s1 = sepAt(a, b, from);
      for (let t = from + 1; t <= to + 1; t++) {
        const s2 = sepAt(a, b, t);
        // A day closer than both its neighbours: the meeting is within a day of it.
        if (s1 <= s0 && s1 < s2 && s1 < maxSep + 1) {
          let best = t - 1;
          let sep = s1;
          for (let u = t - 2; u <= t; u += 1 / 48) {
            const s = sepAt(a, b, u);
            if (s < sep) [sep, best] = [s, u];
          }
          const e = earth(best);
          const ea = elongation(list[a](best), e);
          const eb = elongation(list[b](best), e);
          if (
            sep <= maxSep &&
            best >= from &&
            best <= to &&
            Math.min(Math.abs(ea), Math.abs(eb)) >= minElong
          )
            out.push({ jd: best, a, b, sep, elong: (ea + eb) / 2 });
        }
        s0 = s1;
        s1 = s2;
      }
    }
  return out.sort((x, y) => x.jd - y.jd);
}

export interface Parade {
  /** Julian days: the first and last day, and the day with the most planets up. */
  start: number;
  end: number;
  best: number;
  /** True in the evening sky (east of the Sun), false in the morning sky. */
  evening: boolean;
  /** The planets up on the best day (indices into the list). */
  members: number[];
}

/** The spells, day by day, when at least `min` of the planets stand on the same side of the Sun
    and at least `minElong` degrees from it: up together in the evening or the morning sky. */
export function parades(
  list: readonly At[],
  earth: At,
  from: number,
  to: number,
  min = 4,
  minElong = 15,
): Parade[] {
  const out: Parade[] = [];
  const open: (Parade | null)[] = [null, null];
  for (let t = Math.floor(from); t <= to; t++) {
    const e = earth(t);
    const el = list.map((p) => elongation(p(t), e));
    for (const side of [0, 1]) {
      const members = el
        .map((x, i) => [x, i] as const)
        .filter(([x]) => (side === 0 ? x : -x) >= minElong)
        .map(([, i]) => i);
      const cur = open[side];
      if (members.length >= min) {
        if (!cur) open[side] = { start: t, end: t, best: t, evening: side === 0, members };
        else {
          cur.end = t;
          if (members.length > cur.members.length) [cur.best, cur.members] = [t, members];
        }
      } else if (cur) {
        out.push(cur);
        open[side] = null;
      }
    }
  }
  for (const p of open) if (p) out.push(p);
  return out.sort((x, y) => x.start - y.start);
}

/** A name for a meeting that stays the same as the list moves on. */
export const meetingId = (m: Meeting): string => `${m.a}-${m.b}-${Math.round(m.jd)}`;

const msOf = (jd: number) => (jd - 2440587.5) * 86400000;
const date = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", year: "numeric" });
const short = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short" });
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

const sky = (evening: boolean) =>
  evening ? tr("kveldshimmelen", "the evening sky") : tr("morgenhimmelen", "the morning sky");

const joined = (names: readonly string[]) =>
  names.length < 2
    ? names.join("")
    : `${names.slice(0, -1).join(", ")} ${tr("og", "and")} ${names[names.length - 1]}`;

/** The section «Planetmøter» in the planets' panel: the next meetings and the next parade, each
    with a button that winds the clock there. `pressed` is the drawn one (a `meetingId`, "p"
    for the parade, or ""). */
export function meetingsHtml(
  list: readonly Meeting[],
  next: Parade | null,
  names: readonly string[],
  now: number,
  pressed: string,
): string {
  const rows = list
    .map((m) => {
      const id = meetingId(m);
      return `<li><button type="button" data-act="meet" data-id="${id}" aria-pressed="${pressed === id}"><span>${names[m.a]} ${tr("og", "and")} ${names[m.b]}</span><small>${date.format(msOf(m.jd))} · ${nf1.format(m.sep)}° · ${sky(m.elong > 0)}</small></button></li>`;
    })
    .join("");
  const parade = next
    ? `<p>${
        next.start <= now
          ? tr(
              `<b>Akkurat nå</b> står ${joined(next.members.map((i) => names[i]))} på ${sky(next.evening)} samtidig, til ${date.format(msOf(next.end))}.`,
              `<b>Right now</b> ${joined(next.members.map((i) => names[i]))} are up together in ${sky(next.evening)}, until ${date.format(msOf(next.end))}.`,
            )
          : tr(
              `Neste <b>planetparade</b>: fra ${short.format(msOf(next.start))} til ${date.format(msOf(next.end))} står ${joined(next.members.map((i) => names[i]))} på ${sky(next.evening)} samtidig.`,
              `The next <b>planet parade</b>: from ${short.format(msOf(next.start))} to ${date.format(msOf(next.end))} ${joined(next.members.map((i) => names[i]))} are up together in ${sky(next.evening)}.`,
            )
      }</p>
      <button type="button" class="btn" data-act="meet" data-id="p" aria-pressed="${pressed === "p"}">${tr("Vis paraden", "Show the parade")}</button>`
    : "";
  return `<div class="kicker" style="margin-top:16px">${tr("Planetmøter", "Planets meeting")}</div>
    <p>${tr(
      "Fra jorda går planetene langs det samme båndet på himmelen. Av og til tar en planet igjen en annen, og de står tett noen kvelder, selv om de i rommet er langt fra hverandre.",
      "From the Earth the planets all keep to the same band of sky. Now and then one overtakes another, and for a few nights they stand close, though in space they are far apart.",
    )}</p>
    ${rows ? `<ul class="list">${rows}</ul>` : ""}
    ${parade}
    <p class="note">${tr(
      "Avstanden er målt på himmelen. Fullmånen er en halv grad bred, og en finger på strak arm er omtrent én grad. Planeter nærmere sola enn 10 grader er borte i lyset og er ikke med.",
      "The distance is measured in the sky. The full Moon is half a degree across, and a finger at arm's length about one degree. Planets closer to the Sun than 10 degrees are lost in its light and are left out.",
    )}</p>`;
}

/** Lines of sight from the Earth (`e`) out through each of `ps`, as pairs of points, so the
    meeting can be seen in space: the lines nearly lie on top of each other. */
export function sightPairs(e: Vector, ps: readonly Vector[], reach = 1.25): Float32Array {
  const out: number[] = [];
  for (const p of ps) out.push(...e, ...[0, 1, 2].map((c) => e[c] + (p[c] - e[c]) * reach));
  return new Float32Array(out);
}
