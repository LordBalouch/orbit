/* ORBIT level 4: «For store for tidlig». Before the James Webb telescope, models said the first
   galaxies would be few, small and faint. JWST found more bright ones than expected, a few
   hundred million years after the Big Bang. Some early «universe breakers» shrank when looked at
   again, but there are still more bright galaxies than the models gave. Maybe stars formed more
   efficiently, in bursts, or with less dust then. The slider sets the redshift z; the age of the
   universe follows for a flat universe with H₀ = 70 and 30 % matter,
   t(z) = 2/(3H₀√Ω_Λ) · asinh(√(Ω_Λ/Ω_m) · (1+z)^−1.5), and ultraviolet light from the galaxy
   (0.12 µm) arrives stretched by 1 + z, deep in the infrared. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const HUBBLE_GYR = 977.79 / 70;
const LAMBDA = 0.7;
const MATTER = 0.3;
const UV = 0.12; // microns
export const EYE_LIMIT = 0.75; // microns, the reddest light the eye sees
type Two = [string, string];

/** Age of the universe at redshift z, million years. */
export const ageAt = (z: number): number =>
  ((2 * HUBBLE_GYR) / (3 * Math.sqrt(LAMBDA))) *
  Math.asinh(Math.sqrt(LAMBDA / MATTER) * (1 + z) ** -1.5) *
  1000;

/** Where ultraviolet light from a galaxy at redshift z arrives, microns. */
export const uvArrives = (z: number): number => UV * (1 + z);

const FAR: [z: number, name: string, about: Two][] = [
  [
    10.6,
    "GN-z11",
    [
      "Funnet med Hubble i 2016. JWST så i 2023 et svart hull som vokser i midten. Rundt en milliard soler i stjerner.",
      "Found with Hubble in 2016. In 2023 JWST saw a black hole growing in the middle. About a billion suns in stars.",
    ],
  ],
  [
    13.2,
    "JADES-GS-z13-0",
    [
      "En av de første fra JWST, bekreftet i 2022.",
      "One of the first from JWST, confirmed in 2022.",
    ],
  ],
  [
    14.32,
    "JADES-GS-z14-0",
    [
      "Funnet i 2024, rundt 1600 lysår bred og overraskende lyssterk. ALMA fant oksygen i den, så stjerner hadde allerede rukket å leve og dø.",
      "Found in 2024, about 1,600 light-years across and surprisingly bright. ALMA found oxygen in it, so stars had already had time to live and die.",
    ],
  ],
  [
    14.44,
    "MoM-z14",
    [
      "Rekorden fra 2025: liten og tett, men lys.",
      "The record from 2025: small and compact, but bright.",
    ],
  ],
];

/** The part that changes with the slider. */
export function earlyOut(z: number): string {
  const list = FAR.map(
    ([zg, name, about]) =>
      `<li class="${zg >= z ? "early-on" : "early-off"}"><strong>${name}</strong> · z = ${fmt1.format(zg)} · ${fmt.format(ageAt(zg))} ${tr("millioner år", "million years")}<br><span class="muted">${tr(about[0], about[1])}</span></li>`,
  ).join("");
  return `<table class="travel">
    <tr><td>${tr("Universets alder da", "Age of the universe then")}</td><td>${fmt.format(ageAt(z))} ${tr("millioner år", "million years")}</td></tr>
    <tr><td>${tr("Ultrafiolett lys kommer fram som", "Ultraviolet light arrives as")}</td><td>${fmt1.format(uvArrives(z))} µm${uvArrives(z) > EYE_LIMIT ? tr(", infrarødt", ", infrared") : ""}</td></tr></table>
    <ul class="early-list">${list}</ul>`;
}

/** The box. */
export function earlyHtml(z: number): string {
  return `<div class="kicker spaced">${tr("For store for tidlig", "Too big too early")}</div>
    <p class="muted">${tr(
      "Før James Webb-teleskopet trodde mange at de første galaksene var få, små og svake. JWST fant flere lyssterke galakser enn ventet, bare noen hundre millioner år etter Big Bang. Dra lenger tilbake og se hvilke galakser vi har sett så langt unna.",
      "Before the James Webb telescope, many thought the first galaxies were few, small and faint. JWST found more bright galaxies than expected, only a few hundred million years after the Big Bang. Drag further back and see which galaxies we have seen that far away.",
    )}</p>
    <label class="roche-slider"><span>${tr("Rødforskyvning z", "Redshift z")}</span><input type="range" min="6" max="15" step="0.1" value="${z}" data-early/></label>
    <div data-early-out>${earlyOut(z)}</div>
    <p class="note">${tr(
      "Noen av de første «universknuserne» ble mindre da de ble målt på nytt: lys fra svarte hull og støv hadde lurt. Men det er fortsatt flere lyse galakser enn modellene ga. Kanskje dannet stjernene seg raskere, i støt, eller med mindre støv den gangen.",
      "Some of the first «universe breakers» shrank when measured again: light from black holes and dust had fooled us. But there are still more bright galaxies than the models gave. Perhaps stars formed faster, in bursts, or with less dust back then.",
    )}</p>`;
}
