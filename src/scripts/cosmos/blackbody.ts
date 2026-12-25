/* ORBIT level 6: «Bakgrunnsstrålingen er en perfekt svart kropp». The spectrum COBE's FIRAS
   measured (Fixsen et al. 1996, Table 4; NASA LAMBDA), against the curve of a black body at a
   temperature the slider sets. At 2.725 K every point sits on the curve, to a part in ten
   thousand: the best black body ever measured in nature, and the proof that the universe was
   once hot and dense. The error bars are drawn 400 times bigger, or they could not be seen. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2s = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const fmt3 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

/** FIRAS: frequency (cm⁻¹), brightness (MJy/sr) and its 1σ error (kJy/sr). */
const FIRAS: readonly (readonly [number, number, number])[] = [
  [2.27, 200.723, 14],
  [2.72, 249.508, 19],
  [3.18, 293.024, 25],
  [3.63, 327.77, 23],
  [4.08, 354.081, 22],
  [4.54, 372.079, 21],
  [4.99, 381.493, 18],
  [5.45, 383.478, 18],
  [5.9, 378.901, 16],
  [6.35, 368.833, 14],
  [6.81, 354.063, 13],
  [7.26, 336.278, 12],
  [7.71, 316.076, 11],
  [8.17, 293.924, 10],
  [8.62, 271.432, 11],
  [9.08, 248.239, 12],
  [9.53, 225.94, 14],
  [9.98, 204.327, 16],
  [10.44, 183.262, 18],
  [10.89, 163.83, 22],
  [11.34, 145.75, 22],
  [11.8, 128.835, 23],
  [12.25, 113.568, 23],
  [12.71, 99.451, 23],
  [13.16, 87.036, 22],
  [13.61, 75.876, 21],
  [14.07, 65.766, 20],
  [14.52, 57.008, 19],
  [14.97, 49.223, 19],
  [15.43, 42.267, 19],
  [15.88, 36.352, 21],
  [16.34, 31.062, 23],
  [16.79, 26.58, 26],
  [17.24, 22.644, 28],
  [17.7, 19.255, 30],
  [18.15, 16.391, 32],
  [18.61, 13.811, 33],
  [19.06, 11.716, 35],
  [19.51, 9.921, 41],
  [19.97, 8.364, 55],
  [20.42, 7.087, 88],
  [20.87, 5.801, 155],
  [21.33, 4.523, 282],
];

const H = 6.62607015e-34;
const K = 1.380649e-23;
const C = 299792458;
/** How many times bigger the error bars are drawn. */
const BLOW_UP = 400;

/** A black body's brightness at a frequency in cm⁻¹ and a temperature, in MJy/sr. */
export function planckOf(waveNumber: number, kelvin: number): number {
  const nu = C * waveNumber * 100;
  const b = (2 * H * nu ** 3) / C ** 2 / Math.expm1((H * nu) / (K * kelvin));
  return b / 1e-20;
}

/** χ² of the FIRAS points against a black body. */
export const chi2Of = (kelvin: number): number =>
  FIRAS.reduce((s, [w, b, e]) => s + ((b - planckOf(w, kelvin)) / (e / 1000)) ** 2, 0);

/** The temperature that fits best, to a hundred-thousandth of a kelvin. */
export const BEST_KELVIN: number = (() => {
  let best = 2.7;
  for (let t = 2.7; t <= 2.75; t += 1e-5) if (chi2Of(t) < chi2Of(best)) best = t;
  return best;
})();

/** The furthest any point lies from the best curve, in its own standard deviations. */
export const MOST_SIGMA = Math.max(
  ...FIRAS.map(([w, b, e]) => Math.abs(b - planckOf(w, BEST_KELVIN)) / (e / 1000)),
);

/** The typical error of a point (the median), as a share of the peak brightness. */
export const TYPICAL_ERROR =
  [...FIRAS.map(([, , e]) => e)].sort((a, b) => a - b)[FIRAS.length >> 1] /
  1000 /
  Math.max(...FIRAS.map(([, b]) => b));

