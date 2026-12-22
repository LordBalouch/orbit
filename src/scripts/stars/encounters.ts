/* ORBIT, level 3: who comes close to the Sun. From Gaia's positions and velocities, with the
   stars moving in straight lines (good for a few million years this close to home): the
   nearest passes, and which star is our nearest neighbour as time goes by. Only stars whose
   speed towards or away from us is measured count, since without it the path is not known; and
   speeds over 150 km/s are left out, as nearly all of them are bad measurements. Alpha
   Centauri A and B have no such speed in the catalogue, but Proxima, which goes with them,
   does. */

import { tr } from "../shared/language.ts";
import { type StarColumns, EPOCH, closestApproach, starAt } from "./catalogue.ts";
import { inYears, lightYears } from "./words.ts";

const MAX_KMS = 150;

interface Pass {
  i: number;
  /** Calendar year of the closest point, and the distance then (parsecs). */
  year: number;
  distance: number;
}

const speed = (S: StarColumns, i: number) =>
  Math.hypot(S.velocity[i * 3], S.velocity[i * 3 + 1], S.velocity[i * 3 + 2]);

/** Stars that can be followed: speed towards us measured, and not implausibly fast. */
const trusted = (S: StarColumns, radial: number, i: number) =>
  (S.flags[i] & radial) !== 0 && speed(S, i) < MAX_KMS;

/** The closest passes within `years` of `now`, nearer than `within` parsecs, nearest first. */
export function closePasses(
  S: StarColumns,
  radial: number,
  now: number,
  years = 2e6,
  within = 1,
  count = 8,
): Pass[] {
  const out: Pass[] = [];
  for (let i = 0; i < S.n; i++) {
    if (!trusted(S, radial, i)) continue;
    const c = closestApproach(S, i);
    if (c && c.distance < within && Math.abs(c.year - now) <= years)
      out.push({ i, year: c.year, distance: c.distance });
  }
  return out.sort((a, b) => a.distance - b.distance).slice(0, count);
}

/** Our nearest neighbour through time, from `from` to `to` (calendar years), checked every
    `step` years: when each one takes over, and how near it is then at its nearest. */
export function neighbours(
  S: StarColumns,
  radial: number,
  from: number,
  to: number,
  step = 500,
): Pass[] {
  // Only stars that are near now or will be: none farther than 8 parsecs gets near in time.
  const near: number[] = [];
  for (let i = 0; i < S.n; i++) if (S.distance[i] < 8 && trusted(S, radial, i)) near.push(i);
  const out: Pass[] = [];
  const at = [0, 0, 0];
  for (let y = from; y <= to; y += step) {
    let best = -1;
    let bd = Infinity;
    for (const i of near) {
      const d = Math.hypot(...starAt(S, i, y - EPOCH, at));
      if (d < bd) [bd, best] = [d, i];
    }
    const last = out[out.length - 1];
    if (best >= 0 && last?.i !== best) out.push({ i: best, year: y, distance: bd });
    else if (last && bd < last.distance) last.distance = bd;
  }
  return out;
}

/** The section «Hvem kommer nær sola?». */
export function encountersHtml(
  passes: readonly Pass[],
  line: readonly Pass[],
  name: (i: number) => string,
  now: number,
  span: number,
): string {
  const row = (p: Pass, small: string) =>
    `<li><button type="button" data-act="encounter" data-k="${p.i}" data-y="${Math.round(p.year)}"><span>${name(p.i)}</span><small>${small}</small></button></li>`;
  return `<div class="kicker spaced">${tr("Hvem kommer nær sola?", "Who comes close to the Sun?")}</div>
    <p class="muted">${tr(
      "Stjernene beveger seg, så naboene skifter. Regnet ut fra Gaias farter, med stjernene i rette linjer. Klikk for å spole dit og låse kameraet på stjernen.",
      "The stars move, so the neighbours change. Worked out from Gaia's speeds, with the stars in straight lines. Click to wind time there and lock the camera on the star.",
    )}</p>
    <ul class="list">${passes
      .map((p) =>
        row(
          p,
          `${lightYears(p.distance)} ${inYears(p.year - now)}${Math.abs(p.year - now) > span ? ` · ${tr("utenfor spolingen", "beyond the time slider")}` : ""}`,
        ),
      )
      .join("")}</ul>
    <div class="kicker spaced">${tr("Nærmeste nabo gjennom tiden", "The nearest neighbour through time")}</div>
    <ul class="list">${line
      .map((p) =>
        row(
          p,
          `${tr("fra", "from")} ${inYears(p.year - now)} · ${tr("nærmest", "nearest")} ${lightYears(p.distance)}`,
        ),
      )
      .join("")}</ul>
    <p class="note">${tr(
      "Gliese 710 går gjennom Oorts sky av kometer om 1,3 millioner år, og kan sende noen av dem innover.",
      "Gliese 710 passes through the Oort cloud of comets in 1.3 million years, and may send some of them inwards.",
    )}</p>`;
}
