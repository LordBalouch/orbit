/* ORBIT, theme: theories. «Urstoffene»: the first three minutes made helium, deuterium and a
   little lithium, and how much of each depends on one number, how much ordinary matter there is
   per photon. A slider sets it; fitted formulas for standard Big Bang nucleosynthesis (Steigman
   2012) give the yields, set beside what is measured in the oldest gas and stars. */

import { LOCALE, tr } from "../shared/language.ts";
import { drawLabel, type Point, polyline } from "./plot.ts";
import type { TheoryCard } from "./cards.ts";

/** Baryons per 10^10 photons, from Planck 2018 (Ωb h² = 0.02237). */
export const PLANCK_ETA = 273.9 * 0.02237;
const ETA_MIN = 4;
const ETA_MAX = 8;

/** Helium-4 by mass, as a fraction. */
export const helium = (eta: number): number => 0.2485 + 0.0016 * (eta - 6);
/** Deuterium per hydrogen, in units of 10^-5. */
export const deuterium = (eta: number): number => 2.55 * (6 / eta) ** 1.6;
/** Lithium-7 per hydrogen, in units of 10^-10. */
export const lithium = (eta: number): number => (eta * eta) / 8.5;

interface Element {
  name: string;
  /** The yield in the units shown. */
  value: (eta: number) => number;
  unit: string;
  measured: number;
  error: number;
  /** The uncertainty of the worked-out yield, from the nuclear reaction rates. */
  theory: number;
  low: number;
  high: number;
  color: string;
}

const fmt1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ELEMENTS: readonly Element[] = [
  {
    name: tr("Helium", "Helium"),
    value: (eta) => helium(eta) * 100,
    unit: tr("% av massen", "% of the mass"),
    measured: 24.5,
    error: 0.3,
    theory: 0.03,
    low: 23.5,
    high: 25.5,
    color: "#fbbf24",
  },
  {
    name: tr("Deuterium", "Deuterium"),
    value: deuterium,
    unit: tr("per 100 000 hydrogen", "per 100,000 hydrogen"),
    measured: 2.55,
    error: 0.03,
    theory: 0.08,
    low: 1,
    high: 6,
    color: "#22d3ee",
  },
  {
    name: tr("Litium", "Lithium"),
    value: lithium,
    unit: tr("per 10 milliarder hydrogen", "per 10 billion hydrogen"),
    measured: 1.6,
    error: 0.3,
    theory: 0.5,
    low: 0,
    high: 8,
    color: "#f472b6",
  },
];

/** How many standard deviations the yield is from the measurement, counting the uncertainty of
    both the measurement and the calculation. */
export function miss(k: number, eta: number): number {
  const e = ELEMENTS[k];
  return (e.value(eta) - e.measured) / Math.hypot(e.error, e.theory);
}

let eta = PLANCK_ETA;

function out(): string {
  const rows = ELEMENTS.map((e, k) => {
    const value = e.value(eta);
    const away = Math.abs(miss(k, eta));
    const verdict =
      away < 2
        ? tr("treffer", "fits")
        : tr(`bommer, ${fmt1.format(away)} σ unna`, `misses, ${fmt1.format(away)} σ away`);
    const shown = k === 0 ? fmt1.format(value) : fmt2.format(value);
    const measured = k === 0 ? fmt1.format(e.measured) : fmt2.format(e.measured);
    return `<tr><td>${e.name}</td><td>${shown} ${e.unit}. ${tr("Målt", "Measured")} ${measured} ± ${k === 0 ? fmt1.format(e.error) : fmt2.format(e.error)}: <b>${verdict}</b></td></tr>`;
  }).join("");
  return `<table class="travel">${rows}</table>`;
}

const sliderValue = (value: number): number =>
  Math.round(((value - ETA_MIN) / (ETA_MAX - ETA_MIN)) * 1000);

function controls(): string {
  return `<div class="th-drake">
    <label class="roche-slider"><span>${tr("Vanlig materie: atomkjerner per 10 milliarder fotoner", "Ordinary matter: nuclei per 10 billion photons")} <b data-bbn-value>${fmt2.format(eta)}</b></span><input type="range" min="0" max="1000" step="1" data-bbn value="${sliderValue(eta)}"/></label>
    <button type="button" class="btn ghost" data-bbn-planck>${tr("Sett til Planck", "Set to Planck")}</button>
    <div data-bbn-out aria-live="polite">${out()}</div></div>`;
}

function show(article: HTMLElement): void {
  const value = article.querySelector("[data-bbn-value]");
  if (value) value.textContent = fmt2.format(eta);
  const result = article.querySelector("[data-bbn-out]");
  if (result) result.innerHTML = out();
}

