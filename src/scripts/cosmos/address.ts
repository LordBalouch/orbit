/* ORBIT level 5: «Din kosmiske adresse». Where we live, from the Earth out to the observable
   universe, like the address on a letter: how wide each is, what it holds, how many times larger
   than the one inside, and a button to the level where it can be seen. Sizes are rounded:
   the Earth's diameter, Neptune's orbit, the Orion Arm's length, the Milky Way's disc, the Local
   Group, the Virgo Supercluster, Laniakea (Tully and others 2014), the observable universe. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const LY_KM = 9.4607e12;

interface Place {
  name: string;
  /** Diameter, light years. */
  ly: number;
  holds: string;
  /** The zoom of the page that shows it (pages.ts), and a hash; null for this page. */
  zoom: number | null;
  hash?: string;
}

export const PLACES: readonly Place[] = [
  {
    name: tr("Jorda", "The Earth"),
    ly: 12742 / LY_KM,
    holds: tr("8 milliarder mennesker", "8 billion people"),
    zoom: 1,
  },
  {
    name: tr("Solsystemet", "The Solar System"),
    ly: (60 * 1.496e8) / LY_KM,
    holds: tr("1 stjerne, 8 planeter, 400 måner", "1 star, 8 planets, 400 moons"),
    zoom: 2,
  },
  {
    name: tr("Orion-armen", "The Orion Arm"),
    ly: 10000,
    holds: tr(
      "millioner av stjerner, blant dem alle naboene",
      "millions of stars, all our neighbours among them",
    ),
    zoom: 3,
  },
  {
    name: tr("Melkeveien", "The Milky Way"),
    ly: 100000,
    holds: tr("100–400 milliarder stjerner", "100–400 billion stars"),
    zoom: 4,
  },
  {
    name: tr("Den lokale gruppen", "The Local Group"),
    ly: 1e7,
    holds: tr("over 80 galakser, de fleste små", "over 80 galaxies, most of them small"),
    zoom: 4,
  },
  {
    name: tr("Virgo-superhopen", "The Virgo Supercluster"),
    ly: 1.1e8,
    holds: tr("rundt 100 galaksegrupper og -hoper", "about 100 groups and clusters of galaxies"),
    zoom: null,
    hash: "Virgo Cluster",
  },
  {
    name: "Laniakea",
    ly: 5.2e8,
    holds: tr("100 000 galakser", "100,000 galaxies"),
    zoom: null,
  },
  {
    name: tr("Det observerbare universet", "The observable universe"),
    ly: 9.3e10,
    holds: tr("flere hundre milliarder galakser", "several hundred billion galaxies"),
    zoom: 7,
  },
];

/** A size in words: km, light hours or light years. */
export function sizeText(ly: number): string {
  if (ly < 1e-6) return `${fmt.format(ly * LY_KM)} km`;
  if (ly < 0.01) return `${fmt.format(ly * 365.25 * 24)} ${tr("lystimer", "light hours")}`;
  if (ly < 1e6) return `${fmt.format(ly)} ${tr("lysår", "light years")}`;
  if (ly < 1e9) return `${fmt.format(ly / 1e6)} ${tr("millioner lysår", "million light years")}`;
  return `${fmt.format(ly / 1e9)} ${tr("milliarder lysår", "billion light years")}`;
}

/** The box. */
export function addressHtml(): string {
  const lo = Math.log10(PLACES[0].ly);
  const hi = Math.log10(PLACES[PLACES.length - 1].ly);
  const rows = PLACES.map((p, k) => {
    const width = 8 + (92 * (Math.log10(p.ly) - lo)) / (hi - lo);
    const times = k ? `× ${fmt.format(p.ly / PLACES[k - 1].ly)}` : "";
    const go =
      p.zoom !== null
        ? `<button type="button" class="btn ghost" data-act="address" data-zoom="${p.zoom}">${tr("Se", "See")}</button>`
        : p.hash
          ? `<button type="button" class="btn ghost" data-act="address" data-select="${p.hash}">${tr("Se", "See")}</button>`
          : `<span class="muted">${tr("her", "here")}</span>`;
    return `<li><div class="addr-top"><b>${p.name}</b><span class="addr-times">${times}</span>${go}</div>
      <div class="addr-bar"><i style="width:${width.toFixed(1)}%"></i></div>
      <div class="addr-sub">${sizeText(p.ly)} · ${p.holds}</div></li>`;
  }).join("");
  return `<div class="kicker spaced">${tr("Din kosmiske adresse", "Your cosmic address")}</div>
    <p class="muted">${tr(
      "Hvis du skulle skrive adressen din på et brev til en annen galakse:",
      "If you were to write your address on a letter to another galaxy:",
    )}</p>
    <ol class="address">${rows}</ol>
    <p class="note">${tr(
      "Stolpene er logaritmiske: like lange steg betyr like mange ganger større. Fra jorda til kanten av det vi kan se er det nesten 20 tierganger. Laniakea betyr «umålelig himmel» på hawaiisk, og grensen er funnet fra hvordan galaksene strømmer.",
      "The bars are logarithmic: equal steps mean equally many times larger. From the Earth to the edge of what we can see there are almost 20 factors of ten. Laniakea means «immeasurable heaven» in Hawaiian, and its border is found from how the galaxies flow.",
    )}</p>`;
}