/** The slider: 0..1000 for 1.5 to 4.5 K. */
export const kelvinOf = (s: number): number => 1.5 + (3 * s) / 1000;
export const sliderOfKelvin = (t: number): number => Math.round(((t - 1.5) * 1000) / 3);

// The drawing.
const W = 300;
const HT = 160;
const LEFT = 30;
const RIGHT = 8;
const TOP = 10;
const BOTTOM = 26;
const W_MAX = 22;
const xOf = (w: number) => LEFT + ((W - LEFT - RIGHT) * w) / W_MAX;

function blackbodySvg(kelvin: number): string {
  // The peak grows as T³; the axis grows with it.
  const top = Math.max(420, 1.08 * planckOf(2.82 * (kelvin / 1.4388), kelvin));
  const yOf = (b: number) => TOP + (HT - TOP - BOTTOM) * (1 - Math.max(0, b) / top);
  const points: string[] = [];
  for (let k = 1; k <= 120; k++) {
    const w = (k / 120) * W_MAX;
    points.push(`${xOf(w).toFixed(1)},${yOf(planckOf(w, kelvin)).toFixed(1)}`);
  }
  const data = FIRAS.map(([w, b, e]) => {
    const bar = ((e / 1000) * BLOW_UP) / 2;
    return `<line class="bb-bar" x1="${xOf(w).toFixed(1)}" x2="${xOf(w).toFixed(1)}" y1="${yOf(b - bar).toFixed(1)}" y2="${yOf(b + bar).toFixed(1)}"/><circle class="bb-dot" cx="${xOf(w).toFixed(1)}" cy="${yOf(b).toFixed(1)}" r="1.6"/>`;
  }).join("");
  // Ticks in GHz: 1 cm⁻¹ is 29.98 GHz.
  const ticks = [100, 200, 300, 400, 500, 600]
    .map((ghz) => {
      const x = xOf(ghz / 29.9792458).toFixed(1);
      return `<line class="bb-axis" x1="${x}" x2="${x}" y1="${HT - BOTTOM}" y2="${HT - BOTTOM + 3}"/><text class="bb-tick" x="${x}" y="${HT - BOTTOM + 12}">${ghz}</text>`;
    })
    .join("");
  return `<svg class="bh-blackbody" viewBox="0 0 ${W} ${HT}" role="img" aria-label="${tr("Spekteret til bakgrunnsstrålingen mot en svart kropp", "The spectrum of the background radiation against a black body")}">
    <line class="bb-axis" x1="${LEFT}" y1="${HT - BOTTOM}" x2="${W - RIGHT}" y2="${HT - BOTTOM}"/>
    <line class="bb-axis" x1="${LEFT}" y1="${TOP}" x2="${LEFT}" y2="${HT - BOTTOM}"/>
    ${ticks}
    <polyline class="bb-curve" points="${points.join(" ")}"/>
    ${data}
    <text class="bb-tick start" x="${LEFT + 4}" y="${TOP + 8}">${tr("lysstyrke", "brightness")}</text>
    <text class="bb-tick" x="${((LEFT + W - RIGHT) / 2).toFixed(1)}" y="${HT - 2}">${tr("frekvens, GHz", "frequency, GHz")}</text>
  </svg>`;
}