function act(el: HTMLElement, article: HTMLElement): void {
  if (el.hasAttribute("data-bbn-planck")) {
    eta = PLANCK_ETA;
    const input = article.querySelector<HTMLInputElement>("[data-bbn]");
    if (input) input.value = String(sliderValue(eta));
    show(article);
  } else if (el.hasAttribute("data-bbn")) {
    eta = ETA_MIN + (Number((el as HTMLInputElement).value) / 1000) * (ETA_MAX - ETA_MIN);
    show(article);
  }
}

function draw(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const left = 16;
  const right = w - 16;
  const top = 34;
  const bottom = h - 30;
  const rowHeight = (bottom - top) / 3;
  const X = (e: number) => left + ((e - ETA_MIN) / (ETA_MAX - ETA_MIN)) * (right - left);
  ELEMENTS.forEach((element, k) => {
    const y0 = top + k * rowHeight;
    const Y = (v: number) =>
      y0 + rowHeight - 14 - ((v - element.low) / (element.high - element.low)) * (rowHeight - 26);
    ctx.fillStyle = "rgba(226,232,240,0.2)";
    const bandTop = Y(element.measured + element.error);
    const bandHeight = Math.max(3, Y(element.measured - element.error) - bandTop);
    ctx.fillRect(left, bandTop, right - left, bandHeight);
    polyline(
      ctx,
      [
        [left, Y(element.measured)],
        [right, Y(element.measured)],
      ],
      "rgba(226,232,240,0.45)",
      1,
    );
    const curve: Point[] = [];
    for (let e = ETA_MIN; e <= ETA_MAX + 1e-9; e += 0.05) curve.push([X(e), Y(element.value(e))]);
    polyline(ctx, curve, element.color, 2);
    drawLabel(ctx, left + 4, y0 + 12, element.name, element.color);
    if (k < 2)
      polyline(
        ctx,
        [
          [left, y0 + rowHeight],
          [right, y0 + rowHeight],
        ],
        "rgba(148,163,184,0.2)",
        1,
      );
  });
  polyline(
    ctx,
    [
      [X(PLANCK_ETA), top],
      [X(PLANCK_ETA), bottom],
    ],
    "rgba(226,232,240,0.5)",
    1,
    [4, 4],
  );
  polyline(
    ctx,
    [
      [X(eta), top],
      [X(eta), bottom],
    ],
    "#e2e8f0",
    2,
  );
  drawLabel(ctx, X(PLANCK_ETA), top - 10, "Planck", "#cbd5e1", "center");
  drawLabel(ctx, left, top - 10, tr("Grått bånd: målt", "Grey band: measured"), "#cbd5e1");
  for (const e of [4, 5, 6, 7, 8]) drawLabel(ctx, X(e), h - 12, String(e), "#94a3b8", "center");
}

export const bbnCard: TheoryCard = {
  id: "first-elements",
  group: "universe",
  kind: "computed",
  support: "solid",
  title: tr("Urstoffene", "The first elements"),
  status: tr(
    "Helium og deuterium treffer. Litium bommer med en faktor tre.",
    "Helium and deuterium fit. Lithium misses by a factor of three.",
  ),
  text: tr(
    "De første tre minuttene var hele universet en kjernereaktor. Da det kjølte seg ned, rakk protoner og nøytroner å smelte sammen til helium, litt deuterium og en knivsodd litium, før det ble for kaldt. Hvor mye av hvert stoff det ble, avhenger av ett tall: hvor mye vanlig materie det er per foton. Bakgrunnsstrålingen måler det samme tallet på en helt annen måte, 380 000 år senere. Dra i glidebryteren og se om ett tall kan treffe alle tre.",
    "For the first three minutes the whole universe was a nuclear reactor. As it cooled, protons and neutrons had time to fuse into helium, a little deuterium and a pinch of lithium, before it grew too cold. How much of each depends on one number: how much ordinary matter there is per photon. The background radiation measures the same number in a completely different way, 380,000 years later. Drag the slider and see whether one number can fit all three.",
  ),
  note: tr(
    "Kurvene er tilpassede formler for standard Big Bang-nukleosyntese (Steigman 2012), gode mellom 4 og 8. Målt: helium i gass uten stjerner (24,5 ± 0,3 %), deuterium i gass foran fjerne kvasarer (2,55 ± 0,03), litium i de eldste stjernene (1,6 ± 0,3). σ regner med usikkerheten både i målingen og i utregningen. Litiumproblemet er uløst: kanskje feil i hvordan stjernene tærer på litiumet, kanskje ny fysikk.",
    "The curves are fitted formulas for standard Big Bang nucleosynthesis (Steigman 2012), good between 4 and 8. Measured: helium in gas without stars (24.5 ± 0.3 %), deuterium in gas in front of distant quasars (2.55 ± 0.03), lithium in the oldest stars (1.6 ± 0.3). σ counts the uncertainty both in the measurement and in the calculation. The lithium problem is unsolved: perhaps an error in how stars use up their lithium, perhaps new physics.",
  ),
  controls,
  act,
  draw,
};
