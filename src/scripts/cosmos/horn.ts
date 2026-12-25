/* ORBIT level 6: «Støyen i hornantennen». In 1964–65 Arno Penzias and Robert Wilson at Bell Labs
   pointed a 6-metre horn antenna at the sky at 7.35 cm (4 080 MHz) and found more noise than they
   could explain. Their numbers (Penzias & Wilson 1965, ApJ 142, 419): 6.7 K at the zenith in all,
   2.3 K from the atmosphere, 0.8 ± 0.4 K from losses in the antenna itself, under 0.1 K from the
   ground behind it. What was left, 3.5 ± 1.0 K, was the same in every direction, day and night,
   through the seasons. They even cleaned out the pigeons' droppings. It was the background
   radiation. Here you take the sources away one at a time. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** The noise the horn heard at the zenith, kelvin. */
const TOTAL = 6.7;

interface Source {
  name: string;
  kelvin: number;
  why: string;
  color: string;
}

/** What they could explain, and the pigeons, who explained nothing. */
const SOURCES: readonly Source[] = [
  {
    name: tr("Lufta", "The air"),
    kelvin: 2.3,
    why: tr(
      "Atmosfæren gløder svakt i mikrobølger. Den ble målt ved å peke antenna lavere og lavere, gjennom mer luft.",
      "The atmosphere glows faintly in microwaves. It was measured by pointing the antenna lower and lower, through more air.",
    ),
    color: "#60a5fa",
  },
  {
    name: tr("Antenna selv", "The antenna itself"),
    kelvin: 0.8,
    why: tr(
      "Metallet i antenna og bølgelederen er litt varmt og tar opp litt av signalet. Regnet ut til 0,8 ± 0,4 K.",
      "The metal of the antenna and the waveguide is a little warm and absorbs a little of the signal. Worked out at 0.8 ± 0.4 K.",
    ),
    color: "#a78bfa",
  },
  {
    name: tr("Bakken bak", "The ground behind"),
    kelvin: 0.1,
    why: tr(
      "Litt varme fra bakken lekker inn bakfra. Under 0,1 K.",
      "A little heat from the ground leaks in from behind. Under 0.1 K.",
    ),
    color: "#4ade80",
  },
  {
    name: tr("Duene", "The pigeons"),
    kelvin: 0,
    why: tr(
      "Et par duer bodde i hornet og hadde lagt igjen et «hvitt dielektrisk materiale». Det ble vasket bort, og duene ble flyttet. Støyen var der fortsatt.",
      "A pair of pigeons lived in the horn and had left a «white dielectric material». It was cleaned out, and the pigeons were moved. The noise was still there.",
    ),
    color: "#f472b6",
  },
];

/** What is left when the chosen sources are taken away. */
export const leftAfter = (removed: readonly boolean[]): number =>
  TOTAL - SOURCES.reduce((s, src, k) => s + (removed[k] ? src.kelvin : 0), 0);

function hornSvg(removed: readonly boolean[]): string {
  const w = 300;
  const left = 8;
  const width = w - 16;
  const scale = width / TOTAL;
  let x = left;
  const parts: string[] = [];
  SOURCES.forEach((src, k) => {
    if (removed[k] || src.kelvin === 0) return;
    const bw = src.kelvin * scale;
    parts.push(
      `<rect x="${x.toFixed(1)}" y="16" width="${bw.toFixed(1)}" height="26" fill="${src.color}"/>`,
    );
    x += bw;
  });
  const rest = leftAfter(SOURCES.map(() => true));
  parts.push(
    `<rect class="ho-rest" x="${x.toFixed(1)}" y="16" width="${(rest * scale).toFixed(1)}" height="26"/>`,
  );
  const ticks = [0, 1, 2, 3, 4, 5, 6]
    .map((t) => `<text class="ho-tick" x="${(left + t * scale).toFixed(1)}" y="56">${t} K</text>`)
    .join("");
  return `<svg class="bh-horn" viewBox="0 0 ${w} 60" role="img" aria-label="${tr("Støyen i antenna, del for del", "The noise in the antenna, part by part")}">
    <text class="ho-tick start" x="${left}" y="10">${tr("Det antenna hørte", "What the antenna heard")}: ${fmt1.format(leftAfter(removed))} K</text>
    ${parts.join("")}
    ${ticks}
  </svg>`;
}

