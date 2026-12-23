/* ORBIT level 4: «Aktive galakser». A black hole that eats gas shines brighter than all the
   stars of its galaxy. Quasars, blazars, Seyfert galaxies and radio galaxies are the same thing
   seen from different angles (the unified model, Antonucci 1993; Urry & Padovani 1995): a disk
   of hot gas round the hole, a thick ring of dust round that, and two jets along the axis. Look
   down the jet and it is a blazar; from the side the dust hides the disk. The angles where one
   name gives way to the next are rough. */

import { tr } from "../shared/language.ts";

type Two = [string, string];

interface Kind {
  upTo: number;
  name: Two;
  text: Two;
}

const KINDS: Kind[] = [
  {
    upTo: 10,
    name: ["Blasar", "Blazar"],
    text: [
      "Vi ser rett ned i strålen. Den går nesten like fort som lyset, så lyset presses sammen mot oss og blafrer fra dag til dag. Som Markarian 421.",
      "We look straight down the jet. It moves at almost the speed of light, so the light is squeezed towards us and flickers from day to day. Like Markarian 421.",
    ],
  },
  {
    upTo: 45,
    name: ["Kvasar eller Seyfert 1", "Quasar or Seyfert 1"],
    text: [
      "Vi ser over støvringen og rett på den glødende skiva. Den sterkeste kan lyse som tusen Melkeveier. Den første kvasaren, 3C 273, ble forstått i 1963.",
      "We look over the dust ring and straight at the glowing disk. The strongest can shine like a thousand Milky Ways. The first quasar, 3C 273, was understood in 1963.",
    ],
  },
  {
    upTo: 90,
    name: ["Radiogalakse eller Seyfert 2", "Radio galaxy or Seyfert 2"],
    text: [
      "Støvringen skjuler skiva. Vi ser bare strålene fra siden, i radio, og gass som lyses opp over og under ringen.",
      "The dust ring hides the disk. We only see the jets from the side, in radio, and gas lit up above and below the ring.",
    ],
  },
];

/** What we would call it, seen at an angle (degrees) from the jet. */
export const kindAt = (angle: number): Kind => KINDS.find((k) => angle < k.upTo) ?? KINDS[2];

export const angleOf = (slider: number): number => (slider / 1000) * 90;

function sketch(angle: number): string {
  const W = 300;
  const H = 200;
  const cx = W / 2;
  const cy = H / 2;
  // The eye on a circle round the centre, the angle measured from the jet (straight up).
  const a = (angle * Math.PI) / 180;
  const ex = cx + Math.sin(a) * 85;
  const ey = cy - Math.cos(a) * 85;
  return `<svg class="tf-line" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Svart hull med skive, støvring og stråler", "Black hole with disk, dust ring and jets")}">
    <line x1="${ex}" y1="${ey}" x2="${cx}" y2="${cy}" class="agn-sight"/>
    <line x1="${cx}" y1="${cy}" x2="${cx}" y2="6" class="agn-jet"/><line x1="${cx}" y1="${cy}" x2="${cx}" y2="${H - 6}" class="agn-jet"/>
    <ellipse cx="${cx - 44}" cy="${cy}" rx="26" ry="20" class="agn-torus"/><ellipse cx="${cx + 44}" cy="${cy}" rx="26" ry="20" class="agn-torus"/>
    <line x1="${cx - 18}" y1="${cy}" x2="${cx + 18}" y2="${cy}" class="agn-disk"/>
    <circle cx="${cx}" cy="${cy}" r="4" class="agn-hole"/>
    <circle cx="${ex}" cy="${ey}" r="5" class="agn-eye"/>
    <text x="${ex + (angle > 60 ? -8 : 8)}" y="${ey - 8}" text-anchor="${angle > 60 ? "end" : "start"}" class="rc-tick">${tr("oss", "us")}</text>
    <text x="${cx + 6}" y="16" class="rc-tick">${tr("stråle", "jet")}</text>
    <text x="${cx - 44}" y="${cy + 34}" text-anchor="middle" class="rc-tick">${tr("støvring", "dust ring")}</text></svg>`;
}

/** The part that changes with the slider. */
export function activeOut(angle: number): string {
  const k = kindAt(angle);
  return `${sketch(angle)}<p class="note"><strong>${Math.round(angle)}° · ${tr(k.name[0], k.name[1])}.</strong> ${tr(k.text[0], k.text[1])}</p>`;
}

/** The box. examples: buttons to fly to active galaxies in the data. */
export function activeHtml(angle: number, examples: string): string {
  return `<div class="kicker spaced">${tr("Aktive galakser", "Active galaxies")}</div>
    <p class="muted">${tr(
      "Når et svart hull i midten spiser gass, kan det lyse sterkere enn alle stjernene i galaksen. Kvasarer, blasarer og radiogalakser er det samme, sett fra forskjellig vinkel. Dra øyet rundt.",
      "When a black hole in the middle eats gas, it can shine brighter than all the stars of the galaxy. Quasars, blazars and radio galaxies are the same thing, seen from different angles. Drag the eye round.",
    )}</p>
    <label class="roche-slider"><span>${tr("Vinkelen fra strålen", "The angle from the jet")}</span><input type="range" min="0" max="1000" step="1" data-active value="${Math.round((angle / 90) * 1000)}"/></label>
    <div data-active-out>${activeOut(angle)}</div>
    ${examples ? `<p class="note">${tr("I nabolaget, alle sett fra siden:", "In the neighbourhood, all seen from the side:")} ${examples}</p>` : ""}
    <p class="note">${tr("Den forente modellen (Antonucci 1993, Urry og Padovani 1995). Grensene mellom navnene er omtrentlige.", "The unified model (Antonucci 1993, Urry and Padovani 1995). The borders between the names are rough.")}</p>`;
}
