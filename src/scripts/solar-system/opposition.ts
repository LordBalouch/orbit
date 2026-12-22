/* ORBIT, level 2: when an outer planet is best placed. At opposition the Earth passes between
   the Sun and the planet: the planet rises as the Sun sets, is up all night, and is about as
   close and as bright as it gets that year. Mars's orbit is so oval that some oppositions are
   far better than others: the best come every 15 or 17 years. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./kepler.ts";

type At = (jd: number) => Vector;
const DEG = 180 / Math.PI;
const wrap = (x: number) => ((x + 540) % 360) - 180;
const AU_KM = 149597870.7;

/** How far ahead of the Earth the planet is round the Sun (degrees, −180 to 180). */
const ahead = (p: Vector, e: Vector) =>
  wrap((Math.atan2(p[1], p[0]) - Math.atan2(e[1], e[0])) * DEG);

export interface Opposition {
  jd: number;
  /** Distance from the Earth (AU). */
  distance: number;
}

/** The oppositions of an outer planet between `from` and `to`: the moments the Earth overtakes
    it, the two lined up on the same side of the Sun. */
export function oppositions(planet: At, earth: At, from: number, to: number): Opposition[] {
  const out: Opposition[] = [];
  let prev = ahead(planet(from), earth(from));
  for (let t = from + 1; t <= to; t++) {
    const cur = ahead(planet(t), earth(t));
    // The Earth catches up: the planet goes from ahead (+) to behind (−), through 0.
    if (prev > 0 && cur <= 0 && prev - cur < 90) {
      let lo = t - 1;
      let hi = t;
      for (let k = 0; k < 30; k++) {
        const mid = (lo + hi) / 2;
        if (ahead(planet(mid), earth(mid)) > 0) lo = mid;
        else hi = mid;
      }
      const p = planet(lo);
      const e = earth(lo);
      out.push({ jd: lo, distance: Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]) });
    }
    prev = cur;
  }
  return out;
}

/** The size of a ball of radius `rKm` seen from `au` away, in seconds of arc. */
export const arcsec = (rKm: number, au: number): number => ((2 * rKm) / (au * AU_KM)) * DEG * 3600;

const msOf = (jd: number) => (jd - 2440587.5) * 86400000;
const date = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long", year: "numeric" });
const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

/** The section «Best å se» for an outer planet: the next opposition, and for Mars the next
    few, the closest marked. `rKm` is the planet's radius. */
export function oppositionHtml(
  name: string,
  list: readonly Opposition[],
  rKm: number,
  isMars: boolean,
): string {
  const next = list[0];
  if (!next) return "";
  const km = next.distance * AU_KM;
  const size = arcsec(rKm, next.distance);
  const best = list.reduce((a, b) => (b.distance < a.distance ? b : a));
  const rows = isMars
    ? `<ul class="list">${list
        .map(
          (o) =>
            `<li><span>${date.format(msOf(o.jd))}${o === best ? ` · <b>${tr("best", "best")}</b>` : ""}</span><small>${nf2.format(o.distance)} AU · ${nf0.format(arcsec(rKm, o.distance))}″</small></li>`,
        )
        .join("")}</ul>`
    : "";
  return `<div class="kicker" style="margin-top:14px">${tr("Best å se", "Best seen")}</div>
    <p>${tr(
      `Neste <b>opposisjon</b> er <b>${date.format(msOf(next.jd))}</b>. Da står jorda mellom sola og ${name}, så den står opp når sola går ned og er oppe hele natten. Den er ${nf0.format(km / 1e6)} millioner km unna og ${nf0.format(size)} buesekunder bred i kikkerten.`,
      `The next <b>opposition</b> is on <b>${date.format(msOf(next.jd))}</b>. The Earth then stands between the Sun and ${name}, so it rises as the Sun sets and is up all night. It is ${nf0.format(km / 1e6)} million km away and ${nf0.format(size)} seconds of arc across in a telescope.`,
    )}</p>
    ${
      isMars
        ? `<p>${tr(
            "Mars' bane er så oval at noen opposisjoner er mye bedre enn andre. De beste kommer hver 15. eller 17. år, når vi tar den igjen nær dens punkt nærmest sola:",
            "Mars's orbit is so oval that some oppositions are much better than others. The best come every 15 or 17 years, when we overtake it near its closest point to the Sun:",
          )}</p>${rows}`
        : ""
    }
    <button type="button" class="btn" data-act="opposition" aria-pressed="false">${tr("Vis linja sol–jord–planet", "Show the Sun–Earth–planet line")}</button>`;
}
