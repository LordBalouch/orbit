/* ORBIT level 4: «Synlig mot infrarødt». The same galaxy in different light, with NASA's own
   pictures (public domain, fetched from the NASA Image and Video Library). The Whirlpool in four
   panels from visible light to 24 microns (PIA23128, Spitzer SINGS), with a slider that lights
   one panel at a time, and M82 in X-rays, visible and infrared light at once (PIA08093). */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

type Two = [string, string];
const ASSETS = "https://images-assets.nasa.gov/image";
const imageOf = (id: string): string => `${ASSETS}/${id}/${id}~medium.jpg`;
const pageOf = (id: string): string => `https://images.nasa.gov/details/${id}`;

/** The wavelength where a body at this temperature shines the most, Wien's law (microns, kelvin). */
export const wienKelvin = (microns: number): number => 2898 / microns;

interface Panel {
  name: Two;
  /** The wavelengths in the panel, in microns. */
  microns: number[];
  about: Two;
}

export const PANELS: Panel[] = [
  {
    name: ["Synlig lys", "Visible light"],
    microns: [0.4, 0.7],
    about: [
      "Slik øyet ville sett den, gjennom teleskopet på Kitt Peak i Arizona. Mørke årer av støv skjuler deler av spiralarmene.",
      "As the eye would see it, through the telescope on Kitt Peak in Arizona. Dark veins of dust hide parts of the spiral arms.",
    ],
  },
  {
    name: ["Synlig pluss infrarødt", "Visible plus infrared"],
    microns: [0.4, 0.7, 3.6, 8],
    about: [
      "Spitzers infrarøde lys er lagt oppå i rødt. De mørke støvårene begynner å lyse: infrarøde bølger er lengre enn støvkornene og slipper gjennom, og støvet selv gløder.",
      "Spitzer's infrared light is laid on top in red. The dark dust veins start to glow: infrared waves are longer than the dust grains and get through, and the dust itself glows.",
    ],
  },
  {
    name: ["Bare infrarødt", "Infrared only"],
    microns: [3.6, 4.5, 8],
    about: [
      "3,6 mikrometer i blått, 4,5 i grønt og 8 i rødt. Lyset fra milliarder av stjerner blir en blå dis. Det røde er karbonstøv som stjernene lyser opp.",
      "3.6 microns in blue, 4.5 in green and 8 in red. The light of billions of stars becomes a blue haze. The red is carbon dust lit up by the stars.",
    ],
  },
  {
    name: ["Varmt støv", "Warm dust"],
    microns: [3.6, 4.5, 8, 24],
    about: [
      `Nå med 24 mikrometer i rødt. Støv som lyser sterkest der, er rundt ${Math.round(wienKelvin(24))} kelvin (Wiens lov), varmet opp av nyfødte stjerner. De lyse flekkene er stjernefabrikker.`,
      `Now with 24 microns in red. Dust that shines brightest there is about ${Math.round(wienKelvin(24))} kelvin (Wien's law), heated by newborn stars. The bright spots are star factories.`,
    ],
  },
];

/** The ruler runs from 0.1 to 100 microns on a log scale; x of a wavelength on it, 0–1. */
export const rulerX = (microns: number): number =>
  Math.min(1, Math.max(0, (Math.log10(microns) + 1) / 3));

/** The eye sees from 0.38 to 0.75 microns. */
export const eyeSees = (microns: number): boolean => microns >= 0.38 && microns <= 0.75;

function rulerSvg(p: Panel): string {
  const W = 300;
  const H = 62;
  const L = 22;
  const R = W - 24;
  const x = (um: number): number => L + rulerX(um) * (R - L);
  const y = 26;
  const ticks = [0.1, 1, 10, 100]
    .map(
      (um) =>
        `<line x1="${x(um)}" x2="${x(um)}" y1="${y - 4}" y2="${y + 4}" class="ir-axis"/><text x="${x(um)}" y="${y + 16}" text-anchor="middle" class="rc-tick">${fmt.format(um)} µm</text>`,
    )
    .join("");
  const marks = p.microns
    .map(
      (um) =>
        `<circle cx="${x(um)}" cy="${y}" r="4.5" class="${eyeSees(um) ? "ir-mark eye" : "ir-mark"}"/>`,
    )
    .join("");
  return `<svg class="ir-ruler" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Bølgelengdene i panelet", "The wavelengths in the panel")}">
    <defs><linearGradient id="ir-rainbow"><stop offset="0" stop-color="#7c3aed"/><stop offset="0.3" stop-color="#2563eb"/><stop offset="0.5" stop-color="#22c55e"/><stop offset="0.75" stop-color="#facc15"/><stop offset="1" stop-color="#dc2626"/></linearGradient></defs>
    <rect x="${x(0.38)}" y="${y - 7}" width="${x(0.75) - x(0.38)}" height="14" fill="url(#ir-rainbow)"/>
    <line x1="${L}" x2="${R}" y1="${y}" y2="${y}" class="ir-axis"/>${ticks}${marks}
    <text x="${x(0.53)}" y="${y - 11}" text-anchor="middle" class="rc-tick">${tr("øyet", "the eye")}</text>
    <text x="${x(15)}" y="${y - 11}" text-anchor="middle" class="rc-tick">${tr("infrarødt", "infrared")}</text>
    <text x="${x(0.16)}" y="${y - 11}" text-anchor="middle" class="rc-tick">UV</text></svg>`;
}

