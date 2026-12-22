/* ORBIT, level 2: how to get there. The cheapest simple way from the Earth's orbit to another
   planet's is a Hohmann transfer: half an ellipse round the Sun that touches both orbits. You
   leave when the planet is just far enough ahead (or behind) that it arrives at the far end
   when you do. Real missions bend the rules with swing-bys and stronger engines, but the
   windows come round on the same beat.

   Circular, flat orbits for the arithmetic, the real positions for the timing. */

import { facts } from "../shared/explorer.ts";
import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./kepler.ts";

/** The Sun's GM (km³/s²) and the astronomical unit (km). */
const GM = 132712440041.9;
const AU = 149597870.7;
const TAU = 2 * Math.PI;
type At = (jd: number) => Vector;

interface Hohmann {
  /** Change of speed (km/s) leaving the Earth's orbit, and joining the planet's. */
  depart: number;
  arrive: number;
  /** Days on the way. */
  days: number;
}

/** The transfer between circular orbits of radius r1 and r2 (AU). */
export function hohmann(r1: number, r2: number): Hohmann {
  const a = ((r1 + r2) / 2) * AU;
  const v1 = Math.sqrt(GM / (r1 * AU));
  const v2 = Math.sqrt(GM / (r2 * AU));
  const p1 = Math.sqrt(GM * (2 / (r1 * AU) - 1 / a));
  const p2 = Math.sqrt(GM * (2 / (r2 * AU) - 1 / a));
  const days = (Math.PI * Math.sqrt(a ** 3 / GM)) / 86400;
  return { depart: Math.abs(p1 - v1), arrive: Math.abs(v2 - p2), days };
}

/** How far ahead of the Earth (radians, in the direction of travel) the planet must be at the
    start: it moves on while we fly half a turn. */
export const leadAngle = (days: number, yearDays: number): number =>
  (((Math.PI - (TAU * days) / yearDays) % TAU) + TAU) % TAU;

const lon = (p: Vector) => Math.atan2(p[1], p[0]);
/** How far the planet is ahead of the Earth now (radians, 0–2π). */
export const phase = (planet: Vector, earth: Vector): number =>
  (((lon(planet) - lon(earth)) % TAU) + TAU) % TAU;

/** The next day (Julian day) the planet stands at the lead angle, from `from`, searching up to
    `span` days. */
export function nextWindow(planet: At, earth: At, lead: number, from: number, span = 2000): number {
  const off = (t: number) => {
    const d = phase(planet(t), earth(t)) - lead;
    return ((d + 3 * Math.PI) % TAU) - Math.PI;
  };
  let a = from;
  let fa = off(a);
  for (let t = from + 1; t <= from + span; t++) {
    const ft = off(t);
    // A crossing of zero, not the jump at ±π on the far side.
    if (Math.sign(ft) !== Math.sign(fa) && Math.abs(ft - fa) < 1) {
      let lo = a;
      let hi = t;
      for (let i = 0; i < 30; i++) {
        const m = (lo + hi) / 2;
        if (Math.sign(off(m)) === Math.sign(fa)) lo = m;
        else hi = m;
      }
      return (lo + hi) / 2;
    }
    [a, fa] = [t, ft];
  }
  return Number.NaN;
}

/** The half ellipse from the Earth at launch, in the ecliptic (AU): n + 1 points. */
export function transferPath(earth: Vector, r2: number, n = 120): Float32Array {
  const r1 = Math.hypot(earth[0], earth[1]);
  const a = (r1 + r2) / 2;
  const e = (r2 - r1) / (r2 + r1);
  const l0 = lon(earth);
  const out = new Float32Array((n + 1) * 3);
  for (let k = 0; k <= n; k++) {
    const f = (Math.PI * k) / n;
    const r = (a * (1 - e * e)) / (1 + e * Math.cos(f));
    out.set([r * Math.cos(l0 + f), r * Math.sin(l0 + f), 0], k * 3);
  }
  return out;
}

const date = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long", year: "numeric" });
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const msOf = (jd: number) => (jd - 2440587.5) * 86400000;

/** A trip's length in words. */
export function tripLength(days: number): string {
  if (days < 365) return tr(`${nf0.format(days)} dager`, `${nf0.format(days)} days`);
  return tr(`${nf1.format(days / 365.25)} år`, `${nf1.format(days / 365.25)} years`);
}

/** What real missions did, for each planet. */
const REAL: Record<string, [string, string]> = {
  Mercury: [
    "Rett vei krever så mye bremsing at ingen har gjort det: MESSENGER brukte sju år og seks sving forbi jorda, Venus og Merkur, BepiColombo åtte år og ni.",
    "The straight way takes so much braking that no one has done it: MESSENGER took seven years and six swing-bys of Earth, Venus and Mercury, BepiColombo eight years and nine.",
  ],
  Venus: [
    "Venus Express brukte fem måneder, omtrent som her.",
    "Venus Express took five months, much as here.",
  ],
  Mars: [
    "Slik reiser marssondene: Perseverance brukte sju måneder (2020–21). Vinduet kommer hvert 26. måned.",
    "This is how the Mars craft go: Perseverance took seven months (2020–21). The window comes every 26 months.",
  ],
  Jupiter: [
    "Juno svingte forbi jorda og brukte fem år; Europa Clipper tar fem og et halvt, forbi Mars og jorda.",
    "Juno swung by the Earth and took five years; Europa Clipper takes five and a half, past Mars and the Earth.",
  ],
  Saturn: [
    "Cassini svingte forbi Venus to ganger, jorda og Jupiter, og var framme etter sju år.",
    "Cassini swung by Venus twice, the Earth and Jupiter, and arrived after seven years.",
  ],
  Uranus: [
    "Voyager 2 brukte ni år, med fart fra Jupiter og Saturn på veien.",
    "Voyager 2 took nine years, with speed from Jupiter and Saturn on the way.",
  ],
  Neptune: [
    "Voyager 2 kom fram etter tolv år, takket være tre planeter på rekke.",
    "Voyager 2 arrived after twelve years, thanks to three planets in a row.",
  ],
};

/** The section «Reis dit» for a planet. */
export function tripHtml(name: string, named: string, h: Hohmann, launch: number): string {
  const real = REAL[name];
  return `<div class="kicker" style="margin-top:14px">${tr("Reis dit", "Getting there")}</div>
    <p>${tr(
      `Den enkleste veien er en halv ellipse rundt sola som berører begge banene. Neste vindu: <b>${date.format(msOf(launch))}</b>, framme <b>${date.format(msOf(launch + h.days))}</b>, etter ${tripLength(h.days)}.`,
      `The simplest way is half an ellipse round the Sun that touches both orbits. Next window: <b>${date.format(msOf(launch))}</b>, arriving <b>${date.format(msOf(launch + h.days))}</b>, after ${tripLength(h.days)}.`,
    )}</p>
    ${facts([
      [
        tr("Fartsendring ut av jordbanen", "Speed change out of Earth's orbit"),
        `${nf1.format(h.depart)} km/s`,
      ],
      [
        tr(`Fartsendring inn i banen til ${named}`, `Speed change into ${named}'s orbit`),
        `${nf1.format(h.arrive)} km/s`,
      ],
    ])}
    ${real ? `<p class="note">${tr(real[0], real[1])}</p>` : ""}
    <button type="button" class="btn" data-act="trip" aria-pressed="false">${tr("Vis reisen", "Show the trip")}</button>`;
}
