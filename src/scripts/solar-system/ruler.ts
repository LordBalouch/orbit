/* ORBIT, level 2: a ruler between two bodies. The distance right now, how long light, a
   space probe, an airliner, a car and someone walking would take to cross it, and how near
   and how far the two can ever be. */

import { LOCALE, tr } from "../shared/language.ts";

const AU_KM = 149597870.7;

const SPEEDS: readonly { no: string; en: string; kms: number }[] = [
  { no: "Lyset", en: "Light", kms: 299792.458 },
  { no: "Voyager 1", en: "Voyager 1", kms: 17 },
  { no: "Passasjerfly", en: "Airliner", kms: 900 / 3600 },
  { no: "Bil i 100 km/t", en: "Car at 100 km/h", kms: 100 / 3600 },
  { no: "Til fots", en: "On foot", kms: 5 / 3600 },
];

const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

const one = (x: number) => (x < 10 ? nf1 : nf0).format(x);

/** A length of time in words: seconds up to millions of years. */
export function duration(s: number): string {
  if (s < 90) return tr(`${one(s)} s`, `${one(s)} s`);
  if (s < 5400) return tr(`${one(s / 60)} min`, `${one(s / 60)} min`);
  if (s < 172800) return tr(`${one(s / 3600)} timer`, `${one(s / 3600)} hours`);
  const days = s / 86400;
  if (days < 730) return tr(`${one(days)} dager`, `${one(days)} days`);
  const years = days / 365.25;
  if (years < 1e6) return tr(`${one(years)} år`, `${one(years)} years`);
  return tr(`${one(years / 1e6)} millioner år`, `${one(years / 1e6)} million years`);
}

interface Orbit {
  a: number;
  e: number;
}

/** The nearest and farthest two bodies on these orbits can be (AU), treating the orbits as
    lying in one plane: nearest when one is at its far point and the other at its near point
    on the same side, farthest when both are at their far points on opposite sides. The Sun
    is an orbit with a = 0. */
export function orbitSpan(p: Orbit, q: Orbit): [number, number] {
  const [inner, outer] = p.a <= q.a ? [p, q] : [q, p];
  const near = Math.max(0, outer.a * (1 - outer.e) - inner.a * (1 + inner.e));
  return [near, inner.a * (1 + inner.e) + outer.a * (1 + outer.e)];
}

/** The live part: the distance now, the travel times and the span. */
export function rulerOut(from: string, to: string, au: number, range: [number, number]): string {
  const km = au * AU_KM;
  const rows = SPEEDS.map(
    (v) => `<tr><td>${tr(v.no, v.en)}</td><td>${duration(km / v.kms)}</td></tr>`,
  ).join("");
  return `<p class="ruler-big"><b>${nf2.format(au)} AU</b> · ${nf0.format(km / 1e6)} ${tr("millioner km", "million km")}</p>
    <table class="ruler-times">${rows}</table>
    <p>${tr(
      `Avstanden mellom ${from} og ${to} varierer fra rundt ${nf2.format(range[0])} til ${nf2.format(range[1])} AU, etter hvor de står i banene sine.`,
      `The distance between ${from} and ${to} ranges from about ${nf2.format(range[0])} to ${nf2.format(range[1])} AU, depending on where they are in their orbits.`,
    )}</p>`;
}

/** The section «Linjal»: buttons for the other end, then the live part. */
export function rulerHtml(
  from: string,
  ends: readonly { k: number; name: string; color: string }[],
  to: number,
  on: boolean,
  inner: string,
): string {
  const buttons = ends
    .map(
      (e) =>
        `<button type="button" data-act="ruler" data-k="${e.k}" aria-pressed="${on && e.k === to}"><i class="dot" style="background:${e.color}"></i>${e.name}</button>`,
    )
    .join("");
  return `<div class="kicker" style="margin-top:14px">${tr("Linjal", "Ruler")}</div>
    <p>${tr(
      `Mål avstanden fra ${from} til en annen klode. Trykk på en klode for å trekke linjen i rommet, og igjen for å ta den bort.`,
      `Measure the distance from ${from} to another body. Press a body to draw the line in space, and again to take it away.`,
    )}</p>
    <div class="ruler-ends">${buttons}</div>
    <div data-ruler>${inner}</div>`;
}
