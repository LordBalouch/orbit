/* ORBIT level 4: «Pulsarkartet på Pioneer-platen». Pioneer 10 and 11 (1972 and 1973) carry a
   gold plate with a map of where the Sun is: 15 lines from one point, one long to the centre of
   the Milky Way and 14 to pulsars, each with the pulsar's period written in binary along it. The
   unit is the period of hydrogen's 21 cm line, 1/1,420,405,751.77 Hz, about 0.704 ns, so any
   civilisation that knows hydrogen can read it. Each pulsar slows down at its own rate, so by
   measuring the periods again a finder can tell how long ago the plate was made, and then find
   the one star in the galaxy those 14 pulsars point to. Periods, slowdown (P1), direction
   (galactic longitude) and distance are today's values from the ATNF pulsar catalogue
   (Manchester et al. 2005, version 2.6.0); line length on the map goes as the square root of the
   distance, so the near ones can be seen. */

import { LOCALE, tr } from "../shared/language.ts";

export const HYDROGEN_S = 1 / 1_420_405_751.77;
const YEAR_S = 31_557_600;
const KPC_LY = 3262;

interface Pulsar {
  name: string;
  no?: string;
  en?: string;
  /** Period, s. */
  p: number;
  /** Slowdown, s per s. */
  p1: number;
  /** Galactic longitude, degrees. */
  l: number;
  /** Distance, kpc. */
  d: number;
}

export const PULSARS: Pulsar[] = [
  { name: "B0329+54", p: 0.71452, p1: 2.05e-15, l: 144.995, d: 1.68 },
  { name: "B0525+21", p: 3.745539, p1: 4.01e-14, l: 183.856, d: 1.215 },
  {
    name: "B0531+21",
    no: "Krabbepulsaren",
    en: "the Crab pulsar",
    p: 0.033392,
    p1: 4.21e-13,
    l: 184.557,
    d: 2,
  },
  { name: "B0823+26", p: 0.530661, p1: 1.71e-15, l: 196.964, d: 0.5 },
  {
    name: "B0833-45",
    no: "Vela-pulsaren",
    en: "the Vela pulsar",
    p: 0.089328,
    p1: 1.25e-13,
    l: 263.552,
    d: 0.28,
  },
  { name: "B0950+08", p: 0.253065, p1: 2.3e-16, l: 228.908, d: 0.261 },
  { name: "B1240-64", p: 0.388486, p1: 4.5e-15, l: 302.051, d: 2 },
  { name: "B1451-68", p: 0.263377, p1: 9.89e-17, l: 313.868, d: 0.43 },
  { name: "B1642-03", p: 0.387692, p1: 1.78e-15, l: 14.114, d: 4 },
  { name: "B1727-47", p: 0.829946, p1: 1.64e-13, l: 342.565, d: 0.7 },
  { name: "B1929+10", p: 0.226519, p1: 1.16e-15, l: 47.382, d: 0.31 },
  { name: "B1933+16", p: 0.358745, p1: 6e-15, l: 52.436, d: 3.7 },
  { name: "B2016+28", p: 0.557953, p1: 1.48e-16, l: 68.099, d: 0.98 },
  { name: "B2217+47", p: 0.538469, p1: 2.77e-15, l: 98.385, d: 2.383 },
];

/** The period in hydrogen units, as the plate writes it. */
export const inHydrogen = (p: number): number => Math.round(p / HYDROGEN_S);

/** The plate's binary: | for one and — for nought. */
export const plateBinary = (n: number): string =>
  n.toString(2).replace(/1/g, "|").replace(/0/g, "—");

/** Period after `years`, s. */
export const periodAfter = (q: Pulsar, years: number): number => q.p + q.p1 * years * YEAR_S;

/** How long ago the plate was made, from one pulsar's period then and now, years. */
export const yearsFrom = (q: Pulsar, now: number): number => (now - q.p) / q.p1 / YEAR_S;

/** Years after launch from the slider (0–70): 10^(v/10). */
export const yearsOf = (v: number): number => 10 ** (v / 10);

const nameOf = (q: Pulsar): string =>
  q.no ? `${tr(q.no, q.en ?? q.no)} (PSR ${q.name})` : `PSR ${q.name}`;

const C = 120;
const MID = 100;
const SCALE = 60;

function lineEnd(q: Pulsar): [number, number] {
  const r = SCALE * Math.sqrt(q.d);
  const a = (q.l * Math.PI) / 180;
  return [C + r * Math.cos(a), MID - r * Math.sin(a)];
}

