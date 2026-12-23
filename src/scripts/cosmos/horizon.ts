/* ORBIT level 6: «Grensen vi aldri når». Light we send today spreads at the speed of light, but
   space grows under it, faster and faster since dark energy took over. Followed into the far
   future it gets no further than the cosmic event horizon, about 16.7 billion light years away
   now (comoving). Galaxies beyond it we can see, but never reach, and what happens there today
   we will never see. Also the Hubble sphere, where things move away at the speed of light now.

   The future: da/dt = a H(a) from today (a = 1) to a = 10⁴, with the same Planck values as the
   rest of the level; light covers dχ = c dt / a. */

import { LOCALE, tr } from "../shared/language.ts";
import {
  DARK_ENERGY,
  HORIZON,
  HUBBLE,
  LIGHT_SPEED_KMS,
  MATTER,
  MLY_PER_MPC,
  RADIATION,
  comoving,
} from "./cosmology.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const HUBBLE_GYR = 977.792221 / HUBBLE;
const HUBBLE_MPC = LIGHT_SPEED_KMS / HUBBLE;

/** H(a)/H0. */
const e = (a: number) => Math.sqrt(RADIATION / a ** 4 + MATTER / a ** 3 + DARK_ENERGY);

// (Gyr from now, comoving Mpc reached by light sent today), by the midpoint rule in log(a).
const STEPS = 6000;
const TIMES = new Float64Array(STEPS + 1);
const REACH = new Float64Array(STEPS + 1);
{
  const top = Math.log(1e4);
  let t = 0;
  let chi = 0;
  let previous = 1;
  for (let k = 1; k <= STEPS; k++) {
    const a = Math.exp((top * k) / STEPS);
    const h = Math.log(a) - Math.log(previous);
    // dt = da / (a H) = d(ln a) / H; dχ = c dt / a.
    const mid = Math.sqrt(a * previous);
    t += h / e(mid);
    chi += h / (mid * e(mid));
    TIMES[k] = t * HUBBLE_GYR;
    REACH[k] = chi * HUBBLE_MPC;
    previous = a;
  }
}

/** The cosmic event horizon now, comoving Mpc. */
export const EVENT_HORIZON = REACH[STEPS];
/** The Hubble sphere now: things beyond it move away faster than light, Mpc. */
export const HUBBLE_SPHERE = HUBBLE_MPC;

/** How far (comoving Mpc) light sent today has got after a number of Gyr. */
export function reachAfter(gyr: number): number {
  if (gyr <= 0) return 0;
  if (gyr >= TIMES[STEPS]) return REACH[STEPS];
  let lo = 0;
  let hi = STEPS;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (TIMES[mid] < gyr) lo = mid;
    else hi = mid;
  }
  return REACH[lo] + ((REACH[hi] - REACH[lo]) * (gyr - TIMES[lo])) / (TIMES[hi] - TIMES[lo]);
}

/** The scale factor (1 today) a number of Gyr from now. */
export function scaleAfter(gyr: number): number {
  if (gyr <= 0) return 1;
  let lo = 0;
  let hi = STEPS;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (TIMES[mid] < gyr) lo = mid;
    else hi = mid;
  }
  return Math.exp((Math.log(1e4) * hi) / STEPS);
}

/** How far out (comoving Mpc) galaxies can still be, so many Gyr from now, for light they send
    then to reach us: the event horizon left. */
export const contactAfter = (gyr: number): number => EVENT_HORIZON - reachAfter(gyr);

/** The redshift of a source now at a comoving distance (Mpc). */
export function redshiftAt(mpc: number): number {
  let lo = 0;
  let hi = 1100;
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2;
    if (comoving(mid) < mpc) lo = mid;
    else hi = mid;
  }
  return lo;
}

const gly = (mpc: number) => fmt1.format((mpc * MLY_PER_MPC) / 1000);

