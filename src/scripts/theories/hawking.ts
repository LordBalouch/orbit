/* ORBIT, theme: theories. «Hawking-stråling»: pick the mass of a black hole, and see how hot it
   glows and how long it takes to evaporate (Hawking 1974, counting only photons). Small ones
   are hot and short-lived; the big ones are colder than the background radiation and still
   growing. */

import { LOCALE, tr } from "../shared/language.ts";
import { drawDot, drawLabel, type Point, polyline } from "./plot.ts";
import type { TheoryCard } from "./cards.ts";

const G = 6.674_3e-11;
const C = 299_792_458;
const HBAR = 1.054_571_817e-34;
const K = 1.380_649e-23;
const SUN = 1.988_92e30;
const YEAR = 3.155_76e7;
const CMB = 2.7255;
const AGE = 13.8e9;

/** Temperature in kelvin of a black hole of m kilograms. */
export const hawkingKelvin = (m: number): number => (HBAR * C ** 3) / (8 * Math.PI * G * m * K);
/** Years until a black hole of m kilograms has evaporated, with nothing falling in. */
export const lifetimeYears = (m: number): number =>
  (5120 * Math.PI * G * G * m ** 3) / (HBAR * C ** 4) / YEAR;
/** Radius of the event horizon in metres. */
export const horizonMetres = (m: number): number => (2 * G * m) / (C * C);
/** The mass that glows exactly as warm as the background radiation: heavier ones grow. */
export const balanceKg = (): number => (HBAR * C ** 3) / (8 * Math.PI * G * CMB * K);

const PRESETS: readonly [string, number][] = [
  [tr("Et fjell", "A mountain"), 1e12],
  [tr("Månen", "The Moon"), 7.35e22],
  [tr("Sola", "The Sun"), SUN],
  ["Sagittarius A*", 4.3e6 * SUN],
  ["M87*", 6.5e9 * SUN],
];
const LOG_MIN = 8;
const LOG_MAX = 41;
let logMass = Math.log10(SUN);

const SUPERSCRIPT = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

/** 2.1 × 10⁶⁷, or a plain number when it is small. */
function big(x: number): string {
  if (x >= 0.01 && x < 1e6) return x < 10 ? fmt1.format(x) : fmt0.format(x);
  const exponent = Math.floor(Math.log10(x));
  const digits = String(Math.abs(exponent))
    .split("")
    .map((d) => SUPERSCRIPT[Number(d)])
    .join("");
  return `${fmt1.format(x / 10 ** exponent)} × 10${exponent < 0 ? "⁻" : ""}${digits}`;
}

function length(m: number): string {
  if (m < 1e-3) return tr(`${big(m)} meter`, `${big(m)} metres`);
  if (m < 1) return tr(`${big(m * 1000)} millimeter`, `${big(m * 1000)} millimetres`);
  if (m < 1e4) return tr(`${big(m)} meter`, `${big(m)} metres`);
  return tr(`${big(m / 1000)} km`, `${big(m / 1000)} km`);
}

function out(): string {
  const m = 10 ** logMass;
  const kelvin = hawkingKelvin(m);
  const years = lifetimeYears(m);
  const colder = kelvin < CMB;
  return `<table class="travel">
    <tr><td>${tr("Masse", "Mass")}</td><td>${big(m)} kg</td></tr>
    <tr><td>${tr("Radius", "Radius")}</td><td>${length(horizonMetres(m))}</td></tr>
    <tr><td>${tr("Temperatur", "Temperature")}</td><td>${big(kelvin)} K${colder ? tr(", kaldere enn bakgrunnsstrålingen: det vokser", ", colder than the background radiation: it grows") : ""}</td></tr>
    <tr><td>${tr("Fordamper på", "Evaporates in")}</td><td>${big(years)} ${tr("år", "years")}${years < AGE ? tr(", kortere enn universets alder", ", less than the age of the universe") : ""}</td></tr></table>`;
}

