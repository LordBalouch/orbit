/* ORBIT level 4: «Supernovatelleren». The Milky Way makes about 1.63 supernovae a century
   (Rozwadowska, Vissani and Cappellaro 2021), yet nobody has seen one by eye since Kepler's in
   1604. Each press runs time forward and draws supernovae at that rate (Poisson), placed in an
   exponential disc (scale length 2.9 kpc, out to 16 kpc). Three in four are core collapses
   (peak M_V ≈ −16.5 ± 1, close to the plane) and one in four type Ia (M_V ≈ −19.3, a thicker
   layer). The dust dims them by 1 magnitude per kpc in the plane near the Sun, thickening inwards
   with scale length 3.5 kpc (which gives some 33 magnitudes towards the centre, close to the
   measured 30) and thinning with height (scale height 120 pc), summed along the line of sight;
   m = M + 5·log10(d / 10 pc) + A. Brighter than magnitude 6 is seen
   by eye; brighter than −4, by day, like Venus. */

import { LOCALE, tr } from "../shared/language.ts";

export const PER_CENTURY = 1.63;
const SCALE_KPC = 2.9;
const EDGE_KPC = 16;
const SUN_X = -8.2;
const DUST_PER_KPC = 1;
const DUST_HEIGHT = 0.12;
const DUST_LENGTH = 3.5;
const EYE = 6;
const DAY = -4;

interface Blast {
  x: number;
  y: number;
  /** Apparent magnitude seen from the Sun. */
  m: number;
  year: number;
}

interface Counter {
  years: number;
  blasts: Blast[];
  seed: number;
}

export const newCounter = (): Counter => ({ years: 0, blasts: [], seed: 31_415_926 });

function next(c: Counter): number {
  c.seed = (c.seed * 16807) % 2147483647;
  return c.seed / 2147483647;
}

function gauss(c: Counter): number {
  return Math.sqrt(-2 * Math.log(Math.max(next(c), 1e-12))) * Math.cos(2 * Math.PI * next(c));
}

/** Magnitudes of dust between the Sun and the point (x, y, z), kpc, summed in 60 steps. */
export function dustTo(x: number, y: number, z: number): number {
  const d = Math.hypot(x - SUN_X, y, z);
  const steps = 60;
  let sum = 0;
  for (let i = 0; i < steps; i++) {
    const f = (i + 0.5) / steps;
    const r = Math.hypot(SUN_X + (x - SUN_X) * f, y * f);
    sum += Math.exp(-(r + SUN_X) / DUST_LENGTH) * Math.exp(-Math.abs(z * f) / DUST_HEIGHT);
  }
  return (DUST_PER_KPC * d * sum) / steps;
}

/** How bright a supernova of absolute magnitude M looks from d kpc behind A magnitudes of dust. */
export const peakSeen = (M: number, d: number, A: number): number =>
  M + 5 * Math.log10(d * 100) + A;

function blast(c: Counter, year: number): Blast {
  let r = EDGE_KPC + 1;
  while (r > EDGE_KPC) r = -SCALE_KPC * Math.log(Math.max(next(c) * next(c), 1e-12));
  const a = next(c) * Math.PI * 2;
  const ia = next(c) < 0.25;
  const x = r * Math.cos(a);
  const y = r * Math.sin(a);
  const z = gauss(c) * (ia ? 0.35 : 0.08);
  const M = ia ? -19.3 : -16.5 + gauss(c);
  const d = Math.max(0.05, Math.hypot(x - SUN_X, y, z));
  return { x, y, year, m: peakSeen(M, d, dustTo(x, y, z)) };
}

/** Run time forward by `years`, drawing supernovae at the Milky Way's rate. */
export function runYears(c: Counter, years: number): void {
  const rate = PER_CENTURY / 100;
  let t = c.years;
  const end = c.years + years;
  for (;;) {
    t += -Math.log(Math.max(next(c), 1e-12)) / rate;
    if (t > end) break;
    c.blasts.push(blast(c, t));
  }
  c.years = end;
}

export const seenByEye = (b: Blast): boolean => b.m < EYE;
const seenByDay = (b: Blast): boolean => b.m < DAY;

