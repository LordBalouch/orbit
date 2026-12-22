/* ORBIT, level 2: the Sun wobbles. The planets pull on the Sun as it pulls on them, and the Sun
   and the planets all go round their common centre of mass, the barycentre. Jupiter pulls
   hardest: on its own it would swing the Sun round a point just outside its surface every 11.9
   years. Saturn, Uranus and Neptune add their own swings, so the Sun's path is a looping
   scrawl. A star that wobbles is how most of the first planets round other stars were found.

   The masses are the planets' (and the Earth's with the Moon's) as fractions of the Sun's, from
   the IAU's system of astronomical constants. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./kepler.ts";

type At = (jd: number) => Vector;

/** The Sun's mass over each planet's (the Earth with the Moon). */
export const MASS_RATIO: Readonly<Record<string, number>> = {
  Mercury: 6023600,
  Venus: 408523.71,
  Earth: 328900.56,
  Mars: 3098708,
  Jupiter: 1047.3486,
  Saturn: 3497.898,
  Uranus: 22902.98,
  Neptune: 19412.26,
};

const SUN_R_AU = 6.957e8 / 1.495978707e11;
const AU_PER_DAY_MS = 1.495978707e11 / 86400;

interface Puller {
  name: string;
  at: At;
}

/** Where the Sun's centre is from the barycentre (ecliptic AU) at `jd`. */
export function sunOffset(list: readonly Puller[], jd: number): Vector {
  const out: Vector = [0, 0, 0];
  let total = 1;
  for (const p of list) {
    const m = 1 / (MASS_RATIO[p.name] ?? Infinity);
    if (!m) continue;
    const r = p.at(jd);
    total += m;
    for (let c = 0; c < 3; c++) out[c] -= m * r[c];
  }
  return [out[0] / total, out[1] / total, out[2] / total];
}

/** The barycentre seen from the Sun's centre (AU) from `from` to `to` every `step` days, as
    x, y, z triples: the path the page draws round the Sun. */
export function baryPath(
  list: readonly Puller[],
  from: number,
  to: number,
  step = 10,
): Float32Array {
  const n = Math.floor((to - from) / step) + 1;
  const out = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const o = sunOffset(list, from + k * step);
    out.set([-o[0], -o[1], -o[2]], k * 3);
  }
  return out;
}

/** How far the Sun's centre is from the barycentre, in solar radii, and how fast the Sun moves
    round it (m/s). */
export function wobbleNow(list: readonly Puller[], jd: number): { radii: number; speed: number } {
  const a = sunOffset(list, jd - 0.5);
  const b = sunOffset(list, jd + 0.5);
  const o = sunOffset(list, jd);
  return {
    radii: Math.hypot(o[0], o[1], o[2]) / SUN_R_AU,
    speed: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * AU_PER_DAY_MS,
  };
}

/** The wobble one planet alone would give: the swing (solar radii) and the speed (m/s), for a
    circular orbit of radius `a` AU and period `days`. */
export function oneWobble(name: string, a: number, days: number): { radii: number; speed: number } {
  const m = 1 / MASS_RATIO[name];
  const r = (a * m) / (1 + m);
  return { radii: r / SUN_R_AU, speed: ((2 * Math.PI * r) / days) * AU_PER_DAY_MS };
}

const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

/** The Sun's path round the barycentre seen from above, with the Sun's disc drawn where it is
    now: `path` is from `baryPath` (the barycentre seen from the Sun), `now` the point today. */
export function wobbleSvg(path: Float32Array, now: Vector, years: [number, number]): string {
  const S = 220;
  const R = 2.4 * SUN_R_AU;
  const k = S / 2 / R;
  // Drawn round the barycentre: the Sun is at minus the barycentre's place.
  const x = (v: number) => (S / 2 - v * k).toFixed(1);
  const y = (v: number) => (S / 2 + v * k).toFixed(1);
  let d = "";
  for (let i = 0; i < path.length; i += 3) d += `${i ? "L" : "M"}${x(path[i])} ${y(path[i + 1])}`;
  const sun = `<circle class="sun" cx="${x(now[0])}" cy="${y(now[1])}" r="${(SUN_R_AU * k).toFixed(1)}"/>`;
  return `<svg class="wobble-svg" viewBox="0 0 ${S} ${S}" role="img" aria-label="${tr("Solas bane rundt tyngdepunktet", "The Sun's path round the centre of mass")}">
    ${sun}<path class="path" d="${d}"/>
    <circle class="now" cx="${x(now[0])}" cy="${y(now[1])}" r="2.5"/>
    <path class="bary" d="M${S / 2 - 5} ${S / 2}h10M${S / 2} ${S / 2 - 5}v10"/>
    <text x="6" y="${S - 6}">${years[0]}–${years[1]}</text></svg>`;
}

