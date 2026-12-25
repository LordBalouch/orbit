/* ORBIT, black holes: «Fra stjerne til rest». Choose how heavy a star is born, and see what is
   left when it dies: nothing yet, a white dwarf, a neutron star, a black hole, or nothing at all.
   A rough single-star model, after the curves in Woosley (2017) and Spera & Mapelli (2017):

   - below 0.88 solar masses the star outlives the universe so far;
   - up to 8: a white dwarf, 0.109 M + 0.394 (Kalirai et al. 2008);
   - 8 to 20: a neutron star of about 1.2 to 1.5;
   - above 20: a black hole. With few metals (as for most of the holes LIGO hears) the star loses
     little to winds: the hole grows to about 45 at 65; from there pulses shed the outer layers
     (pulsational pair instability) and it stays near 45; from 130 to 260 the star blows itself
     apart (pair-instability supernova) and nothing is left; above that the core falls in whole,
     half the star. With as many metals as the Sun, winds strip the star and no hole gets past
     about 20.

   The jump from 1.5 to 6 is the lower mass gap, the hole in the curve from 45 to 130 the upper. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

type Remnant = "alive" | "dwarf" | "neutron" | "hole" | "pulses" | "nothing";

const AGE = 13.8e9;
/** Below this the star has not died yet in the age of the universe. */
const OLDEST = (AGE / 1e10) ** (-1 / 2.5);

/** How long a star of m solar masses lives, years: m^−2.5 for stars like the Sun, levelling
    off at about 2.5 million years for the heaviest. */
export const starLife = (m: number): number => 1e10 * m ** -2.5 + 2.5e6;

/** Straight line through (x0, y0) and (x1, y1). */
const line = (x: number, x0: number, y0: number, x1: number, y1: number) =>
  y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);

/** What is left of a star of m solar masses: its kind and mass (0 for none). */
export function remnantOf(m: number, metalPoor: boolean): { kind: Remnant; mass: number } {
  if (m < OLDEST) return { kind: "alive", mass: 0 };
  if (m < 8) return { kind: "dwarf", mass: Math.min(1.35, 0.109 * m + 0.394) };
  if (m < 20) return { kind: "neutron", mass: 1.25 + 0.025 * (m - 8) };
  if (!metalPoor) return { kind: "hole", mass: Math.min(20, line(m, 20, 6, 51, 20)) };
  if (m < 40) return { kind: "hole", mass: line(m, 20, 6, 40, 35) };
  if (m < 65) return { kind: "hole", mass: line(m, 40, 35, 65, 45) };
  if (m < 130) return { kind: "pulses", mass: 45 };
  if (m < 260) return { kind: "nothing", mass: 0 };
  return { kind: "hole", mass: m / 2 };
}

/** Slider 0–1000 ↔ 0.5–300 solar masses, on a log scale. */
const LOW = 0.5;
const HIGH = 300;
export const birthOf = (s: number): number => LOW * (HIGH / LOW) ** (s / 1000);
export const birthSlider = (m: number): number =>
  Math.round((1000 * Math.log(m / LOW)) / Math.log(HIGH / LOW));

const PRESETS = (): [string, number][] => [
  [tr("Sola", "The Sun"), 1],
  ["Sirius A", 2],
  ["Betelgeuse", 18],
  ["40", 40],
  ["100", 100],
  ["200", 200],
  ["300", 300],
];

function yearsText(y: number): string {
  if (y >= 1e9)
    return tr(`${fmt1.format(y / 1e9)} milliarder år`, `${fmt1.format(y / 1e9)} billion years`);
  return tr(`${fmt1.format(y / 1e6)} millioner år`, `${fmt1.format(y / 1e6)} million years`);
}

// The picture: what is left against the mass at birth, both on log scales.
const W = 320;
const H = 190;
const LEFT = 30;
const RIGHT = 8;
const TOP = 10;
const BOTTOM = 34;
const Y_LOW = 0.3;
const Y_HIGH = 200;
const xOf = (m: number) => LEFT + ((W - LEFT - RIGHT) * Math.log(m / LOW)) / Math.log(HIGH / LOW);
const yOf = (m: number) =>
  H - BOTTOM - ((H - BOTTOM - TOP) * Math.log(m / Y_LOW)) / Math.log(Y_HIGH / Y_LOW);
const X_TICKS = [1, 3, 10, 30, 100, 300];
const Y_TICKS = [1, 10, 100];

