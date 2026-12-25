/* ORBIT level 6: «Supernovaene som avslørte akselerasjonen». The Hubble diagram of the 1 466
   type Ia supernovae in Pantheon+, drawn as the difference from an empty universe that neither
   brakes nor speeds up. Far supernovae are fainter than they would be if the expansion were
   braking: they are further away, so the expansion has sped up. A slider sets the share of dark
   energy in a flat universe, and the curve is fitted to the supernovae with a free zero point
   (which is the same as a free Hubble constant): only the shape decides. The fit uses each
   supernova's own error, not the shared systematics, so it is sharper than the real one. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

/** The supernovae, as public/data/cosmos/supernovae.json has them. */
export interface SupernovaFile {
  z: number[];
  mu: number[];
  err: number[];
}

const Z_MAX = 2.5;
const GRID = 2000;

/** c/H0 times ∫dz/E from 0 to z on a grid, for a flat universe with this much dark energy,
    in units of c/H0. */
function distanceGrid(darkEnergy: number): Float64Array {
  const matter = 1 - darkEnergy;
  const e = (z: number) => 1 / Math.sqrt(matter * (1 + z) ** 3 + darkEnergy);
  const out = new Float64Array(GRID + 1);
  const h = Z_MAX / GRID;
  for (let k = 1; k <= GRID; k++) out[k] = out[k - 1] + 0.5 * h * (e((k - 1) * h) + e(k * h));
  return out;
}

/** The distance modulus without its zero point: 5 log10 of the luminosity distance in c/H0. */
function modulusOf(grid: Float64Array, z: number): number {
  const x = (z / Z_MAX) * GRID;
  const k = Math.min(GRID - 1, Math.floor(x));
  const d = grid[k] + (grid[k + 1] - grid[k]) * (x - k);
  return 5 * Math.log10((1 + z) * d);
}

/** The empty universe (no matter, no dark energy): it coasts, d_L = z (1 + z/2) in c/H0. */
const emptyModulus = (z: number): number => 5 * Math.log10(z * (1 + z / 2));

/** The fit of a flat universe with this share of dark energy: its zero point, and χ². */
export function fitOf(sn: SupernovaFile, darkEnergy: number): { zero: number; chi2: number } {
  const grid = distanceGrid(darkEnergy);
  let sw = 0;
  let swd = 0;
  const diff = sn.z.map((z, i) => sn.mu[i] - modulusOf(grid, z));
  diff.forEach((d, i) => {
    const w = 1 / sn.err[i] ** 2;
    sw += w;
    swd += w * d;
  });
  const zero = swd / sw;
  const chi2 = diff.reduce((s, d, i) => s + ((d - zero) / sn.err[i]) ** 2, 0);
  return { zero, chi2 };
}

/** The share of dark energy that fits best, to the nearest half per cent. */
export function bestOf(sn: SupernovaFile): { darkEnergy: number; chi2: number } {
  let best = { darkEnergy: 0, chi2: Infinity };
  for (let k = 0; k <= 200; k++) {
    const f = fitOf(sn, k / 200);
    if (f.chi2 < best.chi2) best = { darkEnergy: k / 200, chi2: f.chi2 };
  }
  return best;
}

/** How much fainter a supernova at z is than with no dark energy, as a share of its light. */
export function fainterThan(darkEnergy: number, z: number): number {
  const extra = modulusOf(distanceGrid(darkEnergy), z) - modulusOf(distanceGrid(0), z);
  return 1 - 10 ** (-0.4 * extra);
}

// The drawing: Δμ against log z.
const W = 300;
const H = 170;
const LEFT = 30;
const RIGHT = 8;
const TOP = 10;
const BOTTOM = 26;
const Z_LOW = 0.01;
const D_LOW = -0.8;
const D_HIGH = 0.5;
const xOf = (z: number) =>
  LEFT + ((W - LEFT - RIGHT) * Math.log10(z / Z_LOW)) / Math.log10(Z_MAX / Z_LOW);
const yOf = (d: number) =>
  TOP + ((H - TOP - BOTTOM) * (D_HIGH - Math.min(D_HIGH, Math.max(D_LOW, d)))) / (D_HIGH - D_LOW);

/** Means in bins of log z, with the error of the mean. */
function binsOf(sn: SupernovaFile, zero: number): { z: number; d: number; e: number }[] {
  const n = 14;
  const out: { z: number; d: number; e: number }[] = [];
  for (let b = 0; b < n; b++) {
    const lo = Z_LOW * (Z_MAX / Z_LOW) ** (b / n);
    const hi = Z_LOW * (Z_MAX / Z_LOW) ** ((b + 1) / n);
    let sw = 0;
    let swd = 0;
    let swz = 0;
    sn.z.forEach((z, i) => {
      if (z < lo || z >= hi) return;
      const w = 1 / sn.err[i] ** 2;
      sw += w;
      swd += w * (sn.mu[i] - zero - emptyModulus(z));
      swz += w * z;
    });
    if (sw > 0) out.push({ z: swz / sw, d: swd / sw, e: 1 / Math.sqrt(sw) });
  }
  return out;
}

