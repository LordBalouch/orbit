/* ORBIT, black holes: «Hvordan rakk de å bli så store?». A seed hole grows by eating gas, but no
   faster than the Eddington limit (power.ts): eating at the limit, with a share η of what falls
   in given off as light, the mass grows as

     M(t) = M₀ exp(λ (1 − η) / η · t / 450 Myr),

   where λ is the share of the time it eats at full speed. With η = 0.1 and λ = 1 it doubles every
   35 million years. The seed starts 100 million years after the Big Bang (z ≈ 30). The curve is
   held up against five holes seen early, their ages from flat ΛCDM with Planck 2018. Efficient
   eating is slow growing: the more of the mass that turns into light, the less is left to grow. */

import { LOCALE, tr } from "../shared/language.ts";
import { escapeHtml } from "../shared/explorer.ts";

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmtS = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });

/** The Salpeter time σ_T c / (4πG m_p), million years. */
const SALPETER = 450;
/** When the seed starts, million years after the Big Bang. */
const START = 100;

/** The age of the universe at redshift z, million years (flat ΛCDM, Planck 2018). */
function ageAt(z: number): number {
  const h0 = (67.66 / 3.0857e19) * 3.15576e13; // per million years
  const om = 0.3111;
  const ol = 1 - om;
  return (2 / (3 * h0 * Math.sqrt(ol))) * Math.asinh(Math.sqrt(ol / om) * (1 + z) ** -1.5);
}

/** Five holes seen early: name, redshift, mass in solar masses. */
const FIRST_HOLES: [string, number, number][] = [
  ["GN-z11", 10.6, 1.6e6],
  ["UHZ1", 10.1, 4e7],
  ["ULAS J1342+0928", 7.54, 7.8e8],
  ["J0313–1806", 7.64, 1.6e9],
  ["J0100+2802", 6.3, 1.2e10],
];

/** The holes with their ages, million years. */
export const firstHoles = (): [string, number, number][] =>
  FIRST_HOLES.map(([name, z, m]) => [name, ageAt(z), m]);

/** How long the mass takes to double, million years. */
export const doublingMyr = (lambda: number, eta: number): number =>
  (Math.LN2 * SALPETER * eta) / ((1 - eta) * lambda);

/** The mass at t million years after the Big Bang. */
export function grownTo(seed: number, lambda: number, eta: number, t: number): number {
  if (t <= START) return seed;
  return seed * 2 ** ((t - START) / doublingMyr(lambda, eta));
}

/** Slider maps. */
export const seedOf = (s: number): number => 10 * 10 ** ((5 * s) / 1000);
export const seedSlider = (m: number): number => Math.round((1000 * Math.log10(m / 10)) / 5);
export const lambdaOf = (s: number): number => 0.1 + (0.9 * s) / 1000;
export const etaOf = (s: number): number => 0.05 + (0.27 * s) / 1000;

// The picture: mass against time, both on scales that fit.
const W = 320;
const H = 190;
const LEFT = 34;
const RIGHT = 8;
const TOP = 10;
const BOTTOM = 30;
const T_MAX = 1000;
const M_LOW = 10;
const M_HIGH = 1e11;
const xOf = (t: number) => LEFT + ((W - LEFT - RIGHT) * t) / T_MAX;
const yOf = (m: number) =>
  H - BOTTOM - ((H - BOTTOM - TOP) * Math.log10(m / M_LOW)) / Math.log10(M_HIGH / M_LOW);

const LABEL_AT: Record<string, [number, number, boolean]> = {
  "J0313–1806": [-6, -3, true],
  "ULAS J1342+0928": [6, 9, false],
  "J0100+2802": [4, -7, true],
};

