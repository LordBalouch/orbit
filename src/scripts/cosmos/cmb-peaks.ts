/* ORBIT level 6: «Flekkene i bakgrunnsstrålingen». The hot and cold spots in the background
   radiation are frozen sound waves from the young universe. How big the spots are, measured as
   peaks in the power spectrum, tells us what the universe is made of. Two sliders change a
   simplified spectrum: the amount of ordinary matter (which makes the odd peaks taller than the
   even ones, as a weight on a spring), and the total density (which bends space and moves the
   peaks: a closed universe makes the spots look bigger). The dots are the peaks Planck
   measured. It is a teaching model with one wave and one damping, not a real Boltzmann code. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 3 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

export interface Recipe {
  /** Ordinary matter, as a share of the critical density (Planck: 0.049). */
  baryons: number;
  /** Everything together (Planck: 1, flat). */
  total: number;
}
export const PLANCK: Recipe = { baryons: 0.049, total: 1 };

/** The peaks Planck measured: multipole and height, μK² (Planck 2018, rounded). */
const MEASURED: readonly [number, number][] = [
  [220, 5720],
  [537, 2580],
  [813, 2540],
  [1127, 1230],
  [1425, 820],
];

const ACOUSTIC = 302; // the acoustic scale for a flat universe
const PHASE = 0.27;
const DAMPING = 900;
const STEEP = 1.6;
/** The shift that baryons give the oscillation, at Planck's amount. */
const SHIFT = 0.133;

const scaleOf = (r: Recipe) => ACOUSTIC / Math.sqrt(r.total);
const shiftOf = (r: Recipe) => SHIFT * (r.baryons / PLANCK.baryons);

function raw(l: number, r: Recipe): number {
  const theta = Math.PI * (l / scaleOf(r) + PHASE);
  const b = shiftOf(r);
  const wave = (Math.cos(theta) - b) ** 2 + 0.18 * Math.sin(theta) ** 2;
  // The plateau at large scales, and the damping at small ones.
  const plateau = 0.35 * Math.exp(-l / 60);
  return (wave + plateau) * Math.exp(-((l / DAMPING) ** STEEP));
}

/** Height scaled so that Planck's own recipe matches the first measured peak. */
const NORM = MEASURED[0][1] / raw(MEASURED[0][0], PLANCK);
export const spectrum = (l: number, r: Recipe): number => NORM * raw(l, r);

/** Where the first peak sits. */
export const firstPeak = (r: Recipe): number => scaleOf(r) * (1 - PHASE);

/** The first peak over the second: higher with more ordinary matter. */
export const peakRatio = (r: Recipe): number => {
  const l1 = firstPeak(r);
  const l2 = scaleOf(r) * (2 - PHASE);
  return spectrum(l1, r) / spectrum(l2, r);
};

/** The size of the spots on the sky in degrees, from the first peak. */
export const spotDegrees = (r: Recipe): number => 180 / firstPeak(r);

// The spectrum: multipole 2–1800 across, 0–8000 μK² up.
const W = 300;
const H = 140;
const x = (l: number) => 24 + (l / 1800) * (W - 30);
const y = (d: number) => H - 14 - (Math.min(d, 8000) / 8000) * (H - 24);
const line = (r: Recipe) =>
  Array.from({ length: 180 }, (_, k) => 2 + k * 10)
    .map((l, k) => `${k ? "L" : "M"}${x(l).toFixed(1)},${y(spectrum(l, r)).toFixed(1)}`)
    .join("");