/** The curve for one metallicity, in pieces of the same kind. */
function curve(metalPoor: boolean, cls: string): string {
  const pieces: string[] = [];
  let d = "";
  let last: Remnant | null = null;
  for (let s = 0; s <= 1000; s += 2) {
    const m = birthOf(s);
    const r = remnantOf(m, metalPoor);
    const ok = r.mass > 0;
    if (!ok || r.kind !== last) {
      if (d) pieces.push(`<path d="${d}" class="${cls} ${last}"/>`);
      d = "";
    }
    if (ok) d += `${d ? "L" : "M"}${xOf(m).toFixed(1)},${yOf(r.mass).toFixed(1)}`;
    last = r.kind;
  }
  if (d) pieces.push(`<path d="${d}" class="${cls} ${last}"/>`);
  return pieces.join("");
}

export function remnantSvg(m: number, metalPoor: boolean): string {
  const r = remnantOf(m, metalPoor);
  const band = (a: number, b: number, cls: string, label: string) =>
    `<rect x="${xOf(a).toFixed(1)}" y="${TOP}" width="${(xOf(b) - xOf(a)).toFixed(1)}" height="${H - BOTTOM - TOP}" class="${cls}"/><text x="${((xOf(a) + xOf(b)) / 2).toFixed(1)}" y="${H - BOTTOM - 4}" class="rm-band-label">${label}</text>`;
  const gap = (a: number, b: number) =>
    `<rect x="${LEFT}" y="${yOf(b).toFixed(1)}" width="${W - LEFT - RIGHT}" height="${(yOf(a) - yOf(b)).toFixed(1)}" class="rm-gap"/>`;
  const dot =
    r.mass > 0
      ? `<circle cx="${xOf(m).toFixed(1)}" cy="${yOf(r.mass).toFixed(1)}" r="4" class="rm-dot"/>`
      : `<line x1="${xOf(m).toFixed(1)}" y1="${TOP}" x2="${xOf(m).toFixed(1)}" y2="${H - BOTTOM}" class="rm-now"/>`;
  return `<svg class="bh-remnant" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Hva som blir igjen av en stjerne", "What is left of a star")}">
    ${gap(2.5, 5)}${gap(45, 130)}
    ${band(LOW, OLDEST, "rm-alive", tr("lever ennå", "still alive"))}
    ${metalPoor ? band(130, 260, "rm-none", tr("ingenting", "nothing")) : ""}
    ${curve(!metalPoor, "rm-other")}${curve(metalPoor, "rm-line")}
    <line x1="${LEFT}" y1="${H - BOTTOM}" x2="${W - RIGHT}" y2="${H - BOTTOM}" class="rm-axis"/>
    <line x1="${LEFT}" y1="${TOP}" x2="${LEFT}" y2="${H - BOTTOM}" class="rm-axis"/>
    ${X_TICKS.map((t) => `<text x="${xOf(t).toFixed(1)}" y="${H - BOTTOM + 11}" class="rm-tick">${t}</text>`).join("")}
    ${Y_TICKS.map((t) => `<text x="${LEFT - 4}" y="${(yOf(t) + 3).toFixed(1)}" class="rm-tick end">${t}</text>`).join("")}
    <text x="${(LEFT + W - RIGHT) / 2}" y="${H - 6}" class="rm-tick">${tr("massen stjernen fødes med (solmasser)", "mass the star is born with (solar masses)")}</text>
    <text x="${LEFT + 4}" y="${TOP + 9}" class="rm-tick start">${tr("igjen (solmasser)", "left (solar masses)")}</text>
    ${dot}</svg>`;
}