function mapSvg(k: number): string {
  const lines = PULSARS.map((q, i) => {
    const [x, y] = lineEnd(q);
    const on = i === k;
    return `<g data-act="pulsar" data-k="${i}" class="pp-line${on ? " on" : ""}"><line x1="${C}" y1="${MID}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="pp-hit"/><line x1="${C}" y1="${MID}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="pp-ray"/>${on ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" class="pp-end"/>` : ""}</g>`;
  }).join("");
  return `<svg class="pp-map" viewBox="0 0 300 200" role="img" aria-label="${tr("Pulsarkartet fra Pioneer-platen", "The pulsar map from the Pioneer plaque")}">
    <line x1="${C}" y1="${MID}" x2="296" y2="${MID}" class="pp-centre"/><text x="294" y="${MID - 6}" text-anchor="end" class="rc-tick">${tr("mot sentrum", "to the centre")}</text>
    ${lines}<circle cx="${C}" cy="${MID}" r="3.5" class="pp-sun"/><text x="${C - 6}" y="${MID + 14}" text-anchor="end" class="rc-tick">${tr("Sola", "the Sun")}</text></svg>`;
}

/** The part that changes with the pulsar and the time. */
export function pioneerOut(k: number, v: number): string {
  const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 6 });
  const whole = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
  const pct = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
  const q = PULSARS[k];
  const years = yearsOf(v);
  const later = periodAfter(q, years);
  const crab = PULSARS[2];
  return `${mapSvg(k)}<table class="travel">
    <tr><td>${tr("Pulsar", "Pulsar")}</td><td>${nameOf(q)}</td></tr>
    <tr><td>${tr("Periode", "Period")}</td><td>${fmt.format(q.p)} s</td></tr>
    <tr><td>${tr("I hydrogenenheter", "In hydrogen units")}</td><td>${whole.format(inHydrogen(q.p))}</td></tr>
    <tr><td>${tr("Slik står det på platen", "As written on the plate")}</td><td class="pp-bits">${plateBinary(inHydrogen(q.p))}</td></tr>
    <tr><td>${tr("Avstand", "Distance")}</td><td>${whole.format(q.d * KPC_LY)} ${tr("lysår", "light-years")}</td></tr>
    <tr><td>${tr(`Periode om ${whole.format(years)} år`, `Period in ${whole.format(years)} years`)}</td><td>${fmt.format(later)} s, +${pct.format(((later - q.p) / q.p) * 100)} %</td></tr></table>
    <p class="note">${tr(
      `Den som finner platen om ${whole.format(years)} år og måler Krabbepulsaren på nytt, får ${fmt.format(periodAfter(crab, years))} s i stedet for ${fmt.format(crab.p)} s, og kan regne ut at platen ble laget for ${whole.format(yearsFrom(crab, periodAfter(crab, years)))} år siden.`,
      `Whoever finds the plate in ${whole.format(years)} years and measures the Crab pulsar again gets ${fmt.format(periodAfter(crab, years))} s instead of ${fmt.format(crab.p)} s, and can work out that the plate was made ${whole.format(yearsFrom(crab, periodAfter(crab, years)))} years ago.`,
    )}</p>`;
}

/** The box. */
export function pioneerHtml(k: number, v: number): string {
  return `<div class="kicker spaced">${tr("Pulsarkartet på Pioneer-platen", "The pulsar map on the Pioneer plaque")}</div>
    <p class="muted">${tr(
      "Pioneer 10 og 11 har med en gullplate som viser hvor sola er: 14 linjer til pulsarer og én lang mot sentrum av Melkeveien. Langs hver linje står pulsarens periode i totallssystemet, målt i svingetiden til hydrogenatomets 21 cm-stråling. Trykk på en linje.",
      "Pioneer 10 and 11 carry a gold plate that shows where the Sun is: 14 lines to pulsars and one long one to the centre of the Milky Way. Along each line is the pulsar's period in binary, counted in the ticks of hydrogen's 21 cm radiation. Tap a line.",
    )}</p>
    <div data-pioneer-out>${pioneerOut(k, v)}</div>
    <label class="roche-slider"><span>${tr("Tid etter oppskytingen", "Time after launch")}</span><input type="range" min="0" max="70" step="1" value="${v}" data-pioneer/></label>
    <p class="note">${tr(
      "Carl Sagan og Frank Drake laget platen i 1972. Hver pulsar bremser i sitt eget tempo, så periodene er også en klokke: målt på nytt forteller de når platen ble laget. Bare ett sted i galaksen ser de 14 pulsarene i disse retningene med disse periodene. Om noen millioner år har mange av dem sluknet. Tallene er dagens fra ATNF-katalogen.",
      "Carl Sagan and Frank Drake made the plate in 1972. Every pulsar slows down at its own pace, so the periods are a clock too: measured again, they tell when the plate was made. Only one place in the galaxy sees those 14 pulsars in those directions with those periods. In a few million years many of them will have gone dark. The numbers are today's from the ATNF catalogue.",
    )}</p>`;
}
