/* ORBIT levels 5 and 6: times and distances in words, in the visitor's language, and what was
   happening in the universe and on the Earth when the light left. */

import { EN, LOCALE, tr } from "../shared/language.ts";
import { AGE, MLY_PER_MPC } from "./cosmology.ts";

const fmt = new Intl.NumberFormat(LOCALE);
const fmt1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** A time in Gyr. */
export function gyrText(gyr: number): string {
  if (gyr >= 1)
    return `${(gyr >= 10 ? fmt1 : fmt2).format(gyr)} ${tr("milliarder år", "billion years")}`;
  if (gyr >= 0.001)
    return `${fmt.format(Math.round(gyr * 1000))} ${tr("millioner år", "million years")}`;
  return `${fmt.format(Math.round((gyr * 1e6) / 1000) * 1000)} ${tr("år", "years")}`;
}

/** A distance in Mpc, in light years. */
export function mpcText(mpc: number): string {
  const mly = mpc * MLY_PER_MPC;
  if (mly >= 1000)
    return `${(mly >= 10000 ? fmt1 : fmt2).format(mly / 1000)} ${tr("milliarder lysår", "billion light years")}`;
  if (mly >= 10)
    return `${fmt.format(Math.round(mly))} ${tr("millioner lysår", "million light years")}`;
  return `${fmt1.format(mly)} ${tr("millioner lysår", "million light years")}`;
}

/** The universe's age when light left, lookback Gyr ago, in words. */
export const ageThen = (lookback: number): string => gyrText(Math.max(0, AGE - lookback));

/** What was happening, so many Gyr ago. Cosmic times are approximate; the Earth's are from
    geology. */
const HISTORY: readonly (readonly [gyr: number, what: string])[] = EN
  ? [
      [AGE, "the universe began, in the Big Bang"],
      [AGE - 0.000372, "the background radiation was sent out, as the universe became transparent"],
      [AGE - 0.2, "the first stars lit up"],
      [AGE - 1, "light from the first galaxies had cleared the fog of hydrogen"],
      [10, "star formation in the universe was at its peak"],
      [4.6, "the Sun and Earth formed"],
      [3.7, "the first life on Earth lived"],
      [0.54, "animal life took off in the Cambrian explosion"],
      [0.066, "the dinosaurs died out"],
    ]
  : [
      [AGE, "universet begynte, i Big Bang"],
      [AGE - 0.000372, "bakgrunnsstrålingen ble sendt ut, da universet ble gjennomsiktig"],
      [AGE - 0.2, "de første stjernene tentes"],
      [AGE - 1, "lyset fra de første galaksene hadde ryddet tåka av hydrogen"],
      [10, "stjernedannelsen i universet var på sitt høyeste"],
      [4.6, "sola og jorda ble dannet"],
      [3.7, "det første livet på jorda levde"],
      [0.54, "dyrelivet tok fart i den kambriske eksplosjonen"],
      [0.066, "dinosaurene døde ut"],
    ];

/** The nearest event in HISTORY to a time (Gyr ago), as words, or null for very recent times. */
export function historyAt(gyr: number): string | null {
  if (gyr < 0.01) return null;
  let best = HISTORY[0];
  let error = Infinity;
  for (const event of HISTORY) {
    const e = Math.abs(Math.log((event[0] + 1e-4) / (gyr + 1e-4)));
    if (e < error) {
      error = e;
      best = event;
    }
  }
  const [when, what] = best;
  if (Math.abs(when - gyr) <= 0.1 * Math.max(when, gyr))
    return `${tr("omtrent da", "about when")} ${what}`;
  return when > gyr
    ? `${gyrText(when - gyr)} ${tr("etter at", "after")} ${what}`
    : `${gyrText(gyr - when)} ${tr("før", "before")} ${what}`;
}

/** Where the light we see now set out, as a sentence. */
export function lightNote(lookback: number, subject: "it" | "plain" = "plain"): string {
  const event = historyAt(lookback);
  const tail = event ? `, ${event}` : "";
  return subject === "it"
    ? tr(
        `Lyset vi ser fra den nå, dro for ${gyrText(lookback)} siden, da universet var ${ageThen(lookback)} gammelt${tail}.`,
        `The light we see from it now set out ${gyrText(lookback)} ago, when the universe was ${ageThen(lookback)} old${tail}.`,
      )
    : tr(
        `Lyset vi ser, dro for ${gyrText(lookback)} siden, da universet var ${ageThen(lookback)} gammelt${tail}.`,
        `The light we see set out ${gyrText(lookback)} ago, when the universe was ${ageThen(lookback)} old${tail}.`,
      );
}