/** The bar and the words for what is left. */
export function hornOut(removed: readonly boolean[], turned: boolean): string {
  const left = leftAfter(removed);
  const all = removed.every(Boolean);
  const buttons = SOURCES.map(
    (src, k) =>
      `<button type="button" class="btn ${removed[k] ? "" : "ghost"}" data-act="horn" data-k="${k}" style="border-left:3px solid ${src.color}">${src.name}${src.kelvin ? ` ${fmt1.format(src.kelvin)} K` : ""}</button>`,
  ).join("");
  const last = removed.reduce((k, r, i) => (r ? i : k), -1);
  const why = last >= 0 ? `<p class="muted">${SOURCES[last].why}</p>` : "";
  const verdict = all
    ? turned
      ? tr(
          "Fortsatt 3,5 K, like sterkt i alle retninger, dag og natt, sommer og vinter. Det kommer ikke fra jorda, sola eller Melkeveien. Det kommer fra alle kanter av universet.",
          "Still 3.5 K, just as strong in every direction, day and night, summer and winter. It does not come from the Earth, the Sun or the Milky Way. It comes from every side of the universe.",
        )
      : tr(
          `Igjen er ${fmt1.format(left)} ± 1,0 K som ingen kunne forklare. Pek antenna et annet sted?`,
          `Left is ${fmt1.format(left)} ± 1.0 K that nobody could explain. Point the antenna somewhere else?`,
        )
    : tr(
        `${fmt1.format(left)} K igjen. Ta bort det du kan forklare.`,
        `${fmt1.format(left)} K left. Take away what you can explain.`,
      );
  return `${hornSvg(removed)}
    <div class="row life-presets">${buttons}</div>
    ${why}
    <p class="${all ? "warn" : "muted"}">${verdict}</p>
    ${all && !turned ? `<div class="row life-presets"><button type="button" class="btn ghost" data-act="horn-turn">${tr("Pek et annet sted, vent et halvt år", "Point elsewhere, wait half a year")}</button></div>` : ""}`;
}

/** The box in the overview. */
export function hornHtml(removed: readonly boolean[], turned: boolean): string {
  return `<div class="kicker spaced">${tr("Støyen i hornantennen", "The noise in the horn antenna")}</div>
    <p class="muted">${tr(
      "I 1964 skulle Arno Penzias og Robert Wilson ved Bell Labs bruke en seks meter stor hornantenne til radioastronomi. Men den hørte mer sus enn den skulle, 6,7 kelvin i alt. Trykk på det de kunne forklare, og se hva som blir igjen.",
      "In 1964 Arno Penzias and Robert Wilson at Bell Labs were to use a six-metre horn antenna for radio astronomy. But it heard more hiss than it should, 6.7 kelvin in all. Press what they could explain, and see what is left.",
    )}</p>
    <div data-horn-out>${hornOut(removed, turned)}</div>
    <p class="note">${tr(
      "Like ved, i Princeton, bygde Robert Dicke og gruppen hans et instrument for å lete etter nettopp denne strålingen. Da Penzias ringte, sa Dicke til de andre: «Boys, we've been scooped.» Penzias og Wilson fikk Nobelprisen i 1978. I dag vet vi at temperaturen er 2,725 K. Tallene er fra artikkelen deres (Penzias og Wilson 1965), målt ved 7,35 cm.",
      "Nearby, in Princeton, Robert Dicke and his group were building an instrument to look for exactly this radiation. When Penzias called, Dicke told the others: «Boys, we've been scooped.» Penzias and Wilson won the Nobel Prize in 1978. Today we know the temperature is 2.725 K. The numbers are from their paper (Penzias and Wilson 1965), measured at 7.35 cm.",
    )}</p>`;
}

/** How many sources there are to take away. */
export const HORN_SOURCES = SOURCES.length;