/** The part that changes with the slider. */
export function irOut(k: number): string {
  const p = PANELS[k];
  return `<div class="ir-name">${String.fromCharCode(97 + k)}. ${tr(p.name[0], p.name[1])} · ${p.microns.map((um) => fmt.format(um)).join(" · ")} µm</div>${rulerSvg(p)}
    <p class="note">${tr(p.about[0], p.about[1])}</p>`;
}

function whirlpool(k: number): string {
  const dims = PANELS.map(
    (_, j) => `<span class="${j === k ? "ir-dim on" : "ir-dim"}" data-ir-dim="${j}"></span>`,
  ).join("");
  return `<div class="ir-strip"><img src="${imageOf("PIA23128")}" alt="${tr("Virvelgalaksen i fire slags lys, fra synlig til infrarødt", "The Whirlpool galaxy in four kinds of light, from visible to infrared")}" loading="lazy">${dims}</div>
    <label class="roche-slider"><span>${tr("Fra synlig til infrarødt", "From visible to infrared")}</span><input type="range" min="0" max="3" step="1" value="${k}" data-ir/></label>
    <div data-ir-out>${irOut(k)}</div>
    <p class="note">${tr("Virvelgalaksen (M51), 23 millioner lysår unna. Bilde", "The Whirlpool galaxy (M51), 23 million light-years away. Picture")}: <a href="${pageOf("PIA23128")}" target="_blank" rel="noopener">NASA/JPL-Caltech, PIA23128</a></p>`;
}

const M82_KEY: [string, Two][] = [
  [
    "#60a5fa",
    [
      "Blått: røntgen fra Chandra, gass på millioner av grader",
      "Blue: X-rays from Chandra, gas at millions of degrees",
    ],
  ],
  ["#ef4444", ["Rødt: infrarødt fra Spitzer, støv", "Red: infrared from Spitzer, dust"]],
  ["#fb923c", ["Oransje: hydrogen sett av Hubble", "Orange: hydrogen seen by Hubble"]],
  [
    "#a3e635",
    [
      "Gulgrønt: synlig lys fra Hubble, stjernene",
      "Yellow-green: visible light from Hubble, the stars",
    ],
  ],
];

function m82(): string {
  return `<div class="ir-strip"><img src="${imageOf("PIA08093")}" alt="${tr("M82 i røntgen, synlig og infrarødt lys", "M82 in X-ray, visible and infrared light")}" loading="lazy"></div>
    <ul class="ir-key">${M82_KEY.map(([c, t]) => `<li><span style="background:${c}"></span>${tr(t[0], t[1])}</li>`).join("")}</ul>
    <p class="note">${tr(
      "Sigargalaksen M82, 12 millioner lysår unna, lager stjerner mange ganger raskere enn Melkeveien. Supernovaene blåser gass og støv ut over og under skiven. I synlig lys ser du bare den lille sigaren i midten.",
      "The Cigar galaxy M82, 12 million light-years away, makes stars many times faster than the Milky Way. The supernovae blow gas and dust out above and below the disk. In visible light you only see the little cigar in the middle.",
    )} ${tr("Bilde", "Picture")}: <a href="${pageOf("PIA08093")}" target="_blank" rel="noopener">NASA/JPL-Caltech/STScI/CXC, PIA08093</a></p>`;
}

/** The galaxy part, swapped by the buttons. */
export const irView = (galaxy: number, k: number): string => (galaxy === 0 ? whirlpool(k) : m82());

/** The box. */
export function irHtml(galaxy: number, k: number): string {
  const names: Two[] = [
    ["Virvelgalaksen", "The Whirlpool"],
    ["M82", "M82"],
  ];
  return `<div class="kicker spaced">${tr("Synlig mot infrarødt", "Visible against infrared")}</div>
    <p class="muted">${tr(
      "Øyet ser bare en smal stripe av lyset. Teleskoper i rommet ser infrarødt, som går gjennom støv, og røntgen fra den heteste gassen. Samme galakse kan se helt forskjellig ut.",
      "The eye sees only a narrow strip of the light. Telescopes in space see infrared, which goes through dust, and X-rays from the hottest gas. The same galaxy can look completely different.",
    )}</p>
    <div class="row life-presets">${names.map((n, j) => `<button type="button" class="btn ghost" data-act="ir" data-k="${j}" aria-pressed="${j === galaxy}">${tr(n[0], n[1])}</button>`).join("")}</div>
    <div data-ir-view>${irView(galaxy, k)}</div>`;
}
