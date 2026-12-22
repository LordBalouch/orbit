/* ORBIT, level 2: what if the Earth went faster or slower? Give it a push or a brake where it is
   today and its orbit changes at once: slower and it falls towards the Sun on an oval, faster and
   it swings far out; at √2 times its speed (about 42 km/s) it escapes for good. Worked out with
   the two-body formulas, the Sun alone pulling. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./kepler.ts";

/** The Sun's GM in AU³ per day² (Gauss's constant squared). */
const MU = 0.01720209895 ** 2;
const AU_KM = 149597870.7;
const SUN_R_AU = 6.957e5 / AU_KM;

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const len = (a: Vector) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: Vector): Vector => {
  const l = len(a);
  return [a[0] / l, a[1] / l, a[2] / l];
};

interface Orbit {
  /** Semi-latus rectum (AU), eccentricity, and the unit vectors to perihelion and 90° on. */
  p: number;
  e: number;
  toPeri: Vector;
  side: Vector;
  /** Semi-major axis (AU); negative when it escapes. */
  a: number;
}

/** The orbit from a place `r` (AU) and a velocity `v` (AU a day) round the Sun. */
export function orbitFrom(r: Vector, v: Vector): Orbit {
  const h = cross(r, v);
  const rl = len(r);
  const v2 = dot(v, v);
  const ev: Vector = [0, 1, 2].map(
    (c) => ((v2 - MU / rl) * r[c] - dot(r, v) * v[c]) / MU,
  ) as Vector;
  const e = len(ev);
  const toPeri = e > 1e-9 ? unit(ev) : unit(r);
  return {
    p: dot(h, h) / MU,
    e,
    toPeri,
    side: cross(unit(h), toPeri),
    a: 1 / (2 / rl - v2 / MU),
  };
}

/** Points along the orbit, out to `reach` AU on an open one. */
export function orbitPoints(o: Orbit, reach = 60, n = 360): Float32Array {
  const out: number[] = [];
  const max = o.e < 1 ? Math.PI : Math.acos(-1 / o.e) - 1e-3;
  for (let k = 0; k <= n; k++) {
    const t = -max + (2 * max * k) / n;
    const r = o.p / (1 + o.e * Math.cos(t));
    if (r < 0 || r > reach) continue;
    const c = r * Math.cos(t);
    const s = r * Math.sin(t);
    out.push(...[0, 1, 2].map((i) => c * o.toPeri[i] + s * o.side[i]));
  }
  return new Float32Array(out);
}

const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const temp = (r: number) => 288 / Math.sqrt(r) - 273;

/** What the new orbit means, in words: `f` is the speed as a share of today's, `speedKms`
    today's speed. A rough mean temperature scales as one over the square root of the distance,
    from 15 °C at 1 AU. */
export function whatifOut(o: Orbit, f: number, speedKms: number): string {
  const head = `<b>${nf2.format(f)} ×</b> · ${nf1.format(f * speedKms)} km/s. `;
  if (o.e >= 1)
    return (
      head +
      tr(
        "Jorda slipper fri fra sola og forsvinner ut i rommet for godt. Uten sollys fryser havene, og om noen år er hele kloden kald som verdensrommet.",
        "The Earth breaks free of the Sun and leaves for good. Without sunlight the oceans freeze, and in a few years the whole world is as cold as space.",
      )
    );
  const near = o.p / (1 + o.e);
  const far = o.p / (1 - o.e);
  if (near < SUN_R_AU * 1.5)
    return (
      head +
      tr(
        `Jorda faller rett mot sola og treffer den. Et år blir til et fall på ${nf0.format((365.25 * o.a ** 1.5) / 2)} dager.`,
        `The Earth falls straight at the Sun and hits it. A year becomes a fall of ${nf0.format((365.25 * o.a ** 1.5) / 2)} days.`,
      )
    );
  return (
    head +
    tr(
      `Et år blir ${nf0.format(365.25 * o.a ** 1.5)} dager. Jorda går fra ${nf2.format(near)} til ${nf2.format(far)} AU fra sola, og middeltemperaturen svinger grovt sett fra ${nf0.format(temp(far))} til ${nf0.format(temp(near))} °C gjennom året.`,
      `A year becomes ${nf0.format(365.25 * o.a ** 1.5)} days. The Earth swings from ${nf2.format(near)} to ${nf2.format(far)} AU from the Sun, and the mean temperature roughly from ${nf0.format(temp(far))} to ${nf0.format(temp(near))} °C through the year.`,
    )
  );
}

/** The section «Hva om?» in the Earth's panel. */
export function whatifHtml(o: Orbit, speedKms: number, f = 1): string {
  return `<div class="kicker" style="margin-top:14px">${tr("Hva om jorda gikk fortere?", "What if the Earth went faster?")}</div>
    <p>${tr(
      `Jorda suser rundt sola med ${nf1.format(speedKms)} km/s. Dra i farten og se hvilken bane den ville fått, med et dytt eller en brems akkurat der den er i dag. Med 1,41 ganger farten slipper den fri.`,
      `The Earth rushes round the Sun at ${nf1.format(speedKms)} km/s. Drag the speed and see the orbit it would get, from a push or a brake just where it is today. At 1.41 times the speed it breaks free.`,
    )}</p>
    <label class="roche-slider">${tr("Farten, ganger dagens", "The speed, times today's")}
      <input type="range" data-whatif min="0.1" max="1.6" step="0.01" value="${f}"/></label>
    <p class="note" data-whatif-out>${whatifOut(o, f, speedKms)}</p>`;
}