/** A mass in words: millions and billions spelt out. */
function massText(m: number): string {
  if (m >= 1e9) return tr(`${fmtS.format(m / 1e9)} milliarder`, `${fmtS.format(m / 1e9)} billion`);
  if (m >= 1e6) return tr(`${fmtS.format(m / 1e6)} millioner`, `${fmtS.format(m / 1e6)} million`);
  return fmtS.format(m);
}

function growthSvg(seed: number, lambda: number, eta: number): string {
  let d = "";
  for (let t = START; t <= T_MAX; t += 5) {
    const m = grownTo(seed, lambda, eta, t);
    if (m > M_HIGH) {
      // Stop at the top edge.
      const tTop = START + doublingMyr(lambda, eta) * Math.log2(M_HIGH / seed);
      d += `L${xOf(tTop).toFixed(1)},${yOf(M_HIGH).toFixed(1)}`;
      break;
    }
    d += `${d ? "L" : "M"}${xOf(t).toFixed(1)},${yOf(m).toFixed(1)}`;
  }
  const dots = firstHoles()
    .map(([name, age, m]) => {
      const reached = grownTo(seed, lambda, eta, age) >= m;
      // Labels to the right, except those near the right edge or on top of each other.
      const [dx, dy, end] = LABEL_AT[name] ?? [6, 3, false];
      return `<circle cx="${xOf(age).toFixed(1)}" cy="${yOf(m).toFixed(1)}" r="4" class="${reached ? "gr-hole yes" : "gr-hole"}"><title>${escapeHtml(name)}</title></circle><text x="${(xOf(age) + dx).toFixed(1)}" y="${(yOf(m) + dy).toFixed(1)}" class="${end ? "gr-name end" : "gr-name"}">${escapeHtml(name)}</text>`;
    })
    .join("");
  const ticksX = [0, 200, 400, 600, 800, 1000]
    .map(
      (t) =>
        `<text x="${(t === T_MAX ? xOf(t) + 4 : xOf(t)).toFixed(1)}" y="${H - BOTTOM + 11}" class="${t === T_MAX ? "gr-tick end" : "gr-tick"}">${fmt0.format(t)}</text>`,
    )
    .join("");
  const ticksY = [1e2, 1e4, 1e6, 1e8, 1e10]
    .map(
      (m) =>
        `<text x="${LEFT - 4}" y="${(yOf(m) + 3).toFixed(1)}" class="gr-tick end">10<tspan dy="-4" font-size="7">${Math.log10(m)}</tspan></text>`,
    )
    .join("");
  return `<svg class="bh-growth" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Hullet vokser", "The hole grows")}">
    <line x1="${LEFT}" y1="${H - BOTTOM}" x2="${W - RIGHT}" y2="${H - BOTTOM}" class="gr-axis"/>
    <line x1="${LEFT}" y1="${TOP}" x2="${LEFT}" y2="${H - BOTTOM}" class="gr-axis"/>
    ${ticksX}${ticksY}
    <text x="${(LEFT + W - RIGHT) / 2}" y="${H - 4}" class="gr-tick">${tr("millioner år etter Big Bang", "million years after the Big Bang")}</text>
    <path d="${d}" class="gr-curve"/>${dots}</svg>`;
}

/** The words under the picture. */
export function growthOut(seed: number, lambda: number, eta: number): string {
  const holes = firstHoles();
  const reached = holes.filter(([, age, m]) => grownTo(seed, lambda, eta, age) >= m);
  const at = grownTo(seed, lambda, eta, holes[3][1]);
  return `${growthSvg(seed, lambda, eta)}
    <p>${tr(
      `Hullet dobler seg på ${fmt0.format(doublingMyr(lambda, eta))} millioner år. Da J0313–1806 lyste, ${fmt0.format(holes[3][1])} millioner år etter Big Bang, veide det ${massText(at)} solmasser, mot ${massText(holes[3][2])} for kvasaren. Det rekker ${reached.length ? `${reached.length} av de ${holes.length}` : `ingen av de ${holes.length}`} kjente hullene.`,
      `The hole doubles every ${fmt0.format(doublingMyr(lambda, eta))} million years. When J0313–1806 shone, ${fmt0.format(holes[3][1])} million years after the Big Bang, it weighed ${massText(at)} solar masses, against ${massText(holes[3][2])} for the quasar. It reaches ${reached.length ? reached.length : "none"} of the ${holes.length} known holes.`,
    )}</p>`;
}

