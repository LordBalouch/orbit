/* ORBIT, level 2: eclipses elsewhere. When a moon passes between its planet and the Sun, its
   shadow crosses the planet's clouds or ground as a black dot: on Jupiter a few times a day,
   on Mars Phobos's blurred spot several times a day. Found by stepping along the moons'
   orbits; the times are as good as the orbits, a few minutes. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./kepler.ts";

type At = (jd: number) => Vector;

/** Does the shadow of a ball at `m` fall on a planet at `p` of radius `r` (AU)? The Sun is at
    the origin; the shadow's middle line is the line from the Sun through the moon. */
export function shadowOn(p: Vector, m: Vector, r: number): boolean {
  const lm = Math.hypot(m[0], m[1], m[2]);
  const s: Vector = [m[0] / lm, m[1] / lm, m[2] / lm];
  const d: Vector = [p[0] - m[0], p[1] - m[1], p[2] - m[2]];
  const t = d[0] * s[0] + d[1] * s[1] + d[2] * s[2];
  if (t <= 0) return false;
  return Math.hypot(d[0] - t * s[0], d[1] - t * s[1], d[2] - t * s[2]) < r;
}

export interface Transit {
  moon: number;
  start: number;
  end: number;
}

/** The shadow crossings of the moons on their planet between two Julian days, in time order. */
export function shadowTransits(
  planet: At,
  moons: readonly At[],
  radius: number,
  from: number,
  to: number,
  step = 5 / 1440,
): Transit[] {
  const out: Transit[] = [];
  moons.forEach((moon, j) => {
    const on = (t: number) => shadowOn(planet(t), moon(t), radius);
    let was = on(from);
    let start = was ? from : Number.NaN;
    for (let t = from + step; t <= to; t += step) {
      const now = on(t);
      if (now && !was) start = edge(on, t - step, t);
      if (!now && was) out.push({ moon: j, start, end: edge(on, t - step, t) });
      was = now;
    }
  });
  return out.sort((a, b) => a.start - b.start);
}

/** Where a yes turns into a no or back, between a and b, to a few seconds. */
function edge(on: (t: number) => boolean, a: number, b: number): number {
  const first = on(a);
  for (let i = 0; i < 12; i++) {
    const m = (a + b) / 2;
    if (on(m) === first) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

const when = new Intl.DateTimeFormat(LOCALE, {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});
const time = new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit" });
const msOf = (jd: number) => (jd - 2440587.5) * 86400000;

/** The section «Skygger på X» with the next crossings and a button for each. */
export function shadowsHtml(
  planet: string,
  list: readonly Transit[],
  moonName: (j: number) => string,
): string {
  if (!list.length) return "";
  const rows = list
    .map(
      (s, i) =>
        `<li><button type="button" data-act="shadow" data-i="${i}"><span>${moonName(s.moon)}</span><small>${when.format(msOf(s.start))}–${time.format(msOf(s.end))}</small></button></li>`,
    )
    .join("");
  return `<div class="kicker" style="margin-top:14px">${tr(`Skygger på ${planet}`, `Shadows on ${planet}`)}</div>
    <p class="muted">${tr(
      "Når en måne går mellom planeten og sola, glir skyggen dens over planeten: en solformørkelse for den som står der. Trykk for å se den.",
      "When a moon passes between the planet and the Sun, its shadow slides across the planet: an eclipse of the Sun for anyone there. Tap to watch.",
    )}</p>
    <ul class="list">${rows}</ul>
    <p class="note">${tr("Tidene er norsk tid, regnet fra banene, og stemmer på noen minutter.", "Times in your time zone, from the orbits, good to a few minutes.")}</p>`;
}
