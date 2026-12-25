/* ORBIT level 6: «Den mørke tidsalderen og de første stjernene». After the background radiation
   was sent out the universe went dark: neutral gas and nothing to shine. The first stars lit up
   after a hundred million years or so, and the light of the first galaxies tore the electrons off
   the hydrogen in bubbles that grew until they filled everything, by about a billion years. How
   much was ionised follows the tanh model Planck uses, with reionisation halfway at z = 7.7
   (Planck 2018) and a width of Δz = 0.5. The bubbles in the drawing are random, sized to cover
   that share. The hydrogen of the dark ages can only be seen in its 21 cm line, stretched by
   1 + z; EDGES (Bowman et al. 2018) reported a dip at 78 MHz, which SARAS 3 (Singh et al. 2022)
   did not find. */

import { LOCALE, tr } from "../shared/language.ts";
import { AGE, redshiftAtLookback } from "./cosmology.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

const Z_HALF = 7.67;
const DZ = 0.5;
const CMB_NOW = 2.7255;

/** The share of the hydrogen that is ionised at redshift z (Planck's tanh model). */
export function ionisedAt(z: number): number {
  const y = (1 + z) ** 1.5;
  const yHalf = (1 + Z_HALF) ** 1.5;
  const dy = 1.5 * Math.sqrt(1 + Z_HALF) * DZ;
  return 0.5 * (1 + Math.tanh((yHalf - y) / dy));
}

/** The redshift at a time since the Big Bang (Gyr). */
export const redshiftAtAge = (gyr: number): number => redshiftAtLookback(AGE - gyr);

/** The slider: 0..1000 for 0.38 million to 1.2 billion years, on a log scale. */
const T_LOW = 3.8e-4;
const T_HIGH = 1.2;
export const darkAgeOf = (s: number): number => T_LOW * (T_HIGH / T_LOW) ** (s / 1000);
export const sliderOfDarkAge = (gyr: number): number =>
  Math.round((1000 * Math.log(gyr / T_LOW)) / Math.log(T_HIGH / T_LOW));

/** Paints the gas: dark and neutral, stars as dots, ionised bubbles in blue. */
export function paintDarkAges(canvas: HTMLCanvasElement, gyr: number): void {
  const g = canvas.getContext("2d");
  if (!g) return;
  const w = canvas.width;
  const h = canvas.height;
  const z = redshiftAtAge(gyr);
  const x = ionisedAt(z);
  g.fillStyle = gyr < 0.001 ? "#3b1d0a" : "#0b0f1a";
  g.fillRect(0, 0, w, h);
  let seed = 23;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const n = 40;
  const centres = Array.from({ length: n }, () => [rnd() * w, rnd() * h]);
  if (x > 0.001) {
    // Random discs cover 1 − exp(−n π r² / area) of the picture.
    const r = Math.sqrt(
      (-Math.log(Math.max(1e-6, 1 - Math.min(x, 0.9999))) * w * h) / (n * Math.PI),
    );
    g.fillStyle = "rgba(96, 165, 250, 0.55)";
    for (const [cx, cy] of centres) {
      g.beginPath();
      g.arc(cx, cy, r, 0, 2 * Math.PI);
      g.fill();
    }
  }
  if (gyr > 0.1) {
    // The first stars and galaxies, more as time goes on.
    const stars = Math.min(n, Math.round(n * Math.min(1, (gyr - 0.1) / 0.4)));
    g.fillStyle = "#fde68a";
    for (const [cx, cy] of centres.slice(0, Math.max(1, stars))) {
      g.beginPath();
      g.arc(cx, cy, 1.8, 0, 2 * Math.PI);
      g.fill();
    }
  }
}