/** The words under the picture. */
export function remnantOut(m: number, metalPoor: boolean): string {
  const r = remnantOf(m, metalPoor);
  const unit = m === 1 ? tr("solmasse", "solar mass") : tr("solmasser", "solar masses");
  const born = tr(`En stjerne på ${fmt1.format(m)} ${unit}`, `A star of ${fmt1.format(m)} ${unit}`);
  const life = yearsText(starLife(m));
  const across = fmt0.format(2 * 2.953 * r.mass);
  const texts: Record<Remnant, string> = {
    alive: tr(
      `${born} lever i ${life}, lenger enn universet er gammelt. Ingen slik stjerne har dødd ennå.`,
      `${born} lives for ${life}, longer than the universe is old. No such star has died yet.`,
    ),
    dwarf: tr(
      `${born} lever i ${life}. Den blåser av seg de ytre lagene og etterlater en hvit dverg på ${fmt2.format(r.mass)} solmasser, omtrent så stor som jorda.`,
      `${born} lives for ${life}. It blows off its outer layers and leaves a white dwarf of ${fmt2.format(r.mass)} solar masses, about the size of the Earth.`,
    ),
    neutron: tr(
      `${born} lever i ${life} og eksploderer som supernova. Kjernen blir en nøytronstjerne på ${fmt2.format(r.mass)} solmasser, rundt 24 km på tvers.`,
      `${born} lives for ${life} and explodes as a supernova. The core becomes a neutron star of ${fmt2.format(r.mass)} solar masses, about 24 km across.`,
    ),
    hole: tr(
      `${born} lever i ${life}. Kjernen faller sammen til et svart hull på ${fmt0.format(r.mass)} solmasser, ${across} km på tvers.`,
      `${born} lives for ${life}. The core collapses into a black hole of ${fmt0.format(r.mass)} solar masses, ${across} km across.`,
    ),
    pulses: tr(
      `${born} lever i ${life}. Kjernen blir så varm at lys blir til par av elektroner og positroner, trykket svikter, og stjernen kaster av seg skall i kraftige pulser før den faller sammen. Hullet blir ikke tyngre enn rundt ${fmt0.format(r.mass)} solmasser.`,
      `${born} lives for ${life}. The core gets so hot that light turns into pairs of electrons and positrons, the pressure gives way, and the star throws off shells in violent pulses before it collapses. The hole gets no heavier than about ${fmt0.format(r.mass)} solar masses.`,
    ),
    nothing: tr(
      `${born} lever i ${life}. Kjernen blir så varm at lys blir til par av elektroner og positroner, og trykket svikter så kraftig at hele stjernen brenner opp på én gang og sprenger seg selv i stykker: en par-ustabil supernova. Ingenting blir igjen.`,
      `${born} lives for ${life}. The core gets so hot that light turns into pairs of electrons and positrons, and the pressure gives way so hard that the whole star burns at once and blows itself apart: a pair-instability supernova. Nothing is left.`,
    ),
  };
  return `<p>${texts[r.kind]}</p>`;
}

/** The box. */
export function remnantHtml(m: number, metalPoor: boolean): string {
  const button = (poor: boolean, label: string) =>
    `<button type="button" class="btn ghost" data-act="remnant-metal" data-poor="${poor}" aria-pressed="${poor === metalPoor}">${label}</button>`;
  return `<div class="kicker spaced">${tr("Fra stjerne til rest", "From star to remnant")}</div>
    <p class="muted">${tr(
      "Hvor tung en stjerne er når den fødes, avgjør hva som blir igjen når den dør. Dra i massen og se når det blir en hvit dverg, en nøytronstjerne, et svart hull, eller ingenting.",
      "How heavy a star is at birth decides what is left when it dies. Drag the mass and see when it becomes a white dwarf, a neutron star, a black hole, or nothing at all.",
    )}</p>
    <label class="roche-slider">${tr("Massen ved fødselen", "Mass at birth")}
      <input type="range" data-remnant min="0" max="1000" value="${birthSlider(m)}"/></label>
    <div class="row life-presets">${PRESETS()
      .map(
        ([name, v]) =>
          `<button type="button" class="btn ghost" data-act="remnant" data-m="${v}">${name}</button>`,
      )
      .join("")}</div>
    <div class="row life-presets">${button(true, tr("Lite metall", "Few metals"))}${button(false, tr("Som sola", "Like the Sun"))}</div>
    <div data-remnant-out>${remnantSvg(m, metalPoor)}${remnantOut(m, metalPoor)}</div>
    <p class="note">${tr(
      "De oransje stripene er massegapene. Spranget fra nøytronstjerne til hull er det nedre, og ingen enkeltstjerne gir hull mellom rundt 45 og 130 solmasser, det øvre. Med lite metall, som i de fleste stjernene bak hullene LIGO hører, blåser lite bort. Med like mye metall som sola blåser vinden bort så mye at ingen hull blir tyngre enn rundt 20. En grov modell for stjerner alene, etter Woosley (2017) og Spera og Mapelli (2017). De fleste store stjerner har en partner, og det endrer mye.",
      "The orange stripes are the mass gaps. The jump from neutron star to hole is the lower one, and no single star leaves a hole between about 45 and 130 solar masses, the upper. With few metals, as in most of the stars behind the holes LIGO hears, little blows away. With as many metals as the Sun the wind blows away so much that no hole gets heavier than about 20. A rough model for stars on their own, after Woosley (2017) and Spera and Mapelli (2017). Most big stars have a partner, and that changes a lot.",
    )}</p>`;
}