function picture(r: Recipe): string {
  const dots = MEASURED.map(
    ([l, d]) =>
      `<circle cx="${x(l).toFixed(1)}" cy="${y(d).toFixed(1)}" r="2.6" class="cp-planck"/>`,
  ).join("");
  const ticks = [500, 1000, 1500]
    .map(
      (l) =>
        `<text x="${x(l)}" y="${H - 2}" class="cp-tick" text-anchor="middle">${fmt.format(l)}</text>`,
    )
    .join("");
  return `<svg class="cmb-peaks" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Spekteret til flekkene", "The spectrum of the spots")}">
    <path d="${line(PLANCK)}" class="cp-ours"/><path d="${line(r)}" class="cp-yours"/>${dots}
    <text x="26" y="10" class="cp-tick">${tr("styrke", "strength")}</text>
    <text x="${W - 6}" y="10" class="cp-key" text-anchor="end">${tr("ditt", "yours")}</text>
    <text x="${W - 6}" y="21" class="cp-key planck" text-anchor="end">${tr("prikker: Planck", "dots: Planck")}</text>
    <text x="${W / 2}" y="10" class="cp-tick" text-anchor="middle">${tr("mindre flekker →", "smaller spots →")}</text>${ticks}</svg>`;
}

/** The part that changes with the sliders. */
export function peaksOut(r: Recipe): string {
  const shape =
    Math.abs(r.total - 1) < 0.03
      ? tr("Rommet er flatt.", "Space is flat.")
      : r.total > 1
        ? tr(
            "Rommet er lukket, så flekkene ser større ut.",
            "Space is closed, so the spots look bigger.",
          )
        : tr(
            "Rommet er åpent, så flekkene ser mindre ut.",
            "Space is open, so the spots look smaller.",
          );
  return `${picture(r)}<p>${tr(
    `Første topp ved ${fmt.format(firstPeak(r))}: flekkene er omtrent ${fmt1.format(spotDegrees(r))}° store, ${fmt1.format(spotDegrees(r) * 2)} ganger fullmånen. ${shape} Første topp er ${fmt1.format(peakRatio(r))} ganger den andre.`,
    `First peak at ${fmt.format(firstPeak(r))}: the spots are about ${fmt1.format(spotDegrees(r))}° across, ${fmt1.format(spotDegrees(r) * 2)} times the full Moon. ${shape} The first peak is ${fmt1.format(peakRatio(r))} times the second.`,
  )}</p>`;
}

/** Sliders: ordinary matter 0–0.15, total 0.5–1.5. */
export const baryonsOf = (s: number): number => (0.15 * s) / 1000;
export const totalOf = (s: number): number => 0.5 + s / 1000;

/** The box. */
export function peaksHtml(r: Recipe): string {
  return `<div class="kicker spaced">${tr("Flekkene i bakgrunnsstrålingen", "The spots in the background radiation")}</div>
    <p class="muted">${tr(
      "Flekkene er frosne lydbølger fra da universet var 380 000 år. Hvor store de er, og hvor høye toppene i spekteret blir, avslører hva universet består av. Dra og prøv å treffe Plancks prikker.",
      "The spots are frozen sound waves from when the universe was 380,000 years old. How big they are, and how tall the peaks in the spectrum are, gives away what the universe is made of. Drag and try to hit Planck's dots.",
    )}</p>
    <label class="roche-slider"><span>${tr("Vanlig stoff", "Ordinary matter")} <b data-cp-value="baryons">${fmt2.format(r.baryons)}</b></span><input type="range" min="0" max="1000" step="1" data-cp="baryons" value="${Math.round((r.baryons / 0.15) * 1000)}"/></label>
    <label class="roche-slider"><span>${tr("Alt til sammen", "Everything together")} <b data-cp-value="total">${fmt2.format(r.total)}</b></span><input type="range" min="0" max="1000" step="1" data-cp="total" value="${Math.round((r.total - 0.5) * 1000)}"/></label>
    <div data-cp-out>${peaksOut(r)}</div>
    <p class="note">${tr(
      `Planck fant ${fmt2.format(PLANCK.baryons)} vanlig stoff og et flatt rom. Mer vanlig stoff er som et lodd på en fjær: bølgene presses lenger ned, og annenhver topp blir høyere. En forenklet modell med én bølge og én demping, ikke en ekte utregning.`,
      `Planck found ${fmt2.format(PLANCK.baryons)} ordinary matter and flat space. More ordinary matter is like a weight on a spring: the waves are pressed further down, and every other peak grows taller. A simplified model with one wave and one damping, not a real calculation.`,
    )}</p>`;
}

export const recipeText = (v: number): string => fmt2.format(v);
