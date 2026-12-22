/* ORBIT, level 2: the Sun's future. The Sun brightens slowly as it burns its hydrogen, about 10 %
   every billion years. In about 5 billion years the core runs out, and the Sun swells into a red
   giant: in about 7.6 billion years it reaches 1.2 AU, swallowing Mercury and Venus and likely the
   Earth, then sheds its outer layers as a planetary nebula and shrinks to a white dwarf the size
   of the Earth.

   The numbers are rounded from stellar models (Schröder & Smith 2008, Sackmann et al. 1993); the
   zone where water can stay liquid is the rough 0.95-1.67 AU at today's brightness, scaled with
   the square root of the brightness. */

import { LOCALE, tr } from "../shared/language.ts";

const R_SUN_AU = 6.957e5 / 149597870.7;

interface Stage {
  /** Billions of years from now. */
  t: number;
  /** Radius (solar radii today) and brightness (today = 1). */
  r: number;
  l: number;
  no: string;
  en: string;
}

/** The Sun's life from now, smoothed. Between the points the values are interpolated in log. */
const STAGES: readonly Stage[] = [
  {
    t: 0,
    r: 1,
    l: 1,
    no: "Sola i dag, 4,6 milliarder år gammel.",
    en: "The Sun today, 4.6 billion years old.",
  },
  {
    t: 1,
    r: 1.06,
    l: 1.1,
    no: "Sola er 10 % sterkere. Havene på jorda begynner å fordampe, og vanndampen slipper ut i rommet.",
    en: "The Sun is 10% brighter. The Earth's oceans start to boil off, and the water escapes to space.",
  },
  {
    t: 3.5,
    r: 1.3,
    l: 1.4,
    no: "Jorda er tørr og het som Venus i dag. Sonen for flytende vann har flyttet ut til Mars.",
    en: "The Earth is as dry and hot as Venus today. The zone for liquid water has moved out to Mars.",
  },
  {
    t: 5.4,
    r: 1.6,
    l: 2,
    no: "Hydrogenet i kjernen er brukt opp. Sola begynner å svelle.",
    en: "The hydrogen in the core is used up. The Sun starts to swell.",
  },
  {
    t: 7,
    r: 10,
    l: 40,
    no: "Sola er en rød kjempe på vei opp. Den mister masse, og planetene glir litt utover.",
    en: "The Sun is a red giant on the way up. It loses mass, and the planets drift a little outwards.",
  },
  {
    t: 7.59,
    r: 256,
    l: 2700,
    no: "Størst: 256 ganger så stor som i dag, 1,2 AU. Merkur og Venus er slukt, og jorda trolig også, dratt inn av tidevannet.",
    en: "At its biggest: 256 times today's size, 1.2 AU. Mercury and Venus are swallowed, and the Earth probably too, dragged in by the tides.",
  },
  {
    t: 7.6,
    r: 10,
    l: 44,
    no: "Heliumet i kjernen tenner. Sola krymper og brenner rolig i hundre millioner år.",
    en: "The helium in the core ignites. The Sun shrinks and burns steadily for a hundred million years.",
  },
  {
    t: 7.71,
    r: 150,
    l: 3000,
    no: "Sola sveller en siste gang og blåser de ytre lagene ut som en glødende tåke.",
    en: "The Sun swells one last time and blows its outer layers away as a glowing nebula.",
  },
  {
    t: 7.72,
    r: 0.012,
    l: 0.01,
    no: "Igjen er en hvit dverg på størrelse med jorda, som kjølner sakte i milliarder av år.",
    en: "Left is a white dwarf the size of the Earth, cooling slowly for billions of years.",
  },
];

/** The slider runs 0-100: the first 70 cover the quiet 7 billion years, the rest the giant. */
export function sliderYears(pos: number): number {
  return pos <= 70 ? (pos / 70) * 7 : 7 + ((pos - 70) / 30) * 0.72;
}

/** The Sun `t` billion years from now: radius (solar radii), brightness, and the stage text. */
export function sunAt(t: number): { r: number; l: number; text: string } {
  let k = 0;
  while (k < STAGES.length - 2 && STAGES[k + 1].t <= t) k++;
  const a = STAGES[k];
  const b = STAGES[k + 1];
  const f = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
  const lerp = (x: number, y: number) => Math.exp(Math.log(x) + (Math.log(y) - Math.log(x)) * f);
  // The text of the stage the Sun is in; the last once it is reached.
  const s = t >= b.t ? b : a;
  return { r: lerp(a.r, b.r), l: lerp(a.l, b.l), text: tr(s.no, s.en) };
}

/** The zone where liquid water could last, AU, for brightness `l`. */
export const waterZone = (l: number): [number, number] => [
  0.95 * Math.sqrt(l),
  1.67 * Math.sqrt(l),
];

/** The Sun's radius in AU. */
export const radiusAU = (r: number): number => r * R_SUN_AU;

const nf1 = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const sig = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });
const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

/** The readout under the slider. */
export function futureOut(t: number): string {
  const s = sunAt(t);
  const [z0, z1] = waterZone(s.l);
  const size = s.r >= 10 ? nf0.format(s.r) : nf2.format(s.r);
  return `<b>${t < 0.005 ? tr("I dag", "Today") : tr(`Om ${nf2.format(t)} ${nf2.format(t) === "1" ? "milliard" : "milliarder"} år`, `In ${nf2.format(t)} billion years`)}</b>: ${s.text}
    <br>${tr(`${size} ganger dagens størrelse (${sig.format(radiusAU(s.r))} AU), ${sig.format(s.l)} ganger så sterk. Flytende vann: ${nf1.format(z0)}–${nf1.format(z1)} AU.`, `${size} times today's size (${sig.format(radiusAU(s.r))} AU), ${sig.format(s.l)} times as bright. Liquid water: ${nf1.format(z0)}–${nf1.format(z1)} AU.`)}`;
}

/** The section «Solas framtid» in the Sun's panel. */
export function futureHtml(): string {
  return `<div class="kicker" style="margin-top:14px">${tr("Solas framtid", "The Sun's future")}</div>
    <p>${tr(
      "Sola blir sterkere for hver milliard år. Om rundt 5 milliarder år er hydrogenet i kjernen brukt opp, og den sveller til en rød kjempe. Dra i tiden: sola tegnes i rommet i riktig størrelse, og den grønne sonen viser hvor vann kan være flytende.",
      "The Sun grows brighter every billion years. In about 5 billion years the hydrogen in its core is used up, and it swells into a red giant. Drag the time: the Sun is drawn in space at its true size, and the green zone shows where water can be liquid.",
    )}</p>
    <label class="roche-slider">${tr("Milliarder år fra nå", "Billions of years from now")}
      <input type="range" data-future min="0" max="100" step="0.5" value="0"/></label>
    <p class="note" data-future-out>${futureOut(0)}</p>
    <p class="note">${tr('Tallene er avrundet fra stjernemodeller (Schröder og Smith 2008). Om jorda blir slukt, er <span class="sure" data-s="open">uavklart</span>: sola mister masse, så banene vokser, men tidevannet drar jorda inn.', 'The numbers are rounded from stellar models (Schröder and Smith 2008). Whether the Earth is swallowed is an <span class="sure" data-s="open">open question</span>: the Sun loses mass, so the orbits grow, but the tides drag the Earth in.')}</p>`;
}
