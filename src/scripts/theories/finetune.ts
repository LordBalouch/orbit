/* ORBIT, theme: theories. «Finjustering»: make dark energy stronger or weaker and see how much
   the first ripples in matter can grow into galaxies before dark energy takes over and stops
   them. Worked out with the linear growth of structure in a flat universe with our matter and
   f times our dark energy. */

import { LOCALE, tr } from "../shared/language.ts";
import { drawLabel, type Point, polyline } from "./plot.ts";
import type { TheoryCard } from "./cards.ts";

const MATTER = 0.3111;
const DARK = 0.6889;
/** 1/H0 in billions of years. */
const HUBBLE_TIME = 977.792 / 67.66;

/** Billions of years after the Big Bang when the universe has size a, with f × our dark energy. */
export function timeAt(a: number, f: number): number {
  const l = f * DARK;
  return (2 / (3 * Math.sqrt(l))) * Math.asinh(Math.sqrt(l / MATTER) * a ** 1.5) * HUBBLE_TIME;
}

/** How much the ripples have grown by size a, with f × our dark energy; 1 is ours today. */
function growthCurve(f: number, until = 1e4): [a: number, growth: number][] {
  const raw = (f2: number): [number, number][] => {
    const E2 = (a: number) => Math.sqrt(MATTER / a ** 3 + f2 * DARK);
    let a = 1e-4;
    let integral = (0.4 * a ** 2.5) / MATTER ** 1.5;
    const points: [number, number][] = [];
    const step = 1.02;
    while (a < until) {
      const next = a * step;
      integral += 0.5 * (1 / (a * E2(a)) ** 3 + 1 / (next * E2(next)) ** 3) * (next - a);
      a = next;
      points.push([a, 2.5 * MATTER * E2(a) * integral]);
    }
    return points;
  };
  const ours = raw(1).find(([a]) => a >= 1)?.[1] ?? 1;
  return raw(f).map(([a, g]) => [a, g / ours]);
}

/** How far the ripples ever get, as a share of how far ours have got today. */
export function finalGrowth(f: number): number {
  const curve = growthCurve(f);
  return curve[curve.length - 1][1];
}

/** Ordinary galaxies like ours formed when the ripples had grown to about a quarter of today;
    the very first ones at about a twentieth. */
const ORDINARY = 0.25;
const FIRST = 0.05;

export function verdict(f: number): "many" | "few" | "none" {
  const g = finalGrowth(f);
  return g >= ORDINARY ? "many" : g >= FIRST ? "few" : "none";
}

const LOG_MIN = -2;
const LOG_MAX = 5;
let logF = 0;

const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

const factor = (f: number): string =>
  f >= 10 ? fmt0.format(f) : f >= 1 ? fmt1.format(f) : fmt1.format(1 / f);

function out(): string {
  const f = 10 ** logF;
  const g = finalGrowth(f);
  const takeover = timeAt((MATTER / (f * DARK)) ** (1 / 3), f);
  const strength =
    Math.abs(logF) < 0.02
      ? tr("Som i vårt univers.", "As in our universe.")
      : f > 1
        ? tr(`${factor(f)} ganger sterkere enn i vårt.`, `${factor(f)} times stronger than ours.`)
        : tr(`${factor(f)} ganger svakere enn i vårt.`, `${factor(f)} times weaker than ours.`);
  const v = verdict(f);
  const result =
    v === "many"
      ? tr("Galakser som vår rekker å bli til.", "Galaxies like ours have time to form.")
      : v === "few"
        ? tr(
            "Bare noen få av de aller første galaksene blir til. Så stanser alt.",
            "Only a few of the very first galaxies form. Then everything stops.",
          )
        : tr(
            "Ingen galakser, ingen stjerner, ingen planeter.",
            "No galaxies, no stars, no planets.",
          );
  return `<p><b>${strength}</b> ${tr(
    `Den mørke energien tar over ${fmt1.format(takeover)} milliarder år etter Big Bang. Strukturene vokser til ${fmt0.format(g * 100)} % av det de har nådd hos oss i dag.`,
    `Dark energy takes over ${fmt1.format(takeover)} billion years after the Big Bang. The structures grow to ${fmt0.format(g * 100)} % of what ours have reached today.`,
  )} <b>${result}</b></p>`;
}

