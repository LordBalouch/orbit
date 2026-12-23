/* ORBIT level 6: «Framtida». Wind the clock up to 150 billion years ahead. Every galaxy that is
   not held to us by gravity drifts out of contact as the event horizon closes in on it (what it
   does after that we never see; its old light fades and reddens), the background radiation cools
   as the universe grows, and in the end only our own merged galaxy group is left in the sky.
   The scale factor and horizon are from horizon.ts; the events are rounded. */

import { LOCALE, tr } from "../shared/language.ts";
import { MLY_PER_MPC } from "./cosmology.ts";
import { contactAfter, scaleAfter } from "./horizon.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt3 = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
/** How far ahead the slider goes, Gyr. */
export const FUTURE_END = 150;
const CMB_NOW = 2.7255;
/** The Local Group is bound: it stays, whatever the horizon does. Mpc. */
const BOUND = 1.5;

const EVENTS: readonly (readonly [gyr: number, no: string, en: string])[] = [
  [
    4.5,
    "Melkeveien og Andromeda kan ha smeltet sammen (omtrent halvparten av beregningene sier det).",
    "The Milky Way and Andromeda may have merged (about half the calculations say so).",
  ],
  [
    5,
    "Sola blåses opp til en rød kjempe og sluker Merkur og Venus.",
    "The Sun swells into a red giant and swallows Mercury and Venus.",
  ],
  [8, "Sola er en hvit dverg som sakte kjølner.", "The Sun is a white dwarf, slowly cooling."],
  [
    50,
    "Bare galaksene innenfor rundt en milliard lysår (der de er i dag) kan ennå sende oss nytt lys.",
    "Only the galaxies within about a billion light years (where they are today) can still send us new light.",
  ],
  [
    100,
    "Virgohopen er utenfor rekkevidde. Bare noen hundre av de nærmeste galaksene kan ennå nå oss.",
    "The Virgo Cluster is out of reach. Only a few hundred of the nearest galaxies can still reach us.",
  ],
  [
    150,
    "Himmelen er tom bortsett fra vår egen sammenslåtte gruppe. Bakgrunnsstrålingen er under en tusendels grad, med bølger flere meter lange. Litt lenger fram blir den umulig å finne, og da kan ingen se at det var et Big Bang.",
    "The sky is empty apart from our own merged group. The background radiation is below a thousandth of a degree, with waves several metres long. A little further on it becomes impossible to find, and then nobody can tell there was a Big Bang.",
  ],
];

/** Slider 0..1000 to Gyr ahead, slow at first. */
export const futureOf = (s: number): number => FUTURE_END * (s / 1000) ** 2;
export const sliderOfFuture = (gyr: number): number =>
  Math.round(1000 * Math.sqrt(gyr / FUTURE_END));

/** The latest event that has happened by then. */
export function eventBy(gyr: number): string | null {
  let last: string | null = null;
  for (const [when, no, en] of EVENTS) if (when <= gyr + 1e-9) last = tr(no, en);
  return last;
}

/** How many of a set of objects (comoving distances, Mpc) can still reach us with new light. */
export function inContact(distances: ArrayLike<number>, gyr: number): number {
  const r = contactAfter(gyr);
  let n = 0;
  for (let i = 0; i < distances.length; i++) if (distances[i] < r || distances[i] < BOUND) n++;
  return n;
}

const distanceText = (mpc: number) => {
  const mly = mpc * MLY_PER_MPC;
  return mly >= 1000
    ? `${fmt1.format(mly / 1000)} ${tr("milliarder lysår", "billion light years")}`
    : `${(mly < 10 ? fmt1 : fmt).format(mly)} ${tr("millioner lysår", "million light years")}`;
};

/** What the future looks like. */
export function futureOut(gyr: number, galaxies: number, of: number): string {
  if (gyr < 0.01)
    return `<p class="muted">${tr("I dag. Dra mot høyre, eller trykk «Spill av».", "Today. Drag to the right, or press «Play».")}</p>`;
  const a = scaleAfter(gyr);
  const event = eventBy(gyr);
  return `<table class="travel">
      <tr><td>${tr("Om", "In")}</td><td><b>${fmt1.format(gyr)}</b> ${tr("milliarder år", "billion years")}</td></tr>
      <tr><td>${tr("Universet er", "The universe is")}</td><td>${fmt3.format(a)} ${tr("ganger større", "times larger")}</td></tr>
      <tr><td>${tr("Nytt lys når oss fra inntil", "New light reaches us from up to")}</td><td>${distanceText(Math.max(0, contactAfter(gyr)))} ${tr("(i dag)", "(today)")}</td></tr>
      <tr><td>${tr("Galakser fra kartet som ennå når oss", "Galaxies from the map still in touch")}</td><td><b>${fmt.format(galaxies)}</b> ${tr("av", "of")} ${fmt.format(of)}</td></tr>
      <tr><td>${tr("Bakgrunnsstrålingen", "Background radiation")}</td><td>${fmt3.format(CMB_NOW / a)} K</td></tr>
    </table>
    ${event ? `<p class="muted">${event}</p>` : ""}`;
}

/** The box in the overview. */
export function futureHtml(gyr: number, galaxies: number, of: number, playing: boolean): string {
  return `<div class="kicker spaced">${tr("Framtida", "The future")}</div>
    <p class="muted">${tr(
      "Spol fram. Mørk energi får rommet til å vokse fortere og fortere, og galakse etter galakse glir ut av rekkevidde: lyset de sender, når oss aldri. Til slutt er bare vår egen galaksegruppe igjen, som holdes sammen av tyngdekraften.",
      "Wind forward. Dark energy makes space grow faster and faster, and galaxy after galaxy slips out of reach: the light they send never gets to us. In the end only our own group of galaxies is left, held together by gravity.",
    )}</p>
    <label class="roche-slider">${tr("Fram i tid", "Forward in time")}
      <input type="range" data-future min="0" max="1000" value="${sliderOfFuture(gyr)}"/></label>
    <div class="row life-presets"><button type="button" class="btn" data-act="future-play">${playing ? tr("❚❚ Pause", "❚❚ Pause") : tr("▶ Spill av", "▶ Play")}</button><button type="button" class="btn ghost" data-act="future-now">${tr("I dag", "Today")}</button></div>
    <div data-future-out>${futureOut(gyr, galaxies, of)}</div>
    <p class="note">${tr(
      "Kula viser hvor langt ut (der tingene er i dag) en galakse kan være og fortsatt sende oss nytt lys. Det som er utenfor, ser vi fortsatt, men som det var, stadig svakere og rødere. Regnet med Planck 2018 og mørk energi som holder seg lik, noe ingen vet sikkert.",
      "The sphere shows how far out (where things are today) a galaxy can be and still send us new light. What is outside we still see, but as it was, ever fainter and redder. Worked out with Planck 2018 and dark energy that stays the same, which nobody knows for sure.",
    )}</p>`;
}
