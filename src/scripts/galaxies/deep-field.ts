/* ORBIT level 4: «Hubble Deep Field 1995». In December 1995 Robert Williams, head of the Space
   Telescope Science Institute, spent his own observing time pointing Hubble at an empty patch of
   sky near the Plough for ten days. Many thought nothing would show. About 3,000 galaxies did.
   Then the Ultra Deep Field (2004) and the eXtreme Deep Field (2012). Each field is drawn inside
   the full Moon, and its count is spread over the whole sky (41,253 square degrees). */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const SKY_ARCMIN2 = 41_253 * 3600;
type Two = [string, string];

interface Field {
  name: Two;
  year: number;
  /** Width and height in arcminutes. */
  w: number;
  h: number;
  galaxies: number;
  days: number;
  about: Two;
}

export const FIELDS: Field[] = [
  {
    name: ["Hubble Deep Field", "Hubble Deep Field"],
    year: 1995,
    w: 2.6,
    h: 2.6,
    galaxies: 3000,
    days: 10,
    about: [
      "18.–28. desember 1995, 342 bilder. Feltet er like stort som en tennisball sett 100 meter unna. Nesten alt i bildet er galakser, ikke stjerner.",
      "18–28 December 1995, 342 pictures. The field is as big as a tennis ball seen from 100 metres. Almost everything in the picture is galaxies, not stars.",
    ],
  },
  {
    name: ["Hubble Ultra Deep Field", "Hubble Ultra Deep Field"],
    year: 2004,
    w: 3.4,
    h: 3.4,
    galaxies: 10_000,
    days: 11.3,
    about: [
      "Et felt i Ovnen på den sørlige himmelen, med det nye kameraet ACS. Noen av galaksene ser vi slik de var under en milliard år etter Big Bang.",
      "A field in Fornax in the southern sky, with the new ACS camera. Some of the galaxies we see as they were less than a billion years after the Big Bang.",
    ],
  },
  {
    name: ["eXtreme Deep Field", "eXtreme Deep Field"],
    year: 2012,
    w: 2.3,
    h: 2.0,
    galaxies: 5500,
    days: 23,
    about: [
      "Midten av Ultra Deep Field, med alt Hubble hadde tatt der gjennom ti år lagt oppå hverandre. De svakeste galaksene er ti milliarder ganger svakere enn øyet kan se.",
      "The middle of the Ultra Deep Field, with everything Hubble had taken there over ten years stacked together. The faintest galaxies are ten billion times fainter than the eye can see.",
    ],
  },
];

/** Galaxies over the whole sky, if every patch were like this one. */
export const wholeSky = (f: Field): number => f.galaxies * (SKY_ARCMIN2 / (f.w * f.h));

const MOON = 31; // arcminutes across

function moonSvg(f: Field): string {
  const S = 160;
  const k = (S - 26) / MOON;
  const c = S / 2;
  const cy = c - 8;
  return `<svg class="deep-moon" viewBox="0 0 ${S} ${S}" role="img" aria-label="${tr("Feltet inne i fullmånen", "The field inside the full Moon")}">
    <circle cx="${c}" cy="${cy}" r="${(MOON / 2) * k}" class="deep-disk"/>
    <rect x="${c - (f.w / 2) * k}" y="${cy - (f.h / 2) * k}" width="${f.w * k}" height="${f.h * k}" class="deep-field"/>
    <text x="${c}" y="${S - 2}" text-anchor="middle" class="rc-tick">${tr("fullmånen", "the full Moon")}</text></svg>`;
}

/** The part that changes with the buttons. */
export function deepOut(k: number): string {
  const f = FIELDS[k];
  const sky = wholeSky(f);
  return `<div class="deep-row">${moonSvg(f)}<table class="travel">
    <tr><td>${tr("Året", "The year")}</td><td>${f.year}</td></tr>
    <tr><td>${tr("Lysing", "Exposure")}</td><td>${tr(`${fmt.format(f.days)} døgn`, `${fmt.format(f.days)} days`)}</td></tr>
    <tr><td>${tr("Galakser i feltet", "Galaxies in the field")}</td><td>${fmt.format(f.galaxies)}</td></tr>
    <tr><td>${tr("Over hele himmelen", "Over the whole sky")}</td><td>${fmt.format(Math.round(sky / 1e9))} ${tr("milliarder", "billion")}</td></tr></table></div>
    <p class="note">${tr(f.about[0], f.about[1])}</p>`;
}

/** The box. */
export function deepHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Hubble Deep Field 1995", "Hubble Deep Field 1995")}</div>
    <p class="muted">${tr(
      "Robert Williams, sjef for Hubble-instituttet, brukte sin egen observasjonstid på å stirre ti dager på en tom flekk ved Karlsvogna. Mange trodde bildet ville bli svart. Det ble fullt av galakser.",
      "Robert Williams, head of the Hubble institute, spent his own observing time staring for ten days at an empty spot near the Plough. Many thought the picture would come out black. It came out full of galaxies.",
    )}</p>
    <div class="row life-presets">${FIELDS.map((f, j) => `<button type="button" class="btn ghost" data-act="deep" data-k="${j}" aria-pressed="${j === k}">${f.year}</button>`).join("")}</div>
    <div data-deep-out>${deepOut(k)}</div>
    <p class="note">${tr(
      "Ganger vi opp, får vi 100–200 milliarder galakser i det synlige universet. En modell fra 2016 mente det var ti ganger flere, de fleste for svake til å se, men lyset New Horizons målte ute ved Pluto i 2021 tyder på at det er nærmere det første.",
      "Multiplying up gives 100–200 billion galaxies in the visible universe. A model from 2016 put it at ten times more, most too faint to see, but the light New Horizons measured out by Pluto in 2021 suggests it is closer to the first.",
    )}</p>`;
}
