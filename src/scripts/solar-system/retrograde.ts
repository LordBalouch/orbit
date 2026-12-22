/* ORBIT, level 2: why the planets sometimes walk backwards. Seen from the Earth a planet drifts
   east among the stars, but when the Earth overtakes an outer planet on the inside (or Mercury
   or Venus overtakes the Earth), it seems to stop, turn west for some weeks, stop and go on: a
   loop in the sky. Nothing turns back out there; it is the view from a moving Earth.

   The sky place is the geocentric ecliptic longitude and latitude, from the same orbits that
   move the planets on the page. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./kepler.ts";

const DEG = 180 / Math.PI;
type At = (jd: number) => Vector;

/** Ecliptic longitude and latitude (degrees) of `p` seen from `e`. */
export function skyPlace(p: Vector, e: Vector): [number, number] {
  const d: Vector = [p[0] - e[0], p[1] - e[1], p[2] - e[2]];
  const lon = (Math.atan2(d[1], d[0]) * DEG + 360) % 360;
  return [lon, Math.atan2(d[2], Math.hypot(d[0], d[1])) * DEG];
}
const wrap = (x: number) => ((x + 540) % 360) - 180;

export interface Loop {
  /** Julian days: the stop before it turns, the closest pass, and the stop after. */
  start: number;
  middle: number;
  end: number;
  /** Distance at the closest pass (AU). */
  closest: number;
}

/** The backward spells between `from` and `to` (Julian days), found day by day. A spell already
    under way at `from` is found by looking a year back. */
export function loops(planet: At, earth: At, from: number, to: number): Loop[] {
  const out: Loop[] = [];
  let prev = skyPlace(planet(from - 366), earth(from - 366))[0];
  let start = Number.NaN;
  for (let t = from - 365; t <= to; t++) {
    const lon = skyPlace(planet(t), earth(t))[0];
    const back = wrap(lon - prev) < 0;
    prev = lon;
    if (back && Number.isNaN(start)) start = t - 0.5;
    if (!back && !Number.isNaN(start)) {
      const end = t - 0.5;
      if (end >= from) out.push(closestPass(planet, earth, start, end));
      start = Number.NaN;
    }
  }
  return out;
}

function closestPass(planet: At, earth: At, start: number, end: number): Loop {
  let middle = start;
  let closest = Infinity;
  for (let t = start; t <= end; t += 0.25) {
    const p = planet(t);
    const e = earth(t);
    const d = Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]);
    if (d < closest) [closest, middle] = [d, t];
  }
  return { start, middle, end, closest };
}

/** The sky path through a spell, with `pad` days on either side: [jd, lon, lat] every `step`
    days, the longitude unwrapped so it runs on smoothly. */
export function skyPath(planet: At, earth: At, loop: Loop, pad: number, step = 1): number[][] {
  const out: number[][] = [];
  let last = Number.NaN;
  for (let t = loop.start - pad; t <= loop.end + pad; t += step) {
    let [lon, lat] = skyPlace(planet(t), earth(t));
    if (!Number.isNaN(last)) lon = last + wrap(lon - last);
    last = lon;
    out.push([t, lon, lat]);
  }
  return out;
}

/** Lines of sight from the Earth through the planet and on, for the picture in space: pairs of
    points (ecliptic AU), every `step` days through the spell and `pad` days round it. The far
    ends, `ends`, trace the loop as it looks against the stars. */
export function sightLines(
  planet: At,
  earth: At,
  loop: Loop,
  pad: number,
  step: number,
): { pairs: Float32Array; ends: Float32Array; planet: Float32Array; earth: Float32Array } {
  const pairs: number[] = [];
  const ends: number[] = [];
  const pp: number[] = [];
  const ep: number[] = [];
  for (let t = loop.start - pad; t <= loop.end + pad + 1e-9; t += step) {
    const p = planet(t);
    const e = earth(t);
    const d: Vector = [p[0] - e[0], p[1] - e[1], p[2] - e[2]];
    const l = Math.hypot(d[0], d[1], d[2]);
    const far = l + 0.5 * Math.hypot(p[0], p[1], p[2]) + 0.3;
    const end = [0, 1, 2].map((c) => e[c] + (d[c] / l) * far);
    pairs.push(...e, ...end);
    ends.push(...end);
    pp.push(...p);
    ep.push(...e);
  }
  return {
    pairs: new Float32Array(pairs),
    ends: new Float32Array(ends),
    planet: new Float32Array(pp),
    earth: new Float32Array(ep),
  };
}

const date = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", year: "numeric" });
const short = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short" });
const msOf = (jd: number) => (jd - 2440587.5) * 86400000;
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

/** The loop as a small picture of the sky: east to the left as when you face south, the
    height stretched so the loop shows. A dot every `mark` days, dated at the turns. */
