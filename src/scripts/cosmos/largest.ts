/* ORBIT level 5: «Det største vi vet om». The largest structures found, by their longest
   length, in billions of light years, against a rough limit: beyond about 1.2 billion light
   years (370 Mpc) the universe should look the same everywhere (Yadav, Bagla and Khandai 2010).
   Some of the largest are past that limit, and whether they are real or chance patterns in the
   data is still argued; that is the debate over the cosmological principle. The sizes are as
   their finders gave them, rounded. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
/** Where the universe should look smooth, billions of light years. */
export const SMOOTH = 1.2;

interface Giant {
  no: string;
  en: string;
  /** billions of light years */
  size: number;
  year: number;
  aboutNo: string;
  aboutEn: string;
}

export const GIANTS: readonly Giant[] = [
  {
    no: "Den store muren (CfA2)",
    en: "The Great Wall (CfA2)",
    size: 0.5,
    year: 1989,
    aboutNo:
      "Geller og Huchra: et lag av galakser bak Comahopen, 500 millioner lysår langt og bare 15 millioner tykt.",
    aboutEn:
      "Geller and Huchra: a sheet of galaxies behind the Coma Cluster, 500 million light years long and only 15 million thick.",
  },
  {
    no: "Laniakea",
    en: "Laniakea",
    size: 0.52,
    year: 2014,
    aboutNo:
      "Superhopen vår, funnet fra hvordan galaksene beveger seg. Den er ikke bundet og vil gå i oppløsning.",
    aboutEn:
      "Our supercluster, found from how the galaxies move. It is not bound and will come apart.",
  },
  {
    no: "Den store ringen",
    en: "The Big Ring",
    size: 1.3,
    year: 2024,
    aboutNo:
      "Alexia Lopez: en nesten perfekt ring av galakser, 1,3 milliarder lysår på tvers, sett gjennom gass som skygger for kvasarer bak.",
    aboutEn:
      "Alexia Lopez: a nearly perfect ring of galaxies 1.3 billion light years across, seen through gas that shades quasars behind it.",
  },
  {
    no: "Sloans store mur",
    en: "The Sloan Great Wall",
    size: 1.37,
    year: 2003,
    aboutNo:
      "Gott mfl. i Sloan-kartet: en vegg av superhoper, i flere år den største kjente strukturen.",
    aboutEn:
      "Gott et al. in the Sloan map: a wall of superclusters, for some years the largest structure known.",
  },
  {
    no: "Quipu",
    en: "Quipu",
    size: 1.4,
    year: 2025,
    aboutNo:
      "Böhringer mfl. fra røntgenhoper: en lang tråd med sidegrener, oppkalt etter knutesnorene til inkaene.",
    aboutEn:
      "Böhringer et al. from X-ray clusters: a long thread with side branches, named after the knotted cords of the Inca.",
  },
  {
    no: "Den kjempestore buen",
    en: "The Giant Arc",
    size: 3.3,
    year: 2021,
    aboutNo:
      "Også Alexia Lopez: en bue av galakser 9 milliarder lysår unna, nær Den store ringen på himmelen.",
    aboutEn:
      "Also Alexia Lopez: an arc of galaxies 9 billion light years away, near the Big Ring in the sky.",
  },
  {
    no: "Huge-LQG",
    en: "The Huge-LQG",
    size: 4,
    year: 2012,
    aboutNo:
      "Clowes mfl.: 73 kvasarer i en gruppe. Andre har regnet på det og ment at mønsteret kan være tilfeldig.",
    aboutEn:
      "Clowes et al.: 73 quasars in one group. Others have worked on it and argued the pattern could be chance.",
  },
  {
    no: "Herkules–Nordkronen-muren",
    en: "The Hercules–Corona Borealis Great Wall",
    size: 10,
    year: 2013,
    aboutNo:
      "Horváth mfl. fra gammaglimt: en klump av glimt som kan bety en struktur på 10 milliarder lysår. Bare et titall glimt, så den er svært omstridt.",
    aboutEn:
      "Horváth et al. from gamma-ray bursts: a clump of bursts that may mean a structure 10 billion light years long. Only a dozen or so bursts, so it is much disputed.",
  },
];

const W = 300;
const MAX = 10;
const barX = (v: number) => 4 + (v / MAX) * (W - 8);

function picture(k: number): string {
  const bars = GIANTS.map((g, i) => {
    const y = 8 + i * 20;
    const inside = g.size > 6;
    return `<g data-act="largest" data-k="${i}" class="lg-row${i === k ? " on" : ""}"><rect class="lg-hit" x="0" y="${y - 3}" width="${W}" height="20"/><rect class="${g.size > SMOOTH ? "lg-bar past" : "lg-bar"}" x="4" y="${y}" width="${(barX(g.size) - 4).toFixed(1)}" height="12"/><text class="${inside ? "lg-name in" : "lg-name"}" x="${(inside ? barX(g.size) - 4 : barX(g.size) + 4).toFixed(1)}" y="${y + 10}" text-anchor="${inside ? "end" : "start"}">${tr(g.no, g.en)}</text></g>`;
  }).join("");
  const lineX = barX(SMOOTH).toFixed(1);
  const bottom = 8 + GIANTS.length * 20;
  return `<svg class="lg-pic" viewBox="0 0 ${W} ${bottom + 26}" role="img" aria-label="${tr("De største strukturene", "The largest structures")}">
    ${bars}
    <line class="lg-limit" x1="${lineX}" x2="${lineX}" y1="2" y2="${bottom}"/>
    <text class="lg-axis" x="${(Number(lineX) + 4).toFixed(1)}" y="${bottom + 12}">${tr("grensen for jevnhet", "the limit of smoothness")}</text>
    <text class="lg-axis" x="${W - 4}" y="${bottom + 24}" text-anchor="end">${tr("10 milliarder lysår", "10 billion light years")}</text>
    <text class="lg-axis" x="4" y="${bottom + 24}">0</text>
  </svg>`;
}

/** The live part. */
export function largestOut(k: number): string {
  const g = GIANTS[k];
  return `${picture(k)}
    <p><b>${tr(g.no, g.en)}</b> (${g.year}) · ${fmt1.format(g.size)} ${tr("milliarder lysår", "billion light years")}${
      g.size > SMOOTH
        ? tr(
            `, ${fmt1.format(g.size / SMOOTH)} ganger grensen.`,
            `, ${fmt1.format(g.size / SMOOTH)} times the limit.`,
          )
        : "."
    } ${tr(g.aboutNo, g.aboutEn)}</p>`;
}

/** The box. */
export function largestHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Det største vi vet om", "The largest things we know of")}</div>
    <p class="muted">${tr(
      "På stor nok skala skal universet se likt ut overalt: det kosmologiske prinsippet. Grensen er anslått til rundt 1,2 milliarder lysår. Likevel er det funnet ting som er større. Er de ekte, eller tilfeldige mønstre? Trykk på en stolpe.",
      "On a large enough scale the universe should look the same everywhere: the cosmological principle. The limit is put at about 1.2 billion light years. Even so, things larger have been found. Are they real, or chance patterns? Tap a bar.",
    )}</p>
    <div data-largest-out>${largestOut(k)}</div>
    <p class="note">${tr(
      "Lengdene er som de som fant dem oppga, avrundet. Grensen er fra Yadav, Bagla og Khandai 2010 (370 Mpc). Til sammenligning er det observerbare universet 93 milliarder lysår på tvers.",
      "The lengths are as their finders gave them, rounded. The limit is from Yadav, Bagla and Khandai 2010 (370 Mpc). For comparison, the observable universe is 93 billion light years across.",
    )}</p>`;
}
