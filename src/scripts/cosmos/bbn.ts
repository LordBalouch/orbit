/* ORBIT level 6: «De tre første minuttene». Big Bang nucleosynthesis: in the first minutes the
   universe was a fusion reactor, and how much helium, deuterium and lithium came out depends on
   one number, how many protons and neutrons there were per photon (η). The predictions are the
   fits of Steigman (2012, Adv. High Energy Phys. 268321), good for η₁₀ from about 4 to 8:
     Yp = 0.2469 + 0.0016 (η₁₀ − 6)     the share of the mass in helium-4
     10⁵ D/H = 2.55 (6 / η₁₀)^1.6
     10¹⁰ Li/H = 4.82 (η₁₀ / 6)²
   The measurements: helium from metal-poor galaxies (Aver et al. 2021), deuterium from gas
   clouds in front of quasars (Cooke et al. 2018), lithium from the oldest stars (Sbordone et al.
   2010). The error of deuterium includes the 3 % of the calculation, which is bigger than the
   measured one. Deuterium and helium agree with Planck; lithium is three times lower than predicted,
   the lithium problem. */

import { LOCALE, tr } from "../shared/language.ts";
import { HUBBLE } from "./cosmology.ts";

const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt3 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

/** η₁₀ from Planck 2018 (Ω_b h² = 0.02237, η₁₀ = 273.9 Ω_b h²). */
export const PLANCK_ETA = 273.9 * 0.02237;

export const heliumOf = (eta: number): number => 0.2469 + 0.0016 * (eta - 6);
export const deuteriumOf = (eta: number): number => 2.55e-5 * (6 / eta) ** 1.6;
export const lithiumOf = (eta: number): number => 4.82e-10 * (eta / 6) ** 2;

/** The share of the universe in ordinary matter today for an η₁₀. */
export const baryonShareOf = (eta: number): number => eta / 273.9 / (HUBBLE / 100) ** 2;

interface Element {
  name: string;
  of: (eta: number) => number;
  measured: number;
  error: number;
  low: number;
  high: number;
  log: boolean;
  text: (v: number) => string;
  source: string;
}

const sci = (v: number, power: number) =>
  `${fmt2.format(v / 10 ** power)}·10<sup>${String(power).replace("-", "−")}</sup>`;

const ELEMENTS: readonly Element[] = [
  {
    name: tr("Helium-4, andel av massen", "Helium-4, share of the mass"),
    of: heliumOf,
    measured: 0.2453,
    error: 0.0034,
    low: 0.235,
    high: 0.26,
    log: false,
    text: (v) => `${fmt1.format(v * 100)} %`,
    source: "Aver mfl. 2021",
  },
  {
    name: tr("Deuterium per hydrogen", "Deuterium per hydrogen"),
    of: deuteriumOf,
    measured: 2.527e-5,
    // 0.030 measured, and 3 % in the calculation.
    error: 0.08e-5,
    low: 1e-5,
    high: 1e-4,
    log: true,
    text: (v) => sci(v, -5),
    source: "Cooke mfl. 2018",
  },
  {
    name: tr("Litium-7 per hydrogen", "Lithium-7 per hydrogen"),
    of: lithiumOf,
    measured: 1.58e-10,
    error: 0.31e-10,
    low: 1e-10,
    high: 2e-9,
    log: true,
    text: (v) => sci(v, -10),
    source: "Sbordone mfl. 2010",
  },
];

/** How far a prediction is from the measurement, in its error bars. */
const offBy = (e: Element, eta: number) => (e.of(eta) - e.measured) / e.error;

/** The slider: 0..1000 for η₁₀ from 3 to 10 on a log scale, where the fits hold (below 3 lithium
    really turns up again, which the fit does not know). */
const ETA_LOW = 3;
const ETA_HIGH = 10;
export const etaOf = (s: number): number => ETA_LOW * (ETA_HIGH / ETA_LOW) ** (s / 1000);
export const sliderOfEta = (eta: number): number =>
  Math.round((1000 * Math.log(eta / ETA_LOW)) / Math.log(ETA_HIGH / ETA_LOW));

// Each element in a strip: the prediction against η, the measured band, and the slider.
const W = 300;
const STRIP = 54;
const LEFT = 8;
const RIGHT = 8;
const xOf = (eta: number) =>
  LEFT + ((W - LEFT - RIGHT) * Math.log(eta / ETA_LOW)) / Math.log(ETA_HIGH / ETA_LOW);

function stripOf(e: Element, top: number): string {
  const yOf = (v: number) => {
    const f = e.log
      ? Math.log(v / e.low) / Math.log(e.high / e.low)
      : (v - e.low) / (e.high - e.low);
    return top + 14 + (STRIP - 20) * (1 - Math.min(1, Math.max(0, f)));
  };
  const points: string[] = [];
  for (let k = 0; k <= 80; k++) {
    const eta = ETA_LOW * (ETA_HIGH / ETA_LOW) ** (k / 80);
    points.push(`${xOf(eta).toFixed(1)},${yOf(e.of(eta)).toFixed(1)}`);
  }
  const hi = yOf(e.measured + e.error);
  const lo = yOf(e.measured - e.error);
  return `<text class="bn-name" x="${LEFT}" y="${top + 9}">${e.name}</text>
    <rect class="bn-band" x="${LEFT}" y="${hi.toFixed(1)}" width="${W - LEFT - RIGHT}" height="${Math.max(1.5, lo - hi).toFixed(1)}"/>
    <polyline class="bn-curve" points="${points.join(" ")}"/>`;
}