export function loopSvg(path: readonly number[][], loop: Loop, mark = 14): string {
  const W = 300;
  const H = 130;
  const pad = 16;
  const lons = path.map((p) => p[1]);
  const lats = path.map((p) => p[2]);
  const [l0, l1] = [Math.min(...lons), Math.max(...lons)];
  const [b0, b1] = [Math.min(...lats), Math.max(...lats)];
  const sx = (W - 2 * pad) / Math.max(1e-6, l1 - l0);
  // Stretch the height, but at most eight times, so the loop keeps its shape.
  const sy = Math.min(8 * sx, (H - 2 * pad - 14) / Math.max(1e-6, b1 - b0));
  const x = (lon: number) => W - pad - (lon - l0) * sx;
  const mid = (H - 14) / 2;
  const y = (lat: number) => mid - (lat - (b0 + b1) / 2) * sy;
  const d = path
    .map((p, i) => `${i ? "L" : "M"}${x(p[1]).toFixed(1)} ${y(p[2]).toFixed(1)}`)
    .join("");
  const back = path.filter((p) => p[0] >= loop.start && p[0] <= loop.end);
  const dBack = back
    .map((p, i) => `${i ? "L" : "M"}${x(p[1]).toFixed(1)} ${y(p[2]).toFixed(1)}`)
    .join("");
  const dots = path
    .filter((_, i) => i % mark === 0)
    .map((p) => `<circle cx="${x(p[1]).toFixed(1)}" cy="${y(p[2]).toFixed(1)}" r="1.8"/>`)
    .join("");
  const at = (jd: number) =>
    path.reduce((a, b) => (Math.abs(b[0] - jd) < Math.abs(a[0] - jd) ? b : a));
  const label = (jd: number, cls: string) => {
    const p = at(jd);
    const tx = Math.max(30, Math.min(W - 30, x(p[1])));
    return `<text x="${tx.toFixed(1)}" y="${H - 4}" class="${cls}">${short.format(msOf(jd))}</text><line x1="${x(p[1]).toFixed(1)}" y1="${(y(p[2]) + 4).toFixed(1)}" x2="${tx.toFixed(1)}" y2="${H - 15}"/>`;
  };
  const first = path[0];
  const second = path[Math.min(path.length - 1, 4)];
  const arrow = `<path class="arrow" d="M${x(second[1]).toFixed(1)} ${y(second[2]).toFixed(1)}l${(x(second[1]) > x(first[1]) ? -7 : 7).toFixed(0)} -4v8z"/>`;
  return `<svg class="retro-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Løkka på himmelen", "The loop in the sky")}">
    <text x="${pad}" y="11" class="dir">${tr("øst", "east")}</text><text x="${W - pad}" y="11" class="dir w">${tr("vest", "west")}</text>
    <path class="path" d="${d}"/><path class="back" d="${dBack}"/>${dots}${arrow}
    <g class="turns">${label(loop.start, "t")}${label(loop.end, "t")}</g></svg>`;
}

/** The section «Sett fra jorda» for a planet: when it next walks backwards, with the loop.
    `inner` is true for Mercury and Venus, which do it as they pass between us and the Sun. */
export function retroHtml(
  name: string,
  loop: Loop,
  path: readonly number[][],
  inner: boolean,
  now: number,
): string {
  const weeks = Math.round((loop.end - loop.start) / 7);
  const going = loop.start <= now;
  const when = going
    ? tr(
        `<b>Akkurat nå går ${name} baklengs</b>, fra ${date.format(msOf(loop.start))} til ${date.format(msOf(loop.end))}.`,
        `<b>Right now ${name} is walking backwards</b>, from ${date.format(msOf(loop.start))} to ${date.format(msOf(loop.end))}.`,
      )
    : tr(
        `Neste gang går ${name} baklengs fra <b>${date.format(msOf(loop.start))}</b> til <b>${date.format(msOf(loop.end))}</b>, omtrent ${weeks} uker.`,
        `Next time ${name} walks backwards from <b>${date.format(msOf(loop.start))}</b> to <b>${date.format(msOf(loop.end))}</b>, about ${weeks} weeks.`,
      );
  const why = inner
    ? tr(
        `${name} går raskere rundt sola enn jorda. Når den tar oss igjen på innsiden og passerer mellom oss og sola (${date.format(msOf(loop.middle))}, ${nf2.format(loop.closest)} AU unna), ser det ut som den snur.`,
        `${name} goes round the Sun faster than the Earth. As it catches us up on the inside and passes between us and the Sun (${date.format(msOf(loop.middle))}, ${nf2.format(loop.closest)} AU away), it seems to turn back.`,
      )
    : tr(
        `Vanligvis vandrer ${name} østover blant stjernene. Men jorda går fortere, og når vi tar den igjen på innsiden (nærmest ${date.format(msOf(loop.middle))}, ${nf2.format(loop.closest)} AU unna), ser den ut til å gli bakover, slik en bil du kjører forbi ser ut til å rygge.`,
        `Usually ${name} drifts east among the stars. But the Earth is faster, and as we overtake it on the inside (closest on ${date.format(msOf(loop.middle))}, ${nf2.format(loop.closest)} AU away), it seems to slide backwards, as a car you overtake seems to reverse.`,
      );
  const span = Math.abs(path[path.length - 1][1] - path[0][1]);
  return `<div class="kicker" style="margin-top:14px">${tr("Sett fra jorda", "Seen from Earth")}</div>
    <p>${when} ${why}</p>
    ${loopSvg(path, loop)}
    <p class="note">${tr(
      `Banen blant stjernene i ${nf1.format(span)} grader, med en prikk for hver andre uke; den røde delen går baklengs. Høyden er forstørret.`,
      `The path among the stars over ${nf1.format(span)} degrees, a dot every two weeks; the red part runs backwards. The height is stretched.`,
    )}</p>
    <button type="button" class="btn" data-act="retro" aria-pressed="false">${tr("Vis hvorfor, i rommet", "Show why, in space")}</button>`;
}