/** The words and numbers for a time. */
export function darkAgesOut(gyr: number): string {
  const z = redshiftAtAge(gyr);
  const x = ionisedAt(z);
  const mhz = 1420.4 / (1 + z);
  const era =
    gyr < 0.1
      ? tr(
          "Den mørke tidsalderen: bare nøytral gass og den svake gløden fra bakgrunnsstrålingen, ingen stjerner. Det eneste som kan fortelle om denne tiden, er 21 cm-lyset fra hydrogenet.",
          "The dark ages: only neutral gas and the faint glow of the background radiation, no stars. The only thing that can tell of this time is the 21 cm light from the hydrogen.",
        )
      : x < 0.5
        ? tr(
            "Morgengryet: de første stjernene tennes i klumper av mørk materie. Lyset deres river elektronene av hydrogenet rundt dem, i bobler som vokser.",
            "Cosmic dawn: the first stars light up in clumps of dark matter. Their light tears the electrons off the hydrogen round them, in bubbles that grow.",
          )
        : x < 0.99
          ? tr(
              "Boblene smelter sammen. Snart er gassen mellom galaksene ionisert overalt.",
              "The bubbles merge. Soon the gas between the galaxies is ionised everywhere.",
            )
          : tr(
              "Ferdig: gassen mellom galaksene er ionisert, og har vært det siden. Derfor er skogen foran kvasarene bare et svart trau bortenfor z ≈ 6.",
              "Done: the gas between the galaxies is ionised, and has been ever since. That is why the forest in front of the quasars is just a black trough beyond z ≈ 6.",
            );
  const age =
    gyr < 0.01
      ? `${fmt.format(Math.round(gyr * 1e6) * 1000)} ${tr("år", "years")}`
      : gyr < 1
        ? `${fmt.format(gyr * 1000)} ${tr("millioner år", "million years")}`
        : `${fmt1.format(gyr)} ${tr("milliarder år", "billion years")}`;
  return `<table class="travel">
      <tr><td>${tr("Etter Big Bang", "After the Big Bang")}</td><td><b>${age}</b></td></tr>
      <tr><td>${tr("Rødforskyvning", "Redshift")}</td><td><b>z = ${(z < 100 ? fmt1 : fmt).format(z)}</b></td></tr>
      <tr><td>${tr("Bakgrunnsstrålingen", "The background radiation")}</td><td><b>${fmt.format(CMB_NOW * (1 + z))} K</b></td></tr>
      <tr><td>${tr("Ionisert", "Ionised")}</td><td><b>${x < 0.001 ? tr("nesten ingenting", "almost nothing") : `${fmt.format(x * 100)} %`}</b></td></tr>
      <tr><td>${tr("21 cm-lyset kommer hit som", "The 21 cm light arrives as")}</td><td><b>${fmt.format(mhz)} MHz</b>, ${fmt1.format(0.21106 * (1 + z))} m</td></tr>
    </table>
    <p class="muted">${era}</p>`;
}

const PRESETS: readonly (readonly [number, string])[] = [
  [3.8e-4, tr("Bakgrunnsstrålingen", "The background radiation")],
  [0.05, tr("Mørkt", "Dark")],
  [0.18, tr("De første stjernene", "The first stars")],
  [0.29, "JADES-GS-z14-0"],
  [0.66, tr("Halvveis", "Halfway")],
  [1.1, tr("Ferdig", "Done")],
];

/** The box in the overview. */
export function darkAgesHtml(gyr: number): string {
  return `<div class="kicker spaced">${tr("Den mørke tidsalderen og de første stjernene", "The dark ages and the first stars")}</div>
    <p class="muted">${tr(
      "Da bakgrunnsstrålingen var sendt ut, ble universet mørkt: nøytral gass, og ingenting som lyste. Så tentes de første stjernene, og lyset fra de første galaksene ioniserte gassen i bobler som vokste til de fylte alt. Spol fram.",
      "Once the background radiation was sent out, the universe went dark: neutral gas, and nothing shining. Then the first stars lit up, and the light of the first galaxies ionised the gas in bubbles that grew until they filled everything. Wind forward.",
    )}</p>
    <canvas id="dark-ages" class="olbers" width="280" height="120" aria-label="${tr("Gassen mellom galaksene, nøytral og ionisert", "The gas between the galaxies, neutral and ionised")}"></canvas>
    <label class="roche-slider">${tr("Tid etter Big Bang", "Time after the Big Bang")}
      <input type="range" data-dark-ages min="0" max="1000" value="${sliderOfDarkAge(gyr)}"/></label>
    <div class="row life-presets">${PRESETS.map(([t, name]) => `<button type="button" class="btn ghost" data-act="dark-ages" data-t="${t}">${name}</button>`).join("")}</div>
    <div data-dark-ages-out>${darkAgesOut(gyr)}</div>
    <p class="note">${tr(
      "Hvor mye som er ionisert, følger modellen Planck bruker, halvveis ved z = 7,7 (Planck 2018). Boblene står tilfeldig og er en illustrasjon. EDGES meldte i 2018 om et søkk i 21 cm-signalet ved 78 MHz, dobbelt så dypt som ventet, men SARAS 3 fant det ikke i 2022. Nye radioteleskoper som SKA skal lete videre.",
      "How much is ionised follows the model Planck uses, halfway at z = 7.7 (Planck 2018). The bubbles are placed at random and are an illustration. EDGES reported a dip in the 21 cm signal at 78 MHz in 2018, twice as deep as expected, but SARAS 3 did not find it in 2022. New radio telescopes such as SKA will keep looking.",
    )}</p>`;
}
