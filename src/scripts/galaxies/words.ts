/* ORBIT level 4: distances and times in words, and what was happening on Earth when the light
   we see set out. */

import { EN, LOCALE, tr } from "../shared/language.ts";

export const MLY_PER_MPC = 3.261563777;
export const HUBBLE = 70; // km/s per Mpc
const LIGHT_SPEED_KMS = 299792.458;
const MATTER = 0.3;

const fmt = new Intl.NumberFormat(LOCALE);
const fmt1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const THOUSAND = tr(" 000", ",000");
const LIGHT_YEARS = tr("lysår", "light years");
const MILLION_LIGHT_YEARS = tr("millioner lysår", "million light years");
export const BILLION_LIGHT_YEARS = tr("milliarder lysår", "billion light years");
const MILLION_YEARS = tr("millioner år", "million years");

/** A time in Myr, in words: "2,5 millioner år". */
export function yearsText(myr: number): string {
  if (myr < 0.1) return `${fmt.format(Math.round((myr * 1e6) / 100) * 100)} ${tr("år", "years")}`;
  if (myr < 10) return `${fmt1.format(myr)} ${MILLION_YEARS}`;
  if (myr < 1000) return `${fmt.format(Math.round(myr))} ${MILLION_YEARS}`;
  return `${fmt1.format(myr / 1000)} ${tr("milliarder år", "billion years")}`;
}

/** A distance in Mpc, in light years. */
export function distanceText(mpc: number): string {
  const mly = mpc * MLY_PER_MPC;
  if (mly < 1) return `${fmt.format(Math.round(mly * 1000))}${THOUSAND} ${LIGHT_YEARS}`;
  if (mly < 10) return `${fmt1.format(mly)} ${MILLION_LIGHT_YEARS}`;
  if (mly < 1000) return `${fmt.format(Math.round(mly))} ${MILLION_LIGHT_YEARS}`;
  return `${fmt1.format(mly / 1000)} ${BILLION_LIGHT_YEARS}`;
}

/** A ring's label: "300 millioner lysår", "2 milliarder lysår". */
export const ringText = (mly: number): string =>
  mly < 1000
    ? `${fmt.format(mly)} ${MILLION_LIGHT_YEARS}`
    : `${fmt.format(mly / 1000)} ${BILLION_LIGHT_YEARS}`;

/** Short, for the live cells: "27 000 lysår", "2,5 mill. lysår". */
export const kpcShort = (kpc: number): string =>
  kpc < 300
    ? tr(
        `${fmt.format(Math.round(kpc * 3.26156))} 000 lysår`,
        `${fmt.format(Math.round(kpc * 3.26156))},000 ly`,
      )
    : tr(`${fmt1.format(kpc * 3.26156e-3)} mill. lysår`, `${fmt1.format(kpc * 3.26156e-3)}M ly`);

/** What was happening on Earth when light set out (Myr ago). */
const EVENTS: readonly (readonly [myr: number, what: string])[] = EN
  ? [
      [0.011, "farming began"],
      [0.3, "the first modern humans lived"],
      [2.5, "the genus Homo appeared"],
      [66, "the dinosaurs died out"],
      [233, "the first dinosaurs lived"],
      [252, "the largest mass extinction in Earth's history happened"],
      [470, "the first plants grew on land"],
      [539, "animal life took off in the Cambrian explosion"],
      [1000, "life on Earth was mostly single-celled"],
    ]
  : [
      [0.011, "jordbruket begynte"],
      [0.3, "de første moderne menneskene levde"],
      [2.5, "slekten Homo oppsto"],
      [66, "dinosaurene døde ut"],
      [233, "de første dinosaurene levde"],
      [252, "den største masseutryddelsen i jordas historie skjedde"],
      [470, "de første plantene vokste på land"],
      [539, "dyrelivet tok fart i den kambriske eksplosjonen"],
      [1000, "livet på jorda stort sett var encellet"],
    ];

/** The nearest event in time (on a log scale), and how it relates: "about when", or so long
    before or after it. */
export function eventAt(myr: number): string | null {
  if (myr < 0.005) return null;
  const [t, what] = EVENTS.reduce((a, b) =>
    Math.abs(Math.log(b[0] / myr)) < Math.abs(Math.log(a[0] / myr)) ? b : a,
  );
  if (Math.abs(myr - t) <= 0.15 * Math.max(myr, t))
    return `${tr("omtrent da", "about when")} ${what}`;
  return myr > t
    ? `${yearsText(myr - t)} ${tr("før", "before")} ${what}`
    : `${yearsText(t - myr)} ${tr("etter at", "after")} ${what}`;
}

export function lightNote(myr: number): string {
  const event = eventAt(myr);
  const and = event ? `, ${event}` : "";
  return tr(
    `Lyset vi ser fra den nå, dro for ${yearsText(myr)} siden${and}.`,
    `The light we see from it now set out ${yearsText(myr)} ago${and}.`,
  );
}

const expansion = (z: number) => Math.sqrt(MATTER * (1 + z) ** 3 + 1 - MATTER);

/** Distance (Mpc) and light travel time (Myr) against redshift, in a flat universe with
    H0 = 70 and 30 % matter, as in the build. */
const TABLE = (() => {
  const rows: [number, number][] = [[0, 0]];
  let d = 0;
  let t = 0;
  const dz = 0.0005;
  const hubbleTime = (977.79222 / HUBBLE) * 1000; // Myr
  for (let z = 0; z < 0.4; z += dz) {
    const m = z + dz / 2;
    d += ((LIGHT_SPEED_KMS / HUBBLE) * dz) / expansion(m);
    t += (hubbleTime * dz) / ((1 + m) * expansion(m));
    rows.push([d, t]);
  }
  return rows;
})();

function interpolate(value: number, from: 0 | 1): number {
  const to = from === 0 ? 1 : 0;
  let k = 1;
  while (k < TABLE.length - 1 && TABLE[k][from] < value) k++;
  const a = TABLE[k - 1];
  const b = TABLE[k];
  const f = Math.max(0, Math.min(1, (value - a[from]) / (b[from] - a[from])));
  return a[to] + (b[to] - a[to]) * f;
}

/** Light travel time (Myr) for a distance (Mpc). */
export const travelTime = (mpc: number): number => interpolate(mpc, 0);
/** Radius (Mpc) light reaches in a time (Myr). */
export const lightRadius = (myr: number): number => interpolate(myr, 1);
