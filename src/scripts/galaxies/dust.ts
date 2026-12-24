/* ORBIT level 4: «Støvet som skjuler sentrum». Between us and the centre of the Milky Way lie
   26,000 light-years of dusty disc, which dims visible light by about 30 magnitudes: one photon in
   10^12 gets through. Dust grains are about as big as the waves of visible light, so longer waves
   slip past. The model joins three pieces: a power law through the optical, A = 30·(λ/0.55 µm)^-1.5;
   the near-infrared law for the centre, A = 2.42·(λ/2.2 µm)^-2.1 (Nogueras-Lara et al. 2018 give
   A_J 7.4, A_H 4.2, A_Ks 2.42); and a slow fall beyond 3.8 µm, smoothed over the silicate bump at
   10 µm. Radio passes almost untouched. What gets through is 10^(-0.4·A). */

import { LOCALE, tr } from "../shared/language.ts";

const MIN_UM = 0.4;
const MAX_UM = 210_000; // 21 cm

/** Wavelength from the slider (0–100), µm, on a log scale from violet to 21 cm. */
export const waveOf = (v: number): number => MIN_UM * (MAX_UM / MIN_UM) ** (v / 100);

/** Slider value for a wavelength in µm. */
export const sliderOf = (um: number): number =>
  Math.round((Math.log(um / MIN_UM) / Math.log(MAX_UM / MIN_UM)) * 100);

/** How many magnitudes the dust takes off towards the centre at this wavelength, µm. */
export function dustMag(um: number): number {
  if (um < 1) return 30 * (um / 0.55) ** -1.5;
  if (um < 3.8) return 2.42 * (um / 2.2) ** -2.1;
  return 2.42 * (3.8 / 2.2) ** -2.1 * (um / 3.8) ** -1;
}

/** Share of the light that gets through. */
export const getsThrough = (um: number): number => 10 ** (-0.4 * dustMag(um));

const PRESETS: { no: string; en: string; um: number }[] = [
  { no: "Øyet", en: "The eye", um: 0.55 },
  { no: "Nær-infrarødt", en: "Near infrared", um: 2.2 },
  { no: "Midt-infrarødt", en: "Mid infrared", um: 20 },
  { no: "Radio", en: "Radio", um: 210_000 },
];

function waveText(um: number): string {
  const f = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
  if (um < 1000) return `${f.format(um)} µm`;
  if (um < 10_000) return `${f.format(um / 1000)} mm`;
  return `${f.format(um / 10_000)} cm`;
}

function bandOf(um: number): string {
  if (um < 0.45) return tr("fiolett lys", "violet light");
  if (um < 0.5) return tr("blått lys", "blue light");
  if (um < 0.58) return tr("grønt lys", "green light");
  if (um < 0.62) return tr("gult lys", "yellow light");
  if (um < 0.75) return tr("rødt lys", "red light");
  if (um < 5) return tr("nær-infrarødt", "near infrared");
  if (um < 300) return tr("midt- og fjern-infrarødt", "mid and far infrared");
  if (um < 10_000) return tr("mikrobølger", "microwaves");
  return tr("radio", "radio");
}

/** One in how many photons gets through, in words. */
export function oneIn(um: number): string {
  const t = getsThrough(um);
  if (t > 0.5) return tr(`${Math.round(t * 100)} av 100`, `${Math.round(t * 100)} in 100`);
  const n = 1 / t;
  const f = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
  if (n < 1e6) return tr(`1 av ${f.format(n)}`, `1 in ${f.format(n)}`);
  const powers: [number, string, string, string][] = [
    [1e12, "billion", "billioner", "trillion"],
    [1e9, "milliard", "milliarder", "billion"],
    [1e6, "million", "millioner", "million"],
  ];
  const [p, one, many, en] = powers.find(([q]) => n >= q) ?? powers[2];
  const count = f.format(n / p);
  return tr(`1 av ${count} ${count === "1" ? one : many}`, `1 in ${count} ${en}`);
}

