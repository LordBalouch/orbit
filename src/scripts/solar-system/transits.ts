/* ORBIT, level 2: Mercury and Venus in front of the Sun. Each time the inner planet overtakes
   us it passes between the Earth and the Sun, but its orbit is tilted, so mostly it slips above
   or below the Sun. Only when the overtaking happens near where the orbits cross do we see a
   small black dot creep across the Sun: Mercury about 13 times a century, Venus in pairs more
   than a century apart.

   Worked out from the same orbits as the page; the times are good to some minutes. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./kepler.ts";

type At = (jd: number) => Vector;
const DEG = 180 / Math.PI;
const wrap = (x: number) => ((x + 540) % 360) - 180;
/** The Sun's radius seen from 1 AU, seconds of arc. */
const SUN_ARCSEC = 959.63;

const lon = (v: Vector) => Math.atan2(v[1], v[0]);
const lat = (v: Vector) => Math.atan2(v[2], Math.hypot(v[0], v[1]));

/** Where `p` stands from the Sun's centre in our sky, seen from `e`: seconds of arc east (x)
    and north of the ecliptic (y). */
function offset(p: Vector, e: Vector): [number, number] {
  const d: Vector = [p[0] - e[0], p[1] - e[1], p[2] - e[2]];
  const s: Vector = [-e[0], -e[1], -e[2]];
  return [wrap((lon(d) - lon(s)) * DEG) * Math.cos(lat(s)) * 3600, (lat(d) - lat(s)) * DEG * 3600];
}

export interface SunTransit {
  /** Julian days: first touch of the centre on the Sun's edge, the middle, the last. */
  start: number;
  middle: number;
  end: number;
  /** The least distance from the Sun's centre, as a share of the Sun's radius. */
  least: number;
  /** The path across the disc, in Sun radii: [x east, y north] every few minutes. */
  path: [number, number][];
}

const sep = (planet: At, earth: At, t: number) => {
  const e = earth(t);
  const [x, y] = offset(planet(t), e);
  return Math.hypot(x, y) / (SUN_ARCSEC / Math.hypot(e[0], e[1], e[2]));
};

/** The transits of an inner planet between `from` and `to`. */
export function transits(planet: At, earth: At, from: number, to: number): SunTransit[] {
  const out: SunTransit[] = [];
  const lead = (t: number) => {
    const p = planet(t);
    const e = earth(t);
    return wrap((Math.atan2(p[1], p[0]) - Math.atan2(e[1], e[0])) * DEG);
  };
  let prev = lead(from);
  for (let t = from + 1; t <= to; t++) {
    const cur = lead(t);
    // The planet overtakes the Earth on the inside: from behind (−) to ahead (+).
    if (prev < 0 && cur >= 0 && cur - prev < 90) {
      let middle = t - 1;
      let least = Infinity;
      // Hour by hour, then minute by minute round the best hour.
      for (let u = t - 2; u <= t + 1; u += 1 / 24) {
        const s = sep(planet, earth, u);
        if (s < least) [least, middle] = [s, u];
      }
      if (least > 3) {
        prev = cur;
        continue;
      }
      const hour = middle;
      for (let u = hour - 1 / 24; u <= hour + 1 / 24; u += 1 / 1440) {
        const s = sep(planet, earth, u);
        if (s < least) [least, middle] = [s, u];
      }
      if (least < 1) {
        const edge = (a: number, b: number) => {
          for (let k = 0; k < 40; k++) {
            const m = (a + b) / 2;
            if (sep(planet, earth, m) < 1 === sep(planet, earth, b) < 1) b = m;
            else a = m;
          }
          return (a + b) / 2;
        };
        const start = edge(middle - 1, middle);
        const end = edge(middle + 1, middle);
        const path: [number, number][] = [];
        for (let u = start - 0.02; u <= end + 0.02; u += 1 / 288) {
          const e = earth(u);
          const r = SUN_ARCSEC / Math.hypot(e[0], e[1], e[2]);
          const [x, y] = offset(planet(u), e);
          path.push([x / r, y / r]);
        }
        out.push({ start, middle, end, least, path });
      }
    }
    prev = cur;
  }
  return out;
}

const msOf = (jd: number) => (jd - 2440587.5) * 86400000;
const date = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long", year: "numeric" });
const hm = new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

/** The Sun's disc with the path across it, east to the left as when you face the Sun. */
function transitSvg(t: SunTransit): string {
  const S = 200;
  const R = 80;
  const c = S / 2;
  const d = t.path
    .map(([x, y], i) => `${i ? "L" : "M"}${(c - x * R).toFixed(1)} ${(c - y * R).toFixed(1)}`)
    .join("");
  const mid = t.path[Math.floor(t.path.length / 2)];
  return `<svg class="transit-svg" viewBox="0 0 ${S} ${S}" role="img" aria-label="${tr("Veien over sola", "The path across the Sun")}">
    <circle class="sun" cx="${c}" cy="${c}" r="${R}"/>
    <path class="path" d="${d}"/>
    <circle class="dot" cx="${(c - mid[0] * R).toFixed(1)}" cy="${(c - mid[1] * R).toFixed(1)}" r="2.5"/>
    <text x="6" y="12" class="dir">${tr("øst", "east")}</text><text x="${S - 6}" y="12" class="dir w">${tr("vest", "west")}</text></svg>`;
}

/** The section «Foran sola» for Mercury or Venus: the next transit, if one comes within the
    span searched. */
export function transitHtml(name: string, next: SunTransit | null, last: string): string {
  const head = `<div class="kicker" style="margin-top:14px">${tr("Foran sola", "In front of the Sun")}</div>`;
  if (!next)
    return `${head}<p>${tr(
      `${name} går mellom oss og sola hver gang den tar oss igjen, men banen heller litt, så den glir nesten alltid over eller under sola. Forrige gang den gikk rett over skiva var ${last}.`,
      `${name} passes between us and the Sun each time it overtakes us, but its orbit is tilted, so it nearly always slips above or below the Sun. The last time it crossed the disc was ${last}.`,
    )}</p>`;
  const hours = (next.end - next.start) * 24;
  return `${head}<p>${tr(
    `${name} går mellom oss og sola hver gang den tar oss igjen, men banen heller litt, så som regel glir den over eller under. Neste gang den går rett over skiva er <b>${date.format(msOf(next.middle))}</b>, fra ${hm.format(msOf(next.start))} til ${hm.format(msOf(next.end))} UTC, omtrent ${Math.round(hours)} timer. Den ser ut som en liten svart prikk. Forrige gang var ${last}.`,
    `${name} passes between us and the Sun each time it overtakes us, but its orbit is tilted, so mostly it slips above or below. The next time it crosses the disc is <b>${date.format(msOf(next.middle))}</b>, from ${hm.format(msOf(next.start))} to ${hm.format(msOf(next.end))} UTC, about ${Math.round(hours)} hours. It looks like a small black dot. The last time was ${last}.`,
  )}</p>
    ${transitSvg(next)}
    <p class="note">${tr("Se aldri på sola uten et skikkelig solfilter.", "Never look at the Sun without a proper solar filter.")}</p>
    <button type="button" class="btn" data-act="transit" aria-pressed="false">${tr("Still klokka dit", "Wind the clock there")}</button>`;
}