/** The box. */
export function growthHtml(seed: number, lambda: number, eta: number): string {
  const seeds: [string, number][] = [
    [tr("Rest etter en av de første stjernene", "Left by one of the first stars"), 100],
    [tr("Gassky som falt rett sammen", "Gas cloud that collapsed at once"), 1e5],
  ];
  return `<div class="kicker spaced">${tr("Hvordan rakk de å bli så store?", "How did they grow so big so fast?")}</div>
    <p class="muted">${tr(
      "Teleskopene ser svarte hull på en milliard solmasser bare 700 millioner år etter Big Bang. Et hull kan ikke spise fortere enn Eddington-grensen. Start med et frø og se om det rekker fram.",
      "Telescopes see black holes of a billion solar masses only 700 million years after the Big Bang. A hole cannot eat faster than the Eddington limit. Start with a seed and see if it gets there in time.",
    )}</p>
    <div class="row life-presets">${seeds
      .map(
        ([name, m]) =>
          `<button type="button" class="btn ghost" data-act="growth-seed" data-m="${m}">${name}</button>`,
      )
      .join("")}</div>
    <label class="roche-slider">${tr("Frøet", "The seed")}
      <input type="range" data-growth="seed" min="0" max="1000" value="${seedSlider(seed)}"/></label>
    <label class="roche-slider">${tr("Spiser for fullt", "Eats at full speed")}
      <input type="range" data-growth="lambda" min="0" max="1000" value="${Math.round(((lambda - 0.1) / 0.9) * 1000)}"/></label>
    <label class="roche-slider">${tr("Blir til lys", "Turns into light")}
      <input type="range" data-growth="eta" min="0" max="1000" value="${Math.round(((eta - 0.05) / 0.27) * 1000)}"/></label>
    <div class="note" data-growth-values>${growthValues(seed, lambda, eta)}</div>
    <div data-growth-out>${growthOut(seed, lambda, eta)}</div>
    <p class="note">${tr(
      "Jo mer av massen som blir til lys, jo saktere vokser hullet: lyset dytter gassen unna, og det som ble lys, legges ikke til hullet. Et hull som spinner fort, lyser mer og vokser saktere. Hullene: GN-z11 (Maiolino mfl. 2024), UHZ1 (Bogdán mfl. 2024), ULAS J1342+0928 (Bañados mfl. 2018), J0313–1806 (Wang mfl. 2021) og J0100+2802 (Wu mfl. 2015). Massene er usikre med en faktor to eller mer.",
      "The more of the mass that turns into light, the slower the hole grows: the light pushes the gas away, and what became light is not added to the hole. A hole that spins fast shines more and grows more slowly. The holes: GN-z11 (Maiolino et al. 2024), UHZ1 (Bogdán et al. 2024), ULAS J1342+0928 (Bañados et al. 2018), J0313–1806 (Wang et al. 2021) and J0100+2802 (Wu et al. 2015). The masses are uncertain by a factor of two or more.",
    )}</p>`;
}

/** The values the sliders are at. */
export function growthValues(seed: number, lambda: number, eta: number): string {
  return tr(
    `Frø ${fmtS.format(seed)} solmasser · spiser for fullt ${fmt0.format(lambda * 100)} % av tida · ${fmt0.format(eta * 100)} % blir lys`,
    `Seed ${fmtS.format(seed)} solar masses · eats at full speed ${fmt0.format(lambda * 100)}% of the time · ${fmt0.format(eta * 100)}% turns into light`,
  );
}