/** The section «Sola vugger» in the Sun's panel. */
export function wobbleHtml(
  now: { radii: number; speed: number },
  svg: string,
  on: boolean,
): string {
  const jup = oneWobble("Jupiter", 5.2026, 4332.59);
  const earth = oneWobble("Earth", 1, 365.256);
  return `<div class="kicker" style="margin-top:14px">${tr("Sola vugger", "The Sun wobbles")}</div>
    <p>${tr(
      `Sola står ikke stille. Planetene trekker i den slik den trekker i dem, og alt sammen går rundt et felles tyngdepunkt. Jupiter drar mest: alene ville den svinge sola rundt et punkt ${nf2.format(jup.radii)} solradier fra sentrum, én runde på 11,9 år. Saturn, Uranus og Neptun legger til sine svinger, så banen blir en løkketegning.`,
      `The Sun does not stand still. The planets pull on it as it pulls on them, and everything goes round a common centre of mass. Jupiter pulls hardest: on its own it would swing the Sun round a point ${nf2.format(jup.radii)} solar radii from its centre, once every 11.9 years. Saturn, Uranus and Neptune add their own swings, so the path becomes a looping scrawl.`,
    )}</p>
    ${svg}
    <p>${tr(
      `Nå ligger tyngdepunktet <b>${nf1.format(now.radii)} solradier</b> fra solas sentrum, ${now.radii > 1 ? "utenfor overflaten" : "inne i sola"}, og sola beveger seg rundt det med <b>${nf0.format(now.speed)} m/s</b>, omtrent som en syklist.`,
      `Right now the centre of mass is <b>${nf1.format(now.radii)} solar radii</b> from the Sun's centre, ${now.radii > 1 ? "outside its surface" : "inside the Sun"}, and the Sun moves round it at <b>${nf0.format(now.speed)} m/s</b>, about as fast as a cyclist.`,
    )}</p>
    <p>${tr(
      `Slik fant vi de første planetene rundt andre sollignende stjerner. En stjerne som vugger, skifter farge ørlite fram og tilbake når den beveger seg mot oss og bort. Jupiter får sola til å vugge ${nf1.format(jup.speed)} m/s, jorda bare ${nf0.format(earth.speed * 100)} cm/s. Den første, 51 Pegasi b, ble funnet slik i 1995 og ga Nobelprisen i 2019. Mange flere finner du på nivå 3.`,
      `This is how the first planets round other Sun-like stars were found. A star that wobbles shifts its colour ever so slightly back and forth as it moves towards us and away. Jupiter makes the Sun wobble at ${nf1.format(jup.speed)} m/s, the Earth at only ${nf0.format(earth.speed * 100)} cm/s. The first, 51 Pegasi b, was found this way in 1995 and won the Nobel Prize in 2019. You will find many more on level 3.`,
    )}</p>
    <button type="button" class="btn" data-act="wobble" aria-pressed="${on}">${on ? tr("Skjul vuggingen", "Hide the wobble") : tr("Vis vuggingen", "Show the wobble")}</button>
    <p class="note">${tr("Tegningen viser solas sentrum rundt tyngdepunktet (krysset) sett ovenfra; skiva er sola i dag. I rommet tegnes tyngdepunktets vei rundt sola, og klokka går 100 døgn i sekundet.", "The drawing shows the Sun's centre round the centre of mass (the cross) seen from above; the disc is the Sun today. In space the path of the centre of mass round the Sun is drawn, and the clock runs 100 days a second.")}</p>`;
}
