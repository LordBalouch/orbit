/* ORBIT, level 2: throw a stone. Click in space to put a stone there and drag to give it speed;
   its path is worked out step by step with the Sun and all eight planets pulling on it (the
   planets move on their orbits as it flies, but do not feel the stone). It may settle into an
   orbit, swing past Jupiter and be flung out, fall into the Sun or hit a planet. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./kepler.ts";

/** The Sun's GM in AU³ a day². */
export const MU_SUN = 0.01720209895 ** 2;
const SUN_R_AU = 6.957e5 / 149597870.7;
const AU_DAY_KMS = 149597870.7 / 86400;

interface Puller {
  /** GM (AU³/day²), radius (AU) and where it is at a Julian day. */
  mu: number;
  r: number;
  at: (jd: number) => Vector;
}

type Ending = "orbit" | "escape" | "sun" | "planet";

export interface Flight {
  /** x, y, z every point, and the Julian day of each. */
  path: Float32Array;
  times: Float64Array;
  ending: Ending;
  /** The planet hit or passed closest (index), and how close (AU). */
  near: number;
  nearest: number;
  /** When it ended (Julian day), if it hit something or left. */
  endAt: number;
}

/** Follows a stone from `r0` with velocity `v0` (AU/day) from `t0` for `days`, the Sun at the
    origin and the `pullers` moving. Velocity Verlet, with the step shortened near anything. */
export function fly(
  r0: Vector,
  v0: Vector,
  t0: number,
  days: number,
  pullers: readonly Puller[],
  maxPoints = 3000,
): Flight {
  const r: Vector = [...r0];
  const v: Vector = [...v0];
  const pts: number[] = [...r];
  const ts: number[] = [t0];
  let t = t0;
  let near = -1;
  let nearest = Infinity;
  let ending: Ending = "orbit";
  const where = pullers.map((p) => p.at(t));
  const accel = (pos: Vector, out: Vector): number => {
    // Returns the time scale (days) of the strongest pull, to size the next step.
    const d = Math.hypot(pos[0], pos[1], pos[2]);
    let scale = Math.sqrt(d ** 3 / MU_SUN);
    const s = -MU_SUN / d ** 3;
    out[0] = s * pos[0];
    out[1] = s * pos[1];
    out[2] = s * pos[2];
    pullers.forEach((p, k) => {
      const q = where[k];
      const dx = pos[0] - q[0];
      const dy = pos[1] - q[1];
      const dz = pos[2] - q[2];
      const e = Math.hypot(dx, dy, dz);
      if (e < nearest) [nearest, near] = [e, k];
      const f = -p.mu / e ** 3;
      out[0] += f * dx;
      out[1] += f * dy;
      out[2] += f * dz;
      scale = Math.min(scale, Math.sqrt(e ** 3 / p.mu));
    });
    return scale;
  };
  const a: Vector = [0, 0, 0];
  let scale = accel(r, a);
  // Keep a point about every `every` days, so a long flight stays within maxPoints.
  const every = days / maxPoints;
  let lastKept = t0;
  while (t < t0 + days) {
    const dt = Math.min(5, Math.max(1e-4, 0.03 * scale));
    for (let c = 0; c < 3; c++) {
      v[c] += 0.5 * dt * a[c];
      r[c] += dt * v[c];
    }
    t += dt;
    pullers.forEach((p, k) => (where[k] = p.at(t)));
    scale = accel(r, a);
    for (let c = 0; c < 3; c++) v[c] += 0.5 * dt * a[c];
    const d = Math.hypot(r[0], r[1], r[2]);
    let hit = -1;
    pullers.forEach((p, k) => {
      const q = where[k];
      if (Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2]) < p.r) hit = k;
    });
    const energy = 0.5 * (v[0] ** 2 + v[1] ** 2 + v[2] ** 2) - MU_SUN / d;
    if (d < SUN_R_AU) ending = "sun";
    else if (hit >= 0) [ending, near, nearest] = ["planet", hit, 0];
    else if (d > 60 && energy > 0) ending = "escape";
    if (ending !== "orbit" || t - lastKept >= every) {
      pts.push(...r);
      ts.push(t);
      lastKept = t;
    }
    if (ending !== "orbit") break;
  }
  return {
    path: new Float32Array(pts),
    times: Float64Array.from(ts),
    ending,
    near,
    nearest,
    endAt: t,
  };
}

/** Where the stone is at `jd` along a flight, or null before it starts or after it ends. */
export function stoneAt(f: Flight, jd: number): Vector | null {
  const ts = f.times;
  if (jd < ts[0] || jd > ts[ts.length - 1]) return null;
  let lo = 0;
  let hi = ts.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (ts[mid] <= jd) lo = mid;
    else hi = mid;
  }
  const u = (jd - ts[lo]) / Math.max(1e-9, ts[hi] - ts[lo]);
  const p = f.path;
  return [0, 1, 2].map((c) => p[lo * 3 + c] + (p[hi * 3 + c] - p[lo * 3 + c]) * u) as Vector;
}

/** A speed in AU a day as km/s. */
export const kms = (auPerDay: number): number => auPerDay * AU_DAY_KMS;

const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

/** What happened, in words. `names` are the planets' names. */
export function endingWords(f: Flight, names: readonly string[], years: number): string {
  const close =
    f.near >= 0 && f.nearest < 0.5 && f.ending !== "planet"
      ? tr(
          ` Den var nærmest ${names[f.near]}, ${nf2.format(f.nearest)} AU unna.`,
          ` It came closest to ${names[f.near]}, ${nf2.format(f.nearest)} AU away.`,
        )
      : "";
  switch (f.ending) {
    case "sun":
      return tr("Steinen falt inn i sola.", "The stone fell into the Sun.");
    case "planet":
      return tr(`Steinen traff ${names[f.near]}!`, `The stone hit ${names[f.near]}!`);
    case "escape":
      return (
        tr(
          "Steinen slapp fri og forsvinner ut av solsystemet for godt.",
          "The stone broke free and is leaving the solar system for good.",
        ) + close
      );
    default:
      return (
        tr(
          `Steinen går i bane rundt sola de ${nf1.format(years)} årene vi følger den.`,
          `The stone stays in orbit round the Sun for the ${nf1.format(years)} years we follow it.`,
        ) + close
      );
  }
}

/** The section «Kast en stein». */
export function throwHtml(on: boolean, result: string): string {
  return `<div class="kicker" style="margin-top:16px">${tr("Kast en stein", "Throw a stone")}</div>
    <p>${tr(
      "Trykk på knappen, klikk et sted i rommet og dra for å kaste. Jo lenger du drar, jo fortere går steinen. Sola og alle planetene trekker i den mens den flyr.",
      "Press the button, click somewhere in space and drag to throw. The further you drag, the faster the stone goes. The Sun and all the planets pull on it as it flies.",
    )}</p>
    <button type="button" class="btn" data-act="throw" aria-pressed="${on}">${on ? tr("Ferdig å kaste", "Done throwing") : tr("Kast en stein", "Throw a stone")}</button>
    <p class="note" data-throw-out>${result}</p>`;
}