/** The drawing and the numbers for a temperature. */
export function blackbodyOut(kelvin: number): string {
  const sigma = Math.sqrt(Math.max(0, chi2Of(kelvin) - chi2Of(BEST_KELVIN)));
  const peakGhz = (2.821 * K * kelvin) / H / 1e9;
  const verdict =
    sigma < 3
      ? tr(
          `Alle de 43 punktene ligger på kurven, ingen mer enn ${fmt1.format(MOST_SIGMA)} standardavvik unna. Og målefeilen er bare rundt 1 av ${fmt.format(Math.round(1 / TYPICAL_ERROR / 1000) * 1000)} av toppen.`,
          `All 43 points lie on the curve, none more than ${fmt1.format(MOST_SIGMA)} standard deviations off. And the error is only about 1 in ${fmt.format(Math.round(1 / TYPICAL_ERROR / 1000) * 1000)} of the peak.`,
        )
      : (() => {
          // At the peak the brightness goes as T³.
          const off = (kelvin / BEST_KELVIN) ** 3 - 1;
          const pct = fmt2s.format(Math.abs(off) * 100);
          return off > 0
            ? tr(
                `Bommer: kurven er ${pct} % for høy ved toppen, og målefeilen er bare 1 av ${fmt.format(Math.round(1 / TYPICAL_ERROR / 1000) * 1000)}.`,
                `Misses: the curve is ${pct} % too high at the peak, and the error is only 1 in ${fmt.format(Math.round(1 / TYPICAL_ERROR / 1000) * 1000)}.`,
              )
            : tr(
                `Bommer: kurven er ${pct} % for lav ved toppen, og målefeilen er bare 1 av ${fmt.format(Math.round(1 / TYPICAL_ERROR / 1000) * 1000)}.`,
                `Misses: the curve is ${pct} % too low at the peak, and the error is only 1 in ${fmt.format(Math.round(1 / TYPICAL_ERROR / 1000) * 1000)}.`,
              );
        })();
  return `${blackbodySvg(kelvin)}
    <table class="travel">
      <tr><td>${tr("Temperatur", "Temperature")}</td><td><b>${fmt3.format(kelvin)} K</b></td></tr>
      <tr><td>${tr("Sterkest ved", "Brightest at")}</td><td><b>${fmt.format(peakGhz)} GHz</b></td></tr>
      <tr><td>${tr("Passer best", "Fits best")}</td><td><b>${fmt3.format(BEST_KELVIN)} K</b></td></tr>
    </table>
    <p class="${sigma < 3 ? "muted" : "warn"}">${verdict}</p>`;
}

const PRESETS: readonly (readonly [number, string])[] = [
  [2.725, "COBE 2,725 K"],
  [3.5, tr("Penzias og Wilson 3,5 K", "Penzias and Wilson 3.5 K")],
  [2, "2 K"],
];

/** The box in the overview. */
export function blackbodyHtml(kelvin: number): string {
  return `<div class="kicker spaced">${tr("En perfekt svart kropp", "A perfect black body")}</div>
    <p class="muted">${tr(
      "Noe som er varmt og tett nok, sender ut lys med et spekter som bare avhenger av temperaturen: en svart kropp. Hvis universet en gang var varmt og tett, må bakgrunnsstrålingen ha akkurat den formen. COBE-satellitten målte spekteret i 1989–1990. Prikkene er målingene, kurven en svart kropp. Dra temperaturen.",
      "Anything hot and dense enough gives off light with a spectrum that depends only on its temperature: a black body. If the universe was once hot and dense, the background radiation must have exactly that shape. The COBE satellite measured the spectrum in 1989–1990. The dots are the measurements, the curve a black body. Drag the temperature.",
    )}</p>
    <label class="roche-slider">${tr("Temperatur", "Temperature")}
      <input type="range" data-blackbody min="0" max="1000" value="${sliderOfKelvin(kelvin)}"/></label>
    <div class="row life-presets">${PRESETS.map(([t, name]) => `<button type="button" class="btn ghost" data-act="blackbody" data-k="${t}">${name}</button>`).join("")}</div>
    <div data-blackbody-out>${blackbodyOut(kelvin)}</div>
    <p class="note">${tr(
      `Feilstolpene er tegnet ${BLOW_UP} ganger større, ellers ville de ikke synes. Da John Mather viste grafen på et møte i januar 1990, reiste salen seg og klappet. Mather og George Smoot fikk Nobelprisen i 2006. Penzias og Wilson målte 3,5 K med stor usikkerhet i 1965. Data: COBE FIRAS (Fixsen mfl. 1996), NASA LAMBDA.`,
      `The error bars are drawn ${BLOW_UP} times bigger, or they could not be seen. When John Mather showed the graph at a meeting in January 1990, the room rose and applauded. Mather and George Smoot won the Nobel Prize in 2006. Penzias and Wilson measured 3.5 K with a large uncertainty in 1965. Data: COBE FIRAS (Fixsen et al. 1996), NASA LAMBDA.`,
    )}</p>`;
}
