/* ORBIT level 4: «Melkeveiens vekt». We cannot weigh the Milky Way from outside, so we watch how
   things move in its pull. Each method sees a different part and makes different guesses, so the
   answers spread over a factor of ten. Total masses in trillions of suns, rounded, with their
   ranges: the rotation curve from Gaia DR3 (Jiao et al. 2023), globular clusters with Gaia
   (Watkins et al. 2019), the fastest stars that have not escaped (Deason et al. 2019), and the
   satellites' motions (Callingham et al. 2019). Stars and gas together are about 0.06. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
type Two = [string, string];

/** The stars and gas, trillions of suns. */
export const SEEN = 0.06;

interface Method {
  name: Two;
  /** Best value and range, trillions of suns. */
  mass: number;
  low: number;
  high: number;
  source: string;
  about: Two;
}

export const METHODS: Method[] = [
  {
    name: ["Rotasjonskurven", "The rotation curve"],
    mass: 0.21,
    low: 0.19,
    high: 0.45,
    source: "Jiao mfl. 2023",
    about: [
      "Gaia målte at farten rundt sentrum faller litt utenfor Sola. Tatt rett på ordet blir Melkeveien lett. Men kurven går bare ut til rundt 90 000 lysår, og haloen er mye større.",
      "Gaia measured that the speed round the centre drops a little outside the Sun. Taken at face value, the Milky Way comes out light. But the curve only reaches about 90,000 light-years, and the halo is much bigger.",
    ],
  },
  {
    name: ["Kulehopene", "The globular clusters"],
    mass: 1.54,
    low: 1.1,
    high: 2.29,
    source: "Watkins mfl. 2019",
    about: [
      "Gaia og Hubble målte hvordan 34 kulehoper beveger seg, ut til 130 000 lysår. Jo fortere de går, jo mer masse holder dem.",
      "Gaia and Hubble measured how 34 globular clusters move, out to 130,000 light-years. The faster they go, the more mass holds them.",
    ],
  },
  {
    name: ["De raskeste stjernene", "The fastest stars"],
    mass: 1.0,
    low: 0.76,
    high: 1.31,
    source: "Deason mfl. 2019",
    about: [
      "Stjerner som går fortere enn unnslipningsfarten, forsvinner. Den raskeste som fortsatt er her, viser hvor sterkt Melkeveien holder.",
      "Stars faster than the escape speed leave. The fastest one still here shows how hard the Milky Way holds on.",
    ],
  },
  {
    name: ["Følgegalaksene", "The satellites"],
    mass: 1.17,
    low: 1.02,
    high: 1.38,
    source: "Callingham mfl. 2019",
    about: [
      "Banene til de små galaksene rundt oss, sammenlignet med galakser i datamodeller.",
      "The orbits of the small galaxies round us, compared with galaxies in computer models.",
    ],
  },
];

/** Where a mass lands on the log axis, 0–1, from 0.03 to 3 trillion suns. */
export const axisAt = (m: number): number => (Math.log10(m) + 1.5) / 2;

function barsSvg(k: number): string {
  const W = 300;
  const L = 8;
  const R = W - 8;
  const row = 24;
  const H = (METHODS.length + 1) * row + 26;
  const x = (m: number) => L + axisAt(m) * (R - L);
  const rows = METHODS.map((m, j) => {
    const y = 14 + j * row;
    return `<line x1="${x(m.low)}" x2="${x(m.high)}" y1="${y}" y2="${y}" class="${j === k ? "mw-range lit" : "mw-range"}"/>
      <circle cx="${x(m.mass)}" cy="${y}" r="4.5" class="${j === k ? "mw-dot lit" : "mw-dot"}"/>
      <text x="${x(m.low) - 6}" y="${y + 4}" text-anchor="end" class="rc-tick">${tr(m.name[0], m.name[1])}</text>`;
  }).join("");
  const ys = 14 + METHODS.length * row;
  const seen = `<rect x="${x(SEEN) - 4}" y="${ys - 4}" width="8" height="8" class="mw-seen"/><text x="${x(SEEN) + 8}" y="${ys + 4}" class="rc-tick">${tr("stjerner og gass", "stars and gas")}</text>`;
  const ticks = [0.03, 0.1, 0.3, 1, 3]
    .map(
      (m) =>
        `<text x="${x(m)}" y="${H - 4}" text-anchor="${m === 0.03 ? "start" : m === 3 ? "end" : "middle"}" class="rc-tick">${fmt.format(m)}</text>`,
    )
    .join("");
  return `<svg class="mw-bars" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Anslag for Melkeveiens masse", "Estimates of the Milky Way's mass")}">
    ${rows}${seen}${ticks}</svg>`;
}

/** The part that changes with the buttons. */
export function massOut(k: number): string {
  const m = METHODS[k];
  return `${barsSvg(k)}<p class="note muted">${tr("billioner soler, logaritmisk", "trillion suns, logarithmic")}</p>
    <table class="travel"><tr><td>${tr(m.name[0], m.name[1])}</td><td>${tr(`${fmt.format(m.mass)} billioner soler`, `${fmt.format(m.mass)} trillion suns`)}</td></tr>
    <tr><td>${tr("Mørk materie i så fall", "Dark matter, then")}</td><td>${Math.round(((m.mass - SEEN) / m.mass) * 100)} %</td></tr></table>
    <p class="note">${tr(m.about[0], m.about[1])} <span class="muted">(${m.source})</span></p>`;
}

/** The box. */
export function massHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Melkeveiens vekt", "The Milky Way's weight")}</div>
    <p class="muted">${tr(
      "Vi kan ikke veie Melkeveien utenfra, så vi ser på hvordan ting beveger seg i tyngden dens. Ulike metoder ser ulike deler, og svarene spriker med en faktor ti.",
      "We cannot weigh the Milky Way from outside, so we watch how things move in its pull. Different methods see different parts, and the answers spread over a factor of ten.",
    )}</p>
    <div class="row life-presets">${METHODS.map((m, j) => `<button type="button" class="btn ghost" data-act="mw-mass" data-k="${j}" aria-pressed="${j === k}">${tr(m.name[0], m.name[1])}</button>`).join("")}</div>
    <div data-mw-mass-out>${massOut(k)}</div>
    <p class="note">${tr(
      "Det betyr mye: er Melkeveien lett, er Andromeda den klart tyngste i Lokalgruppen, og Den store magellanske sky veier en stor del av oss.",
      "It matters: if the Milky Way is light, Andromeda is clearly the heaviest in the Local Group, and the Large Magellanic Cloud weighs a big share of us.",
    )}</p>`;
}