/** Where the signal is after so many Gyr. */
export function signalOut(gyr: number): string {
  const r = reachAfter(gyr);
  return `<table class="travel">
      <tr><td>${tr("Tid siden vi sendte", "Time since we sent it")}</td><td><b>${fmt1.format(gyr)}</b> ${tr("milliarder år", "billion years")}</td></tr>
      <tr><td>${tr("Lyset er kommet", "The light has reached")}</td><td><b>${gly(r)}</b> ${tr("milliarder lysår (målt i dag)", "billion light years (measured today)")}</td></tr>
      <tr><td>${tr("Av veien til grensen", "Of the way to the border")}</td><td>${fmt.format(Math.floor((100 * r) / EVENT_HORIZON))} %</td></tr>
    </table>`;
}

/** The box in the overview. `quasarsBeyond` of `quasars` on the map lie beyond the horizon. */
export function horizonHtml(quasarsBeyond: number, quasars: number, playing: boolean): string {
  const beyond = 1 - (EVENT_HORIZON / HORIZON) ** 3;
  return `<div class="kicker spaced">${tr("Grensen vi aldri når", "The border we never reach")}</div>
    <p class="muted">${tr(
      `Lys vi sender i dag, kommer aldri lenger enn til galakser som nå er <b>${gly(EVENT_HORIZON)} milliarder lysår</b> unna (den røde kula). Rommet bak vokser fortere enn lyset tar det igjen. Innenfor ligger under 5 % av det vi kan se. Resten, ${fmt.format(100 * beyond)} % av galaksene, ser vi, men når dem aldri, og det som skjer der i dag, får vi aldri se.`,
      `Light we send today never gets further than galaxies now <b>${gly(EVENT_HORIZON)} billion light years</b> away (the red sphere). The space beyond grows faster than light can catch up. Inside lies under 5% of what we can see. The rest, ${fmt.format(100 * beyond)}% of the galaxies, we see but never reach, and what happens there today we will never see.`,
    )}</p>
    <div class="row life-presets"><button type="button" class="btn" data-act="horizon-send">${playing ? tr("❚❚ Pause", "❚❚ Pause") : tr("▶ Send et lyssignal", "▶ Send a light signal")}</button><button type="button" class="btn ghost" data-act="horizon-off">${tr("Skjul kulene", "Hide the spheres")}</button></div>
    <div data-horizon-out>${signalOut(0)}</div>
    <table class="travel">
      <tr><td>${tr("Farten er lik lysfarten nå", "Moving away at light speed now")}</td><td>${gly(HUBBLE_SPHERE)} ${tr("mrd. lysår (blå)", "bn light years (blue)")}</td></tr>
      <tr><td>${tr("Grensen vi aldri når", "The border we never reach")}</td><td>${gly(EVENT_HORIZON)} ${tr("mrd. lysår, z ≈", "bn light years, z ≈")} ${fmt1.format(redshiftAt(EVENT_HORIZON))}</td></tr>
      <tr><td>${tr("Kanten av det vi ser", "The edge of what we see")}</td><td>${gly(HORIZON)} ${tr("mrd. lysår", "bn light years")}</td></tr>
      <tr><td>${tr("Kvasarer bak grensen", "Quasars beyond the border")}</td><td>${fmt.format(quasarsBeyond)} ${tr("av", "of")} ${fmt.format(quasars)}</td></tr>
    </table>
    <p class="note">${tr(
      "Galakser mellom den blå og den røde kula fjerner seg raskere enn lyset nå, men lyset vårt når dem likevel, fordi utvidelsen per lysår blir mindre etter hvert. Alle avstander er der tingene er nå. Regnet med Planck 2018 og mørk energi som holder seg lik.",
      "Galaxies between the blue and the red sphere move away faster than light now, but our light still reaches them, because the expansion per light year grows smaller with time. All distances are where things are now. Worked out with Planck 2018 and dark energy that stays the same.",
    )}</p>`;
}