/** The zero point from the near supernovae (z < 0.1), where every universe looks the same. */
function nearZero(sn: SupernovaFile): number {
  let sw = 0;
  let swd = 0;
  sn.z.forEach((z, i) => {
    if (z >= 0.1) return;
    const w = 1 / sn.err[i] ** 2;
    sw += w;
    swd += w * (sn.mu[i] - emptyModulus(z));
  });
  return swd / sw;
}

/** A model as a line in the drawing, lifted by how its own fitted zero point differs. */
function curveOf(sn: SupernovaFile, darkEnergy: number, near: number, cls: string): string {
  const shift = fitOf(sn, darkEnergy).zero - near;
  const grid = distanceGrid(darkEnergy);
  const points: string[] = [];
  for (let k = 0; k <= 100; k++) {
    const z = Z_LOW * (Z_MAX / Z_LOW) ** (k / 100);
    points.push(
      `${xOf(z).toFixed(1)},${yOf(modulusOf(grid, z) + shift - emptyModulus(z)).toFixed(1)}`,
    );
  }
  return `<polyline class="${cls}" points="${points.join(" ")}"/>`;
}

/** The drawing, with the zero point from the near supernovae. */
function supernovaSvg(sn: SupernovaFile, darkEnergy: number): string {
  const near = nearZero(sn);
  const dots = sn.z
    .map(
      (z, i) =>
        `<circle class="sn-dot" cx="${xOf(z).toFixed(1)}" cy="${yOf(sn.mu[i] - near - emptyModulus(z)).toFixed(1)}" r="1.1"/>`,
    )
    .join("");
  const bins = binsOf(sn, near)
    .map(
      (b) =>
        `<line class="sn-bar" x1="${xOf(b.z).toFixed(1)}" x2="${xOf(b.z).toFixed(1)}" y1="${yOf(b.d - b.e).toFixed(1)}" y2="${yOf(b.d + b.e).toFixed(1)}"/><circle class="sn-bin" cx="${xOf(b.z).toFixed(1)}" cy="${yOf(b.d).toFixed(1)}" r="2.6"/>`,
    )
    .join("");
  const ticksZ = [0.01, 0.1, 1]
    .map(
      (t) =>
        `<text class="sn-tick" x="${xOf(t).toFixed(1)}" y="${H - BOTTOM + 12}">${fmt2.format(t)}</text>`,
    )
    .join("");
  const ticksD = [-0.5, 0, 0.5]
    .map(
      (t) =>
        `<text class="sn-tick end" x="${LEFT - 4}" y="${(yOf(t) + 3).toFixed(1)}">${t > 0 ? "+" : ""}${fmt1.format(t)}</text>`,
    )
    .join("");
  return `<svg class="bh-supernovae" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Supernovaene mot et tomt univers", "The supernovae against an empty universe")}">
    <line class="sn-axis" x1="${LEFT}" y1="${H - BOTTOM}" x2="${W - RIGHT}" y2="${H - BOTTOM}"/>
    <line class="sn-zero" x1="${LEFT}" y1="${yOf(0).toFixed(1)}" x2="${W - RIGHT}" y2="${yOf(0).toFixed(1)}"/>
    ${ticksZ}${ticksD}${dots}
    ${curveOf(sn, 0, near, "sn-braking")}
    ${curveOf(sn, darkEnergy, near, "sn-model")}
    ${bins}
    <text class="sn-tick start" x="${LEFT + 4}" y="${TOP + 8}">${tr("svakere, lenger unna", "fainter, further away")}</text>
    <text class="sn-tick start" x="${LEFT + 4}" y="${H - BOTTOM - 5}">${tr("sterkere, nærmere", "brighter, closer")}</text>
    <text class="sn-tick" x="${((LEFT + W - RIGHT) / 2).toFixed(1)}" y="${H - 2}">${tr("rødforskyvning z", "redshift z")}</text>
  </svg>`;
}

/** The share of dark energy as text. */
const shareText = (x: number) => `${fmt1.format(x * 100)} %`;