function bbnSvg(eta: number): string {
  const strips = ELEMENTS.map((e, k) => stripOf(e, k * STRIP)).join("");
  const h = ELEMENTS.length * STRIP + 16;
  const x = xOf(eta).toFixed(1);
  const px = xOf(PLANCK_ETA).toFixed(1);
  const ticks = [3, 4, 5, 6, 8, 10]
    .map((t) => `<text class="bn-tick" x="${xOf(t).toFixed(1)}" y="${h - 2}">${t}</text>`)
    .join("");
  return `<svg class="bh-bbn" viewBox="0 0 ${W} ${h}" role="img" aria-label="${tr("Grunnstoffene fra de første minuttene mot mengden vanlig stoff", "The elements from the first minutes against the amount of ordinary matter")}">
    ${strips}
    <line class="bn-planck" x1="${px}" x2="${px}" y1="10" y2="${h - 12}"/>
    <line class="bn-now" x1="${x}" x2="${x}" y1="10" y2="${h - 12}"/>
    ${ticks}
  </svg>`;
}

/** The drawing and the numbers for an η₁₀. */
export function bbnOut(eta: number): string {
  const rows = ELEMENTS.map((e) => {
    const off = offBy(e, eta);
    const fits = Math.abs(off) < 2;
    const verdict = fits
      ? tr("passer", "fits")
      : off > 0
        ? tr("for mye", "too much")
        : tr("for lite", "too little");
    return `<tr><td>${e.name}</td><td><b>${e.text(e.of(eta))}</b> ${tr("mot målt", "vs measured")} ${e.text(e.measured)} <span class="${fits ? "bn-ok" : "bn-off"}">${verdict}</span></td></tr>`;
  }).join("");
  const all = ELEMENTS.every((e) => Math.abs(offBy(e, eta)) < 2);
  const lightTwo = ELEMENTS.slice(0, 2).every((e) => Math.abs(offBy(e, eta)) < 2);
  const note = all
    ? tr("Alle tre passer.", "All three fit.")
    : lightTwo
      ? tr(
          "Helium og deuterium passer, og akkurat her sier Planck at det skal være. Men litium er tre ganger for mye: litiumproblemet, som ingen har løst ennå.",
          "Helium and deuterium fit, and right where Planck says it should be. But lithium is three times too much: the lithium problem, which nobody has solved yet.",
        )
      : tr(
          "Deuterium er den skarpeste vekten: det brennes lett opp, så jo mer vanlig stoff, jo mindre blir igjen.",
          "Deuterium is the sharpest scale: it burns up easily, so the more ordinary matter, the less is left.",
        );
  return `${bbnSvg(eta)}
    <table class="travel">
      <tr><td>${tr("Baryoner per foton", "Baryons per photon")}</td><td><b>${fmt2.format(eta)}·10<sup>−10</sup></b></td></tr>
      <tr><td>${tr("Vanlig stoff i dag", "Ordinary matter today")}</td><td><b>${fmt1.format(baryonShareOf(eta) * 100)} %</b> ${tr("av universet", "of the universe")}</td></tr>
      ${rows}
    </table>
    <p class="muted">${note}</p>`;
}

/** The box in the overview. */
export function bbnHtml(eta: number): string {
  return `<div class="kicker spaced">${tr("De tre første minuttene", "The first three minutes")}</div>
    <p class="muted">${tr(
      "Fra rundt ett sekund til noen minutter etter Big Bang var hele universet en fusjonsreaktor. Protoner og nøytroner ble til helium og litt deuterium og litium, før det ble for kaldt. Hvor mye av hvert, avhenger bare av hvor mye vanlig stoff det var per lyspartikkel. Dra og finn stedet der målingene passer.",
      "From about one second to a few minutes after the Big Bang the whole universe was a fusion reactor. Protons and neutrons became helium and a little deuterium and lithium, before it got too cold. How much of each depends only on how much ordinary matter there was per particle of light. Drag and find the place where the measurements fit.",
    )}</p>
    <label class="roche-slider">${tr("Vanlig stoff", "Ordinary matter")}
      <input type="range" data-bbn min="0" max="1000" value="${sliderOfEta(eta)}"/></label>
    <div class="row life-presets"><button type="button" class="btn ghost" data-act="bbn" data-eta="${PLANCK_ETA}">Planck</button><button type="button" class="btn ghost" data-act="bbn" data-eta="3.5">${tr("Lite", "Little")}</button><button type="button" class="btn ghost" data-act="bbn" data-eta="9">${tr("Mye", "Much")}</button></div>
    <div data-bbn-out>${bbnOut(eta)}</div>
    <p class="note">${tr(
      `Kurvene er det som blir laget, båndene det som er målt. Den stiplede linja er Planck (η = ${fmt3.format(PLANCK_ETA / 10)}·10<sup>−9</sup>), målt fra bakgrunnsstrålingen 380 000 år senere. At to så forskjellige målinger gir samme svar, er et av de sterkeste bevisene for Big Bang. Bare rundt 5 % av universet er vanlig stoff, så resten må være noe annet. Kurvene er tilnærminger (Steigman 2012), best mellom 4 og 8. Målinger: Aver mfl. 2021, Cooke mfl. 2018, Sbordone mfl. 2010.`,
      `The curves are what gets made, the bands what is measured. The dashed line is Planck (η = ${fmt3.format(PLANCK_ETA / 10)}·10<sup>−9</sup>), measured from the background radiation 380,000 years later. That two such different measurements give the same answer is one of the strongest pieces of evidence for the Big Bang. Only about 5 % of the universe is ordinary matter, so the rest must be something else. The curves are approximations (Steigman 2012), best between 4 and 8. Measurements: Aver et al. 2021, Cooke et al. 2018, Sbordone et al. 2010.`,
    )}</p>`;
}