const sliderValue = (): number => Math.round(((logF - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 1000);

function controls(): string {
  return `<div class="th-drake">
    <label class="roche-slider"><span>${tr("Styrken på den mørke energien, fra 1/100 til 100 000 ganger vår", "The strength of dark energy, from 1/100 to 100,000 times ours")}</span><input type="range" min="0" max="1000" step="1" data-tune value="${sliderValue()}"/></label>
    <button type="button" class="btn ghost" data-tune-ours>${tr("Tilbake til vårt", "Back to ours")}</button>
    <div data-tune-out aria-live="polite">${out()}</div></div>`;
}

function show(article: HTMLElement): void {
  const result = article.querySelector("[data-tune-out]");
  if (result) result.innerHTML = out();
}

function act(el: HTMLElement, article: HTMLElement): void {
  if (el.hasAttribute("data-tune-ours")) {
    logF = 0;
    const input = article.querySelector<HTMLInputElement>("[data-tune]");
    if (input) input.value = String(sliderValue());
    show(article);
  } else if (el.hasAttribute("data-tune")) {
    logF = LOG_MIN + (Number((el as HTMLInputElement).value) / 1000) * (LOG_MAX - LOG_MIN);
    show(article);
  }
}

let cachedF = Number.NaN;
let cachedOurs: Point[] = [];
let cachedChosen: [number, number][] = [];

function draw(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const f = 10 ** logF;
  if (f !== cachedF) {
    cachedF = f;
    cachedChosen = growthCurve(f, 1e6).map(([a, g]) => [timeAt(a, f), g]);
    // Growth has stopped by then: carry the last value on to the edge.
    const last = cachedChosen[cachedChosen.length - 1];
    if (last[0] < 30) cachedChosen.push([30, last[1]]);
    if (!cachedOurs.length) cachedOurs = growthCurve(1, 1e6).map(([a, g]) => [timeAt(a, 1), g]);
  }
  const left = 46;
  const right = w - 14;
  const top = 30;
  const bottom = h - 32;
  const T = 30;
  const X = (t: number) => left + (Math.min(t, T) / T) * (right - left);
  const Y = (g: number) => bottom - ((Math.log10(Math.max(g, 0.003)) + 2.5) / 3) * (bottom - top);
  for (const [g, label] of [
    [1, tr("vårt i dag", "ours today")],
    [ORDINARY, tr("vanlige galakser", "ordinary galaxies")],
    [FIRST, tr("de første galaksene", "the first galaxies")],
  ] as const) {
    polyline(
      ctx,
      [
        [left, Y(g)],
        [right, Y(g)],
      ],
      "rgba(148,163,184,0.35)",
      1,
      [4, 4],
    );
    drawLabel(ctx, right - 4, Y(g) - 5, label, "#94a3b8", "right");
  }
  const line = (points: [number, number][]): Point[] =>
    points.filter(([t]) => t <= T).map(([t, g]): Point => [X(t), Y(g)]);
  polyline(ctx, line(cachedOurs as [number, number][]), "rgba(34,211,238,0.55)", 1.5);
  polyline(ctx, line(cachedChosen), "#f472b6", 2.2);
  for (const t of [0, 10, 20]) drawLabel(ctx, X(t), h - 12, String(t), "#94a3b8", "center");
  drawLabel(ctx, right, h - 12, tr("30 milliarder år", "30 billion years"), "#94a3b8", "right");
  drawLabel(
    ctx,
    left,
    18,
    tr("Hvor mye strukturene har vokst", "How much the structures have grown"),
    "#cbd5e1",
  );
  drawLabel(
    ctx,
    X(6),
    Y(cachedOurs.find(([t]) => t >= 6)?.[1] ?? 1) - 8,
    tr("vårt", "ours"),
    "#22d3ee",
    "center",
  );
}

export const tuningCard: TheoryCard = {
  id: "fine-tuning",
  group: "meaning",
  kind: "computed",
  support: "interpretation",
  title: tr("Finjustert for galakser?", "Fine-tuned for galaxies?"),
  status: tr(
    "At rommet for liv er smalt, er regnet ut. Hvorfor, vet ingen.",
    "That the room for life is narrow is worked out. Why, no one knows.",
  ),
  text: tr(
    "Kvantefysikken gir et anslag for hvor sterk den mørke energien burde være, og det bommer med en faktor på rundt 10¹²⁰. Det er kalt den verste forutsigelsen i fysikken. Den målte verdien er ørliten, og det er heldig: med mye sterkere mørk energi ville rommet ha blåst fra hverandre før tyngden rakk å samle materien til galakser. Dra i glidebryteren og se hvor grensen går. Noen mener dette peker mot et multivers med mange verdier, der vi bare kan finnes i de få universene som tillater galakser. Andre mener vi ennå ikke forstår tallet.",
    "Quantum physics gives an estimate for how strong dark energy ought to be, and it misses by a factor of about 10¹²⁰. It has been called the worst prediction in physics. The measured value is tiny, and that is lucky: with much stronger dark energy, space would have blown apart before gravity had time to gather matter into galaxies. Drag the slider and see where the limit is. Some think this points to a multiverse with many values, where we can only exist in the few universes that allow galaxies. Others think we do not yet understand the number.",
  ),
  note: tr(
    "Utregnet: lineær vekst av strukturer i et flatt univers med vår materie og f ganger vår mørke energi. Grensene er grove: galakser som vår ble til da strukturene hadde vokst til rundt en firedel av i dag, de første ved en tjuendedel. Steven Weinberg brukte dette i 1987 til å anslå hvor stor den mørke energien kunne være, elleve år før den ble målt.",
    "Worked out: the linear growth of structure in a flat universe with our matter and f times our dark energy. The limits are rough: galaxies like ours formed when the structures had grown to about a quarter of today, the first at a twentieth. Steven Weinberg used this in 1987 to estimate how large dark energy could be, eleven years before it was measured.",
  ),
  controls,
  act,
  draw,
};
