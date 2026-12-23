/* ORBIT level 4: «Det galaktiske året». The Sun goes round the Milky Way once in about 220
   million years (the measured speed at the Sun from rotation.ts). A slider runs time back to
   when the Earth formed, the Sun moves back along its orbit, and the panel says what was
   happening on the Earth when it was there. The orbit is drawn as a circle seen from above; the
   real one wobbles a little in and out and up and down. */

import { LOCALE, tr } from "../shared/language.ts";
import { SUN, lapMyr } from "./rotation.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
export const LAP = lapMyr(SUN); // million years
export const OLDEST = 4540; // million years ago: the Earth forms

/** Events on the Earth, in millions of years ago. */
const EVENTS: readonly [number, string, string][] = [
  [0, "I dag", "Today"],
  [0.3, "De første moderne menneskene", "The first modern humans"],
  [66, "Dinosaurene dør ut", "The dinosaurs die out"],
  [150, "Den første fuglen, Archaeopteryx", "The first bird, Archaeopteryx"],
  [230, "De første dinosaurene", "The first dinosaurs"],
  [
    252,
    "Den største utryddelsen, 90 % av artene borte",
    "The greatest extinction, 90% of species gone",
  ],
  [375, "De første dyrene går i land", "The first animals walk on land"],
  [470, "De første plantene på land", "The first plants on land"],
  [
    538,
    "Den kambriske eksplosjonen: dyr med skall og øyne",
    "The Cambrian explosion: animals with shells and eyes",
  ],
  [720, "Snøballjorda: is nesten til ekvator", "Snowball Earth: ice almost to the equator"],
  [1600, "De første flercellede livsformene", "The first many-celled life"],
  [2400, "Oksygenet kommer i lufta", "Oxygen arrives in the air"],
  [3700, "De eldste sporene etter liv", "The oldest traces of life"],
  [4400, "De eldste mineralkornene, havet finnes", "The oldest mineral grains, the sea exists"],
  [OLDEST, "Jorda blir til", "The Earth forms"],
];

/** Laps round the Milky Way since t million years ago. */
export const lapsSince = (myr: number): number => myr / LAP;

/** The event nearest in time to t. */
export function nearestEvent(myr: number): readonly [number, string, string] {
  let best = EVENTS[0];
  for (const e of EVENTS) if (Math.abs(e[0] - myr) < Math.abs(best[0] - myr)) best = e;
  return best;
}

/** Slider position 0–1000 and back, on a square-root scale so the recent past gets room. */
export const myrOf = (s: number): number => OLDEST * (s / 1000) ** 2;
export const sliderOfMyr = (myr: number): number => Math.round(Math.sqrt(myr / OLDEST) * 1000);

const ago = (myr: number) =>
  myr < 1
    ? tr(`${fmt.format(myr * 1000)} 000 år siden`, `${fmt.format(myr * 1000)},000 years ago`)
    : myr < 1000
      ? tr(`${fmt.format(myr)} millioner år siden`, `${fmt.format(myr)} million years ago`)
      : tr(
          `${fmt1.format(myr / 1000)} milliarder år siden`,
          `${fmt1.format(myr / 1000)} billion years ago`,
        );

// The picture: the Milky Way from above, the Sun's orbit, the Sun then and now.
const SIZE = 220;
const C = SIZE / 2;
const ORBIT = 62;
const at = (myr: number): [number, number] => {
  // The Milky Way turns clockwise seen from the north; going back in time runs the other way.
  const a = -Math.PI / 2 - (myr / LAP) * 2 * Math.PI;
  return [C + ORBIT * Math.cos(a), C - ORBIT * Math.sin(a)];
};

function picture(myr: number): string {
  const arms = [0, 1, 2, 3]
    .map((k) => {
      const points = Array.from({ length: 37 }, (_, j) => {
        const r = 10 + j * 2.4;
        const a = (k * Math.PI) / 2 + r / 34;
        return `${j ? "L" : "M"}${(C + r * Math.cos(a)).toFixed(1)},${(C + r * Math.sin(a)).toFixed(1)}`;
      }).join("");
      return `<path d="${points}" class="gy-arm"/>`;
    })
    .join("");
  const marks = EVENTS.filter((e) => e[0] > 0 && e[0] <= myr)
    .map((e) => {
      const [x, y] = at(e[0]);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2" class="gy-mark"/>`;
    })
    .join("");
  const [nx, ny] = at(0);
  const [tx, ty] = at(myr);
  return `<svg class="galactic-year" viewBox="0 0 ${SIZE} ${SIZE}" role="img" aria-label="${tr("Solas bane rundt Melkeveien", "The Sun's orbit round the Milky Way")}">
    <circle cx="${C}" cy="${C}" r="100" class="gy-disk"/>${arms}<circle cx="${C}" cy="${C}" r="9" class="gy-bulge"/>
    <circle cx="${C}" cy="${C}" r="${ORBIT}" class="gy-orbit"/>${marks}
    <circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="3" class="gy-now"/>
    <circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="5" class="gy-sun"/></svg>`;
}

/** The part that changes with the slider. */
export function galacticOut(myr: number): string {
  const [when, no, en] = nearestEvent(myr);
  const laps = lapsSince(myr);
  return `${picture(myr)}<p><b>${ago(myr)}</b>. ${tr("Nærmeste hendelse", "Nearest event")}: ${tr(no, en)}${when > 0 ? ` (${ago(when)})` : ""}.</p><p>${
    myr < 1
      ? tr(
          "Sola er der den er nå. Den gule ringen er banen.",
          "The Sun is where it is now. The yellow ring is its orbit.",
        )
      : tr(
          `Siden da har sola gått ${fmt1.format(laps)} runder rundt Melkeveien.`,
          `Since then the Sun has gone ${fmt1.format(laps)} times round the Milky Way.`,
        )
  }</p>`;
}

/** The box. */
export function galacticHtml(myr: number): string {
  return `<div class="kicker spaced">${tr("Det galaktiske året", "The galactic year")}</div>
    <p class="muted">${tr(
      `Sola går rundt Melkeveien med ${fmt.format(229)} km/s og bruker omtrent ${fmt.format(LAP)} millioner år på én runde. Spol tilbake og se hvor vi var da det skjedde noe på jorda.`,
      `The Sun goes round the Milky Way at ${fmt.format(229)} km/s and takes about ${fmt.format(LAP)} million years for one lap. Run back and see where we were when things happened on the Earth.`,
    )}</p>
    <label class="roche-slider"><span>${tr("Tilbake i tid", "Back in time")}</span><input type="range" min="0" max="1000" step="1" data-galactic value="${sliderOfMyr(myr)}"/></label>
    <div data-galactic-out>${galacticOut(myr)}</div>`;
}
