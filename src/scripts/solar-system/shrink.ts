/* ORBIT, level 2: shrink the solar system. Make the Sun a marble, a football or a house, and
   everything shrinks by the same factor: how big each planet becomes, set against things in a
   kitchen drawer, and how far away it lies, in steps and minutes on foot. The nearest star
   ends up a long way off. */

import { LOCALE, tr } from "../shared/language.ts";

const SUN_KM = 1392700;
const AU_KM = 149597870.7;
/** Proxima Centauri, the nearest star (AU). */
const PROXIMA_AU = 268770;

const BALLS: readonly { no: string; en: string; m: number }[] = [
  { no: "en klinkekule", en: "a marble", m: 0.016 },
  { no: "en fotball", en: "a football", m: 0.22 },
  { no: "et hus", en: "a house", m: 10 },
];

/** Things to set a size against (largest size in mm, words). */
const THINGS: readonly [number, string, string][] = [
  [0.15, "et støvkorn", "a speck of dust"],
  [0.7, "et sandkorn", "a grain of sand"],
  [1.5, "et sukkerkorn", "a grain of sugar"],
  [3, "et pepperkorn", "a peppercorn"],
  [7, "en ert", "a pea"],
  [14, "en blåbær", "a blueberry"],
  [28, "en drue", "a grape"],
  [55, "en golfball", "a golf ball"],
  [110, "en appelsin", "an orange"],
  [300, "en fotball", "a football"],
  [1200, "en badeball", "a beach ball"],
  [Infinity, "en bil", "a car"],
];

/** Something about `mm` across. */
export function likeThing(mm: number): string {
  const t = THINGS.find(([max]) => mm <= max) ?? THINGS[THINGS.length - 1];
  return tr(t[1], t[2]);
}

const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const one = (x: number) => (x < 10 ? nf1 : nf0).format(x);

/** A length in metres, in the unit that suits it. */
export function lengthWords(m: number): string {
  if (m < 0.01) return `${one(m * 1000)} mm`;
  if (m < 1) return `${one(m * 100)} cm`;
  if (m < 1000) return `${one(m)} m`;
  const km = m / 1000;
  if (km < 10) return `${nf1.format(km)} km`;
  // Three figures are plenty.
  const p = 10 ** Math.max(0, Math.floor(Math.log10(km)) - 2);
  return `${nf0.format(Math.round(km / p) * p)} km`;
}

/** Minutes or hours on foot at 5 km/h. */
export function walkWords(m: number): string {
  const min = (m / 5000) * 60;
  if (min < 1) return tr("noen skritt", "a few steps");
  if (min < 90) return tr(`${nf0.format(min)} min å gå`, `${nf0.format(min)} min on foot`);
  return tr(`${one(min / 60)} timer å gå`, `${one(min / 60)} hours on foot`);
}

/** The section «Krymp solsystemet»: the ball to pick, then a row for each planet. */
export function shrinkHtml(
  n: number,
  planets: readonly { name: string; rKm: number; a: number }[],
): string {
  const ball = BALLS[n];
  const k = ball.m / SUN_KM; // metres per km
  const buttons = BALLS.map(
    (b, i) =>
      `<button type="button" data-act="shrink" data-n="${i}" aria-pressed="${i === n}">${tr(b.no, b.en)}</button>`,
  ).join("");
  const rows = planets
    .map((p) => {
      const mm = 2 * p.rKm * k * 1000;
      const far = p.a * AU_KM * k;
      return `<tr><td>${p.name}</td><td>${lengthWords(mm / 1000)}, ${likeThing(mm)}</td><td>${lengthWords(far)}</td></tr>`;
    })
    .join("");
  const proxima = PROXIMA_AU * AU_KM * k;
  const neptune = planets[planets.length - 1];
  return `<div class="kicker" style="margin-top:16px">${tr("Krymp solsystemet", "Shrink the solar system")}</div>
    <p>${tr(
      `Gjør sola til ${ball.no}, og krymp alt annet like mye. Planetene blir bittesmå og ligger langt fra hverandre: nesten hele solsystemet er tomrom.`,
      `Make the Sun ${ball.en}, and shrink everything else as much. The planets become tiny and lie far apart: nearly all of the solar system is empty space.`,
    )}</p>
    <div class="seg tabs" role="group">${buttons}</div>
    <table class="ruler-times shrink"><tr><th>${tr("Planet", "Planet")}</th><th>${tr("Størrelse", "Size")}</th><th>${tr("Fra sola", "From the Sun")}</th></tr>${rows}</table>
    <p>${tr(
      `Fra sola ut til ${neptune.name} er det ${walkWords(neptune.a * AU_KM * k)}. Den nærmeste stjernen, Proxima Centauri, ville ligget ${lengthWords(proxima)} unna${proxima > 40075e3 ? `, ${one(proxima / 40075e3)} ganger rundt jorda` : ""}.`,
      `From the Sun out to ${neptune.name} is ${walkWords(neptune.a * AU_KM * k)}. The nearest star, Proxima Centauri, would lie ${lengthWords(proxima)} away${proxima > 40075e3 ? `, ${one(proxima / 40075e3)} times round the Earth` : ""}.`,
    )}</p>`;
}