const sliderValue = (): number => Math.round(((logMass - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 1000);

function controls(): string {
  return `<div class="th-drake">
    <div class="row life-presets">${PRESETS.map(([name, m]) => `<button type="button" class="btn ghost" data-hawking="${Math.log10(m)}" aria-pressed="${Math.abs(Math.log10(m) - logMass) < 0.01}">${name}</button>`).join("")}</div>
    <label class="roche-slider"><span>${tr("Massen, fra 100 000 tonn til 50 milliarder soler", "The mass, from 100,000 tonnes to 50 billion suns")}</span><input type="range" min="0" max="1000" step="1" data-hawking-mass value="${sliderValue()}"/></label>
    <div data-hawking-out aria-live="polite">${out()}</div></div>`;
}

function show(article: HTMLElement): void {
  article.querySelectorAll<HTMLElement>("[data-hawking]").forEach((b) => {
    b.setAttribute("aria-pressed", String(Math.abs(Number(b.dataset.hawking) - logMass) < 0.01));
  });
  const result = article.querySelector("[data-hawking-out]");
  if (result) result.innerHTML = out();
}

function act(el: HTMLElement, article: HTMLElement): void {
  if (el.dataset.hawking !== undefined) {
    logMass = Number(el.dataset.hawking);
    const input = article.querySelector<HTMLInputElement>("[data-hawking-mass]");
    if (input) input.value = String(sliderValue());
    show(article);
  } else if (el.hasAttribute("data-hawking-mass")) {
    logMass = LOG_MIN + (Number((el as HTMLInputElement).value) / 1000) * (LOG_MAX - LOG_MIN);
    show(article);
  }
}

function draw(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const left = 44;
  const right = w - 14;
  const top = 34;
  const bottom = h - 34;
  const yMin = -10;
  const yMax = 100;
  const X = (lm: number) => left + ((lm - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (right - left);
  const Y = (ly: number) =>
    bottom - ((Math.max(yMin, Math.min(yMax, ly)) - yMin) / (yMax - yMin)) * (bottom - top);
  // Heavier than the balance: colder than the background, growing today.
  const balance = X(Math.log10(balanceKg()));
  ctx.fillStyle = "rgba(96,165,250,0.08)";
  ctx.fillRect(balance, top, right - balance, bottom - top);
  drawLabel(
    ctx,
    balance + 6,
    top + 14,
    tr("kaldere enn bakgrunnen", "colder than the background"),
    "#93c5fd",
  );
  ctx.strokeStyle = "rgba(148,163,184,0.25)";
  ctx.lineWidth = 1;
  for (const ly of [0, 20, 40, 60, 80, 100]) {
    polyline(
      ctx,
      [
        [left, Y(ly)],
        [right, Y(ly)],
      ],
      "rgba(148,163,184,0.15)",
      1,
    );
    drawLabel(
      ctx,
      left - 6,
      Y(ly) + 4,
      `10${String(ly)
        .split("")
        .map((d) => SUPERSCRIPT[Number(d)])
        .join("")}`,
      "#94a3b8",
      "right",
    );
  }
  const age = Y(Math.log10(AGE));
  polyline(
    ctx,
    [
      [left, age],
      [right, age],
    ],
    "#fbbf24",
    1.2,
    [5, 4],
  );
  drawLabel(ctx, left + 6, age - 6, tr("universets alder", "the age of the universe"), "#fbbf24");
  const curve: Point[] = [];
  for (let lm = LOG_MIN; lm <= LOG_MAX; lm += 0.25)
    curve.push([X(lm), Y(Math.log10(lifetimeYears(10 ** lm)))]);
  polyline(ctx, curve, "#a78bfa", 2);
  const here: Point = [X(logMass), Y(Math.log10(lifetimeYears(10 ** logMass)))];
  drawDot(ctx, here[0], here[1], 5, "#e2e8f0");
  drawLabel(
    ctx,
    left,
    20,
    tr("År før det har fordampet", "Years until it has evaporated"),
    "#cbd5e1",
  );
  for (const [name, m] of PRESETS.slice(0, 3))
    drawLabel(ctx, X(Math.log10(m)), bottom + 16, name, "#94a3b8", "center");
  drawLabel(
    ctx,
    right,
    bottom + 30,
    tr("masse, kg (logaritmisk)", "mass, kg (logarithmic)"),
    "#94a3b8",
    "right",
  );
}

export const hawkingCard: TheoryCard = {
  id: "hawking",
  group: "gravity",
  kind: "computed",
  support: "open",
  title: tr("Hawking-stråling", "Hawking radiation"),
  status: tr(
    "Følger av kvantefysikk og relativitet sammen. Aldri målt.",
    "Follows from quantum physics and relativity together. Never measured.",
  ),
  text: tr(
    "Stephen Hawking regnet ut i 1974 at svarte hull ikke er helt svarte. Kvantefysikken rundt horisonten gjør at de gløder svakt og mister masse, til de til slutt fordamper. Jo mindre hullet er, desto varmere gløder det og desto fortere går det. Et svart hull med Solas masse er 60 milliarddels grad over det absolutte nullpunktet og lever i ufattelig lang tid. Et på størrelse med et fjell ville på slutten stråle som mange atombomber. De store er kaldere enn bakgrunnsstrålingen, så i dag suger de inn mer enn de sender ut.",
    "Stephen Hawking worked out in 1974 that black holes are not quite black. Quantum physics near the horizon makes them glow faintly and lose mass, until in the end they evaporate. The smaller the hole, the hotter it glows and the faster it goes. A black hole with the Sun's mass is 60 billionths of a degree above absolute zero and lives for an unimaginably long time. One the size of a mountain would blaze like many nuclear bombs at the end. The big ones are colder than the background radiation, so today they take in more than they give out.",
  ),
  note: tr(
    "Utregnet med Hawkings formler og bare fotoner; tar vi med flere slags partikler, fordamper de små noe fortere. Strålingen fra ekte svarte hull er alt for svak til å måles.",
    "Worked out with Hawking's formulas and only photons; counting more kinds of particles, the small ones evaporate somewhat faster. The radiation from real black holes is far too faint to measure.",
  ),
  controls,
  act,
  draw,
};
