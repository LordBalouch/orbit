/* ORBIT level 6: «Hvor mye vokser rommet hos deg?». The Hubble constant, 67.66 km/s per
   megaparsec, is also 0.007 % per million years, or about one part in 14 billion a year. If that
   stretched everything, you would grow by an atom's width a year and the Moon would drift 2.7 cm
   further off. But it does not: whatever is held together, by electric forces in you and by
   gravity in the solar system, the Milky Way and the Local Group, stays the same size. Only
   between groups of galaxies does space win. */

import { LOCALE, tr } from "../shared/language.ts";
import { HUBBLE, MPC_METRES } from "./cosmology.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt3s = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });
const fmt2s = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });

const YEAR = 365.25 * 86400;
/** How much a length grows in a year, as a share, if space stretched it freely. */
export const PER_YEAR = ((HUBBLE * 1000) / MPC_METRES) * YEAR;

interface Thing {
  name: string;
  metres: number;
  held: string;
}

const LY = 9.4607e15;
const THINGS: readonly Thing[] = [
  {
    name: tr("Deg, 1,75 m", "You, 1.75 m"),
    metres: 1.75,
    held: tr(
      "Holdes sammen av de elektriske kreftene mellom atomene. Du vokser ikke.",
      "Held together by the electric forces between the atoms. You do not grow.",
    ),
  },
  {
    name: tr("Oslo–Bergen", "Oslo–Bergen"),
    metres: 305e3,
    held: tr(
      "Jorda holdes sammen av tyngdekraften og fjellet. Ingen ting skjer.",
      "The Earth is held together by gravity and rock. Nothing happens.",
    ),
  },
  {
    name: tr("Jorda–Månen", "Earth–Moon"),
    metres: 384400e3,
    held: tr(
      "Tyngdekraften holder Månen i bane. Den fjerner seg likevel 3,8 cm i året, men det er tidevannet som skyver den, ikke rommet.",
      "Gravity holds the Moon in orbit. It does drift away 3.8 cm a year, but it is the tides pushing it, not space.",
    ),
  },
  {
    name: tr("Jorda–sola", "Earth–Sun"),
    metres: 1.496e11,
    held: tr("Banen er like stor som før.", "The orbit is as big as before."),
  },
  {
    name: tr("Melkeveien på tvers", "Across the Milky Way"),
    metres: 1e5 * LY,
    held: tr(
      "Tyngden av stjernene, gassen og den mørke materien holder galaksen samlet.",
      "The gravity of the stars, gas and dark matter holds the galaxy together.",
    ),
  },
  {
    name: tr("Til Andromeda", "To Andromeda"),
    metres: 2.5e6 * LY,
    held: tr(
      "Andromeda kommer mot oss med 110 km/s. Den lokale gruppen holdes sammen, og om 4–5 milliarder år kolliderer de.",
      "Andromeda is coming towards us at 110 km/s. The Local Group holds together, and in 4–5 billion years they collide.",
    ),
  },
  {
    name: tr("Til Virgohopen", "To the Virgo Cluster"),
    metres: 16.5 * MPC_METRES,
    held: tr(
      "Her vinner rommet: Virgohopen fjerner seg med rundt 1 100 km/s, selv om tyngden fra den bremser oss litt.",
      "Here space wins: the Virgo Cluster moves away at about 1,100 km/s, though its gravity brakes us a little.",
    ),
  },
];

/** A length in words. */
function lengthText(m: number): string {
  if (m < 1e-6) return `${fmt2s.format(m * 1e9)} ${tr("nanometer", "nanometres")}`;
  if (m < 1e-2) return `${fmt2s.format(m * 1e3)} mm`;
  if (m < 1) return `${fmt2s.format(m * 100)} cm`;
  if (m < 1e4) return `${fmt3s.format(m)} m`;
  if (m < 1e13) return `${fmt.format(m / 1000)} km`;
  const ly = m / LY;
  if (ly >= 1e6) return `${fmt2s.format(ly / 1e6)} ${tr("millioner lysår", "million light years")}`;
  return `${fmt2s.format(ly)} ${tr("lysår", "light years")}`;
}

/** The numbers for one thing. */
export function expandOut(k: number): string {
  const t = THINGS[k];
  const grow = t.metres * PER_YEAR;
  const buttons = THINGS.map(
    (x, i) =>
      `<button type="button" class="btn ${i === k ? "" : "ghost"}" data-act="expand" data-k="${i}">${x.name}</button>`,
  ).join("");
  return `<div class="row life-presets">${buttons}</div>
    <table class="travel">
      <tr><td>${tr("Avstand", "Distance")}</td><td><b>${lengthText(t.metres)}</b></td></tr>
      <tr><td>${tr("Hvis rommet fikk dra", "If space could stretch it")}</td><td><b>+${lengthText(grow)}</b> ${tr("i året", "a year")}</td></tr>
    </table>
    <p class="muted">${t.held}</p>`;
}

/** The box in the overview. */
export function expandHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Hvor mye vokser rommet hos deg?", "How much does space grow where you are?")}</div>
    <p class="muted">${tr(
      `Rommet vokser med 1 del av ${fmt1.format(Math.round(1 / PER_YEAR / 1e8) / 10)} milliarder i året. Hvis det fikk dra i alt, ville du blitt et atom bredere hvert år. Men alt som holdes sammen, holder seg like stort. Velg noe og se.`,
      `Space grows by 1 part in ${fmt1.format(Math.round(1 / PER_YEAR / 1e8) / 10)} billion a year. If it could stretch everything, you would grow by an atom's width every year. But whatever holds together stays the same size. Pick something and see.`,
    )}</p>
    <div data-expand-out>${expandOut(k)}</div>
    <p class="note">${tr(
      "Utvidelsen er ikke en kraft som drar i ting. Den er at galaksegrupper som ikke holdes sammen, fortsetter å fjerne seg fra hverandre, slik de har gjort siden Big Bang. Hubble-konstanten fra Planck 2018.",
      "The expansion is not a force that pulls on things. It is that groups of galaxies not held together keep moving apart, as they have since the Big Bang. The Hubble constant from Planck 2018.",
    )}</p>`;
}