function mapSvg(c: Counter): string {
  const k = 130 / EDGE_KPC;
  const dot = (b: Blast): string => {
    const cx = (150 + b.x * k).toFixed(1);
    const cy = (140 - b.y * k).toFixed(1);
    const age = Math.min(1, (c.years - b.year) / 2000);
    const o = (1 - 0.7 * age).toFixed(2);
    return seenByEye(b)
      ? `<circle cx="${cx}" cy="${cy}" r="${seenByDay(b) ? 5 : 3.5}" class="sn-seen" opacity="${o}"/>`
      : `<circle cx="${cx}" cy="${cy}" r="3" class="sn-hidden" opacity="${o}"/>`;
  };
  return `<svg class="sn-map" viewBox="0 0 300 280" role="img" aria-label="${tr("Supernovaer i Melkeveien sett ovenfra", "Supernovae in the Milky Way seen from above")}">
    <defs><radialGradient id="sn-disc"><stop offset="0" stop-color="#fde68a" stop-opacity="0.35"/><stop offset="0.35" stop-color="#93c5fd" stop-opacity="0.12"/><stop offset="1" stop-color="#93c5fd" stop-opacity="0"/></radialGradient></defs>
    <circle cx="150" cy="140" r="130" fill="url(#sn-disc)"/>
    ${c.blasts.map(dot).join("")}
    <circle cx="${150 + SUN_X * k}" cy="140" r="3.5" class="pp-sun"/><text x="${150 + SUN_X * k}" y="156" text-anchor="middle" class="rc-tick">${tr("Sola", "the Sun")}</text>
    <circle cx="8" cy="268" r="3.5" class="sn-seen"/><text x="16" y="271" class="rc-tick">${tr("sett med øyet", "seen by eye")}</text>
    <circle cx="112" cy="268" r="3" class="sn-hidden"/><text x="120" y="271" class="rc-tick">${tr("skjult av støv", "hidden by dust")}</text></svg>`;
}

/** The part that changes as time runs. */
export function supernovaOut(c: Counter): string {
  const whole = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
  const seen = c.blasts.filter(seenByEye).length;
  const day = c.blasts.filter(seenByDay).length;
  const share = c.blasts.length > 0 ? Math.round((seen / c.blasts.length) * 100) : 0;
  return `${mapSvg(c)}<table class="travel">
    <tr><td>${tr("Tid spolt fram", "Time run forward")}</td><td>${whole.format(c.years)} ${tr("år", "years")}</td></tr>
    <tr><td>${tr("Supernovaer", "Supernovae")}</td><td>${c.blasts.length}</td></tr>
    <tr><td>${tr("Sett med øyet", "Seen by eye")}</td><td>${seen}${c.blasts.length > 0 ? `, ${share} %` : ""}</td></tr>
    <tr><td>${tr("Synlige om dagen", "Visible by day")}</td><td>${day}</td></tr></table>`;
}

/** The box. */
export function supernovaHtml(c: Counter): string {
  return `<div class="kicker spaced">${tr("Supernovatelleren", "The supernova counter")}</div>
    <p class="muted">${tr(
      "Melkeveien lager rundt 1,6 supernovaer hvert hundreår, men ingen har sett en med øyet siden Kepler i 1604. Spol fram tiden og se hvor mange av dem støvet skjuler.",
      "The Milky Way makes about 1.6 supernovae every century, but nobody has seen one by eye since Kepler in 1604. Run time forward and see how many of them the dust hides.",
    )}</p>
    <div class="row"><button type="button" class="btn" data-act="sn-run" data-years="100">${tr("+100 år", "+100 years")}</button><button type="button" class="btn" data-act="sn-run" data-years="1000">${tr("+1000 år", "+1,000 years")}</button><button type="button" class="btn ghost" data-act="sn-reset">${tr("Start på nytt", "Start again")}</button></div>
    <div data-sn-out>${supernovaOut(c)}</div>
    <p class="note">${tr(
      "Sett med øyet i historien: 185, 1006, 1054 (Krabbetåken), 1181, 1572 (Tycho) og 1604 (Kepler). Cassiopeia A rundt 1680 og G1.9+0.3 rundt 1900 eksploderte uten at noen så dem, bak støvet. Neste gang vil nøytrinodetektorene merke den uansett, timer før lyset kommer.",
      "Seen by eye in history: 185, 1006, 1054 (the Crab Nebula), 1181, 1572 (Tycho) and 1604 (Kepler). Cassiopeia A around 1680 and G1.9+0.3 around 1900 exploded without anyone seeing them, behind the dust. Next time the neutrino detectors will notice anyway, hours before the light arrives.",
    )}</p>`;
}
