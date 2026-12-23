/* ORBIT, black holes: «Lag din egen kollisjon». Two sliders for the masses, and what comes of
   them: the chirp (physics.ts), the new black hole and how fast it spins, how much mass became
   waves, and whether LIGO can hear it. The remnant of two black holes without spin comes from
   fits to simulations of merging black holes: the energy radiated (Barausse and others 2012) and
   the final spin (Rezzolla and others 2008). Below three solar masses each is taken to be a
   neutron star, torn apart before the merger. */

import { LOCALE, tr } from "../shared/language.ts";
import { chirpMass, fIsco, ringdown, tauOf } from "./physics.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const LOW = 1;
const HIGH = 10000;
/** Heavier than this, it is a black hole. */
export const NEUTRON_MAX = 3;
/** Where LIGO starts to hear, Hz. */
const LIGO_FROM = 20;

/** The new black hole: its mass, its spin (0 to 1), and the mass that went into waves. */
export function remnant(m1: number, m2: number): { mf: number; chi: number; dm: number } {
  const m = m1 + m2;
  const eta = (m1 * m2) / m ** 2;
  const e = 0.0559745 * eta + 0.580951 * eta ** 2 - 0.960673 * eta ** 3 + 3.35241 * eta ** 4;
  const chi = 2 * Math.sqrt(3) * eta - 3.871 * eta ** 2 + 4.028 * eta ** 3;
  return { mf: m * (1 - e), chi, dm: m * e };
}

export const ownMass = (s: number): number => LOW * (HIGH / LOW) ** (s / 1000);
export const ownSlider = (m: number): number =>
  Math.round((1000 * Math.log(m / LOW)) / Math.log(HIGH / LOW));

const PRESETS: readonly (readonly [string, number, number])[] = [
  [tr("To nøytronstjerner", "Two neutron stars"), 1.4, 1.4],
  ["GW150914", 36, 29],
  ["GW190521", 85, 66],
  [tr("Stor og liten", "Big and small"), 60, 4],
];

const what = (m: number) =>
  m < NEUTRON_MAX ? tr("nøytronstjerne", "neutron star") : tr("svart hull", "black hole");

/** What comes of it. */
export function ownOut(m1: number, m2: number): string {
  const both = m1 < NEUTRON_MAX && m2 < NEUTRON_MAX;
  const { mf, chi, dm } = remnant(m1, m2);
  const end = fIsco(m1 + m2);
  const ring = ringdown(mf, chi).f;
  const heard = tauOf(LIGO_FROM, chirpMass(m1, m2));
  const sunYears = (dm * 1.98847e30 * 299792458 ** 2) / (3.828e26 * 3.15576e7);
  const top = both ? end : ring;
  const verdict =
    top < LIGO_FROM
      ? tr(
          `For tung for LIGO: tonen er under ${LIGO_FROM} Hz, der jordskjelv og havbølger overdøver alt. Romteleskopet LISA (2035) skal høre slike.`,
          `Too heavy for LIGO: the tone is below ${LIGO_FROM} Hz, where earthquakes and ocean waves drown everything out. The LISA space observatory (2035) is to hear these.`,
        )
      : end < LIGO_FROM
        ? tr(
            "LIGO hører bare ringingen fra det nye hullet, et brøkdels sekund.",
            "LIGO hears only the ringing of the new hole, for a split second.",
          )
        : heard > 60
          ? tr(
              `LIGO hører den i ${fmt.format(heard / 60)} minutter før sammenstøtet, mens tonen stiger fra ${LIGO_FROM} Hz.`,
              `LIGO hears it for ${fmt.format(heard / 60)} minutes before the merger, as the tone rises from ${LIGO_FROM} Hz.`,
            )
          : tr(
              `LIGO hører den i ${fmt1.format(heard)} sekunder før sammenstøtet.`,
              `LIGO hears it for ${fmt1.format(heard)} seconds before the merger.`,
            );
  return `<table class="travel">
      <tr><td>${tr("To", "Two")}</td><td>${what(m1)} ${tr("og", "and")} ${what(m2)}</td></tr>
      ${
        both
          ? `<tr><td>${tr("Til slutt", "In the end")}</td><td>${tr("revet i stykker, med gull og platina i skyen", "torn apart, with gold and platinum in the cloud")}</td></tr>`
          : `<tr><td>${tr("Nytt svart hull", "New black hole")}</td><td><b>${fmt1.format(mf)}</b> ${tr("solmasser", "solar masses")}, ${tr("spinn", "spin")} ${fmt1.format(chi)}</td></tr>
      <tr><td>${tr("Ble til bølger", "Became waves")}</td><td>${fmt1.format(dm)} ${tr("solmasser", "solar masses")} (${fmt1.format((100 * dm) / (m1 + m2))} %)</td></tr>
      <tr><td>${tr("Som sola stråler på", "As the Sun shines in")}</td><td>${fmt.format(sunYears / 1e12)} ${tr("billioner år", "trillion years")}</td></tr>
      <tr><td>${tr("Ringer på", "Rings at")}</td><td>${fmt.format(ring)} Hz</td></tr>`
      }
      <tr><td>${tr("Tonen før sammenstøtet", "Tone before the merger")}</td><td>${fmt.format(end)} Hz</td></tr>
    </table>
    <p class="${top < LIGO_FROM ? "warn" : "muted"}">${verdict}</p>`;
}

/** The box in the panel of a merger. */
export function ownHtml(m1: number, m2: number): string {
  return `<div class="kicker spaced">${tr("Lag din egen kollisjon", "Make your own merger")}</div>
    <p class="muted">${tr(
      "Velg to masser og hør dem spiralere sammen. Jo tyngre, jo dypere tone og jo kortere kvitring. Under tre solmasser er det en nøytronstjerne.",
      "Choose two masses and hear them spiral together. The heavier, the deeper the tone and the shorter the chirp. Below three solar masses it is a neutron star.",
    )}</p>
    <label class="roche-slider">${tr("Den ene", "One")} <span data-own-m="1">${fmt1.format(m1)}</span>
      <input type="range" data-own="1" min="0" max="1000" value="${ownSlider(m1)}"/></label>
    <label class="roche-slider">${tr("Den andre", "The other")} <span data-own-m="2">${fmt1.format(m2)}</span>
      <input type="range" data-own="2" min="0" max="1000" value="${ownSlider(m2)}"/></label>
    <div class="row life-presets">${PRESETS.map(([name, a, b]) => `<button type="button" class="btn ghost" data-act="own" data-m1="${a}" data-m2="${b}">${name}</button>`).join("")}</div>
    <div class="row"><button type="button" class="btn primary" data-act="own-play" data-shift="1">${tr("▶ Ekte tone", "▶ Real pitch")}</button><button type="button" class="btn" data-act="own-play" data-shift="4">${tr("▶ To oktaver opp", "▶ Two octaves up")}</button></div>
    <canvas id="own-wave" class="own-wave" aria-label="${tr("Bølgeformen", "The waveform")}"></canvas>
    <div data-own-out>${ownOut(m1, m2)}</div>
    <p class="note">${tr(
      "Massene i solmasser, uten spinn og sett på nært hold. Det nye hullet og energien er fra tilpasninger til simuleringer av sammenstøt (Barausse mfl. 2012, Rezzolla mfl. 2008).",
      "Masses in solar masses, without spin and seen up close. The new hole and the energy come from fits to simulations of mergers (Barausse et al. 2012, Rezzolla et al. 2008).",
    )}</p>`;
}