/** The drawing and the numbers. */
export function supernovaOut(
  sn: SupernovaFile,
  best: { darkEnergy: number; chi2: number },
  darkEnergy: number,
): string {
  const fit = fitOf(sn, darkEnergy);
  // How many standard deviations worse than the best fit, from the difference in χ².
  const sigma = Math.sqrt(Math.max(0, fit.chi2 - best.chi2));
  const verdict =
    sigma < 3
      ? tr("Passer godt.", "Fits well.")
      : sigma < 6
        ? tr("Passer nesten.", "Nearly fits.")
        : tr(
            `Passer dårlig: ${fmt.format(sigma)} standardavvik fra det beste, regnet uten de felles feilene.`,
            `Fits badly: ${fmt.format(sigma)} standard deviations from the best, worked out without the shared errors.`,
          );
  const dimmer = fainterThan(best.darkEnergy, 0.5);
  return `${supernovaSvg(sn, darkEnergy)}
    <div class="sn-legend"><span><span class="sn-key"></span>${tr("med", "with")} ${shareText(darkEnergy)} ${tr("mørk energi", "dark energy")}</span><span><span class="sn-key braking"></span>${tr("uten, utvidelsen bremser", "without, the expansion brakes")}</span></div>
    <table class="travel">
      <tr><td>${tr("Mørk energi", "Dark energy")}</td><td><b>${shareText(darkEnergy)}</b>, ${tr("stoff", "matter")} ${shareText(1 - darkEnergy)}</td></tr>
      <tr><td>${tr("Beste for supernovaene", "Best for the supernovae")}</td><td><b>${shareText(best.darkEnergy)}</b></td></tr>
    </table>
    <p class="${sigma < 6 ? "muted" : "warn"}">${verdict}</p>
    <p class="muted">${tr(
      `En supernova ved z = 0,5 lyser ${fmt.format(dimmer * 100)} % svakere enn den ville gjort hvis utvidelsen bremset. Den er lenger unna, fordi utvidelsen har gått fortere.`,
      `A supernova at z = 0.5 shines ${fmt.format(dimmer * 100)} % fainter than it would if the expansion were braking. It is further away, because the expansion has sped up.`,
    )}</p>`;
}

/** The box in the overview, filled in when the supernovae have loaded. */
export function supernovaHtml(darkEnergy: number): string {
  return `<div class="kicker spaced">${tr("Supernovaene som avslørte akselerasjonen", "The supernovae that revealed the acceleration")}</div>
    <p class="muted">${tr(
      "En type Ia-supernova lyser omtrent like sterkt hver gang, så hvor svak den ser ut, sier hvor langt unna den er. I 1998 fant to lag at de fjerne var svakere enn ventet: utvidelsen går fortere, ikke saktere. Her er 1 466 supernovaer fra Pantheon+, tegnet mot et tomt univers som verken bremser eller går fortere (den stiplede linja). Over linja er de svakere og lenger unna. Dra og se hvor mye mørk energi som trengs.",
      "A type Ia supernova shines about as bright every time, so how faint it looks tells how far away it is. In 1998 two teams found that the far ones were fainter than expected: the expansion is speeding up, not slowing down. Here are 1,466 supernovae from Pantheon+, drawn against an empty universe that neither brakes nor speeds up (the dashed line). Above the line they are fainter and further away. Drag and see how much dark energy it takes.",
    )}</p>
    <label class="roche-slider">${tr("Mørk energi", "Dark energy")}
      <input type="range" data-supernovae min="0" max="100" value="${Math.round(darkEnergy * 100)}"/></label>
    <div class="row life-presets"><button type="button" class="btn ghost" data-act="supernovae" data-de="0">${tr("Uten mørk energi", "No dark energy")}</button><button type="button" class="btn ghost" data-act="supernovae" data-de="0.69">${tr("Planck", "Planck")}</button><button type="button" class="btn ghost" data-act="supernovae" data-de="best">${tr("Beste for supernovaene", "Best for the supernovae")}</button></div>
    <div data-supernovae-out><p class="muted">${tr("Laster …", "Loading …")}</p></div>
    <p class="note">${tr(
      "Hvert punkt er én supernova, de gule er snitt med feilstolpe. Kurvene er flate univers, flyttet opp og ned til de passer best, så det er formen som avgjør. Avstanden regnes bare med feilen til hver supernova, ikke de felles systematiske, så den virkelige sikkerheten er lavere. Data: Pantheon+ (Scolnic mfl. 2022, Brout mfl. 2022). Perlmutter, Schmidt og Riess fikk Nobelprisen i 2011.",
      "Each dot is one supernova, the yellow ones are averages with error bars. The curves are flat universes, moved up and down until they fit best, so the shape decides. The distance is worked out with each supernova's own error only, not the shared systematics, so the real certainty is lower. Data: Pantheon+ (Scolnic et al. 2022, Brout et al. 2022). Perlmutter, Schmidt and Riess won the Nobel Prize in 2011.",
    )}</p>`;
}