function beamSvg(um: number): string {
  const t = getsThrough(um);
  const seen = Math.max(0, 1 + Math.log10(t) / 12);
  const colour =
    um < 0.45
      ? "#a78bfa"
      : um < 0.5
        ? "#60a5fa"
        : um < 0.58
          ? "#4ade80"
          : um < 0.62
            ? "#facc15"
            : um < 0.75
              ? "#f87171"
              : "#f9a8d4";
  const clouds = [60, 95, 130, 160, 190, 225]
    .map(
      (x, i) =>
        `<ellipse cx="${x}" cy="${40 + (i % 2) * 10}" rx="22" ry="${14 + (i % 3) * 3}" class="dust-cloud"/>`,
    )
    .join("");
  return `<svg class="dust-view" viewBox="0 0 300 90" role="img" aria-label="${tr("Lyset fra sentrum gjennom støvet", "Light from the centre through the dust")}">
    <defs><linearGradient id="dust-beam" x1="1" x2="0"><stop offset="0" stop-color="${colour}" stop-opacity="1"/><stop offset="1" stop-color="${colour}" stop-opacity="${seen.toFixed(3)}"/></linearGradient></defs>
    <rect x="22" y="42" width="254" height="6" fill="url(#dust-beam)"/>
    ${clouds}
    <circle cx="280" cy="45" r="7" class="dust-centre"/><text x="280" y="72" text-anchor="middle" class="rc-tick">Sgr A*</text>
    <circle cx="16" cy="45" r="5" class="pp-sun"/><text x="16" y="72" text-anchor="middle" class="rc-tick">${tr("oss", "us")}</text>
    <text x="150" y="86" text-anchor="middle" class="rc-tick">${tr("26 000 lysår med støvete skive", "26,000 light-years of dusty disc")}</text></svg>`;
}

/** The part that changes with the slider. */
export function dustOut(um: number): string {
  const f = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
  return `${beamSvg(um)}<table class="travel">
    <tr><td>${tr("Bølgelengde", "Wavelength")}</td><td>${waveText(um)}, ${bandOf(um)}</td></tr>
    <tr><td>${tr("Støvet tar", "The dust takes")}</td><td>${f.format(dustMag(um))} ${tr("størrelsesklasser", "magnitudes")}</td></tr>
    <tr><td>${tr("Fotoner som kommer fram", "Photons that get through")}</td><td>${oneIn(um)}</td></tr></table>`;
}

/** The box. */
export function dustHtml(v: number): string {
  const um = waveOf(v);
  const buttons = PRESETS.map(
    (p) =>
      `<button type="button" class="btn" data-act="dust-wave" data-v="${sliderOf(p.um)}" aria-pressed="${sliderOf(p.um) === v}">${tr(p.no, p.en)}</button>`,
  ).join("");
  return `<div class="kicker spaced">${tr("Støvet som skjuler sentrum", "The dust that hides the centre")}</div>
    <p class="muted">${tr(
      "Sentrum av Melkeveien ligger i Skytten, men i vanlig lys ser du bare mørke skyer der. Velg bølgelengde og se hvor mye av lyset som kommer gjennom støvet.",
      "The centre of the Milky Way lies in Sagittarius, but in ordinary light you only see dark clouds there. Pick a wavelength and see how much of the light gets through the dust.",
    )}</p>
    <div class="row life-presets">${buttons}</div>
    <label class="roche-slider"><span>${tr("Bølgelengde", "Wavelength")}</span><input type="range" min="0" max="100" step="1" value="${v}" data-dust/></label>
    <div data-dust-out>${dustOut(um)}</div>
    <p class="note">${tr(
      "Støvkornene er omtrent like store som bølgene i synlig lys, så de stopper det. Lengre bølger smyger seg forbi. Derfor ble stjernene som går rundt det svarte hullet, målt i nær-infrarødt, og derfor ble bildet av Sgr A* tatt med radioteleskoper (Event Horizon Telescope, 2022).",
      "The dust grains are about as big as the waves of visible light, so they stop it. Longer waves slip past. That is why the stars orbiting the black hole were measured in the near infrared, and why the picture of Sgr A* was taken with radio telescopes (the Event Horizon Telescope, 2022).",
    )}</p>`;
}
