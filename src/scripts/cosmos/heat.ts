/* ORBIT level 5: «Hvor varm er hopen?». The gas in a cluster sits in the same pit of gravity as
   the galaxies, so its atoms move about as fast: kT ≈ μ m_p σ² (μ = 0.6, the mass of a particle in
   the ionised gas in protons). The spread in speed of the galaxies, σ, gives the temperature, and
   the temperature gives the light: each photon carries about kT, which is X-rays. The measured
   temperatures are rough figures from X-ray satellites; the speeds are from the galaxies. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const MU = 0.6;
const PROTON = 1.6726e-27; // kg
const EV = 1.602177e-19; // J
const KELVIN_PER_KEV = 1.16045e7;
/** Planck's constant times the speed of light, in keV nm. */
const HC = 1.23984;

/** kT in keV for a spread in speed σ (km/s). */
export const kevOf = (sigma: number): number => (MU * PROTON * (sigma * 1e3) ** 2) / EV / 1e3;

/** The temperature in kelvin for a kT in keV. */
export const kelvinOf = (kev: number): number => kev * KELVIN_PER_KEV;

/** The wavelength of a photon carrying kT, nm. */
export const wavelengthOf = (kev: number): number => HC / kev;

/** Which kind of light a wavelength (nm) is. */
export function bandOf(nm: number): string {
  if (nm < 10) return tr("røntgen", "X-rays");
  if (nm < 400) return tr("ultrafiolett", "ultraviolet");
  if (nm < 700) return tr("synlig lys", "visible light");
  if (nm < 1e6) return tr("infrarødt", "infrared");
  return tr("radio", "radio");
}

/** Clusters with a spread in speed (km/s) and a measured temperature (keV). */
const HOT: readonly (readonly [string, string, number, number])[] = [
  ["Fornax", "Fornax", 370, 1.2],
  ["Virgo", "Virgo", 760, 2.4],
  ["Perseus", "Perseus", 1280, 6.5],
  ["Coma", "Coma", 1008, 8.2],
  ["El Gordo", "El Gordo", 1320, 14.5],
];

/** Things to hold the heat up against, in kelvin. */
const SCALE: readonly (readonly [number, string, string])[] = [
  [293, "romtemperatur", "room temperature"],
  [5800, "solas overflate", "the Sun's surface"],
  [1.57e7, "solas kjerne", "the Sun's core"],
];

function thermometer(kelvin: number): string {
  const lo = 2;
  const hi = 9;
  const y = (k: number) => 210 - ((Math.log10(k) - lo) / (hi - lo)) * 190;
  const marks = SCALE.map(
    ([k, no, en]) =>
      `<line class="ht-mark" x1="44" x2="60" y1="${y(k).toFixed(1)}" y2="${y(k).toFixed(1)}"/><text class="ht-label" x="66" y="${(y(k) + 4).toFixed(1)}">${tr(no, en)}</text>`,
  ).join("");
  const top = Math.max(20, Math.min(210, y(kelvin)));
  return `<svg class="ht-pic" viewBox="0 0 220 240" role="img" aria-label="${tr("Termometer", "Thermometer")}">
    <rect class="ht-tube" x="44" y="14" width="16" height="200" rx="8"/>
    <rect class="ht-fill" x="47" y="${top.toFixed(1)}" width="10" height="${(212 - top).toFixed(1)}" rx="5"/>
    <circle class="ht-bulb" cx="52" cy="220" r="14"/>
    ${marks}
    <text class="ht-now" x="66" y="${(top + 4).toFixed(1)}">${tr("hopen", "the cluster")}: ${fmt.format(kelvin / 1e6)} ${tr("mill. grader", "million K")}</text>
  </svg>`;
}

/** The live part. */
export function heatOut(sigma: number): string {
  const kev = kevOf(sigma);
  const nm = wavelengthOf(kev);
  const known = HOT.find(([, , s]) => s === sigma);
  return `${thermometer(kelvinOf(kev))}
    <table class="travel">
      <tr><td>${tr("Spredning i fart", "Spread in speed")}</td><td><b>${fmt.format(sigma)} km/s</b></td></tr>
      <tr><td>${tr("Temperatur", "Temperature")}</td><td>${fmt.format(kelvinOf(kev) / 1e6)} ${tr("millioner grader", "million kelvin")} (${fmt1.format(kev)} keV)</td></tr>
      <tr><td>${tr("Lyset gassen sender ut", "The light the gas gives off")}</td><td>${fmt2.format(nm)} nm, ${bandOf(nm)}</td></tr>
      ${known ? `<tr><td>${tr(`Målt i ${known[0]}`, `Measured in ${known[1]}`)}</td><td>${fmt.format(kelvinOf(known[3]) / 1e6)} ${tr("millioner grader", "million kelvin")} (${fmt1.format(known[3])} keV)</td></tr>` : ""}
    </table>`;
}

/** The box. */
export function heatHtml(sigma: number): string {
  return `<div class="kicker spaced">${tr("Hvor varm er hopen?", "How hot is the cluster?")}</div>
    <p class="muted">${tr(
      "Gassen i en hop ligger i den samme gropa av tyngdekraft som galaksene, så atomene farer omtrent like fort. Da gir farten til galaksene temperaturen til gassen. Dra i farten, eller velg en hop.",
      "The gas in a cluster lies in the same pit of gravity as the galaxies, so its atoms rush about about as fast. So the speed of the galaxies gives the temperature of the gas. Drag the speed, or pick a cluster.",
    )}</p>
    <div class="row life-presets">${HOT.map(
      ([no, en, s]) =>
        `<button type="button" class="btn ghost" data-act="heat" data-sigma="${s}" aria-pressed="${s === sigma}">${tr(no, en)}</button>`,
    ).join("")}</div>
    <label class="roche-slider">${tr("Spredning i fart", "Spread in speed")}
      <input type="range" data-heat min="100" max="1600" step="10" value="${sigma}"/></label>
    <div data-heat-out>${heatOut(sigma)}</div>
    <p class="note">${tr(
      "kT ≈ μ·m<sub>p</sub>·σ² med μ = 0,6. Gassen er så tynn, noen atomer per liter, at den nesten ikke kjøles: den har holdt seg varm i milliarder av år. Ved slike temperaturer har hvert foton omtrent energien kT, og det er røntgen; derfor ble gassen først sett fra satellitter på 1970-tallet. Målte temperaturer fra røntgen, avrundet; El Gordo fra Menanteau mfl. 2012.",
      "kT ≈ μ·m<sub>p</sub>·σ² with μ = 0.6. The gas is so thin, a few atoms per litre, that it hardly cools: it has stayed hot for billions of years. At such temperatures each photon carries about kT, and that is X-rays; that is why the gas was first seen from satellites in the 1970s. Measured temperatures from X-rays, rounded; El Gordo from Menanteau et al. 2012.",
    )}</p>`;
}
