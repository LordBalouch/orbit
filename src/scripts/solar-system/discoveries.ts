/* ORBIT, level 2: the solar system in the order it was found. Before 1610 people knew the Sun,
   the Moon and five wandering stars. Then came the telescope: Galileo's four moons of Jupiter,
   Saturn's moons, Uranus by chance in 1781, Ceres in 1801, Neptune from a sum on paper in 1846,
   Pluto in 1930, and the dwarf planets beyond it in the 2000s. Played back, the page shows only
   what was known in each year.

   Years are those of the first sighting that was recognised as a new body. */

import { LOCALE, tr } from "../shared/language.ts";

interface Find {
  /** The English name, as in the data. */
  name: string;
  /** The year it was found; 0 for those known since antiquity. */
  year: number;
  who: string;
}

export const FINDS: readonly Find[] = [
  { name: "Mercury", year: 0, who: "" },
  { name: "Venus", year: 0, who: "" },
  { name: "Earth", year: 0, who: "" },
  { name: "Moon", year: 0, who: "" },
  { name: "Mars", year: 0, who: "" },
  { name: "Jupiter", year: 0, who: "" },
  { name: "Saturn", year: 0, who: "" },
  { name: "Io", year: 1610, who: "Galileo Galilei" },
  { name: "Europa", year: 1610, who: "Galileo Galilei" },
  { name: "Ganymede", year: 1610, who: "Galileo Galilei" },
  { name: "Callisto", year: 1610, who: "Galileo Galilei" },
  { name: "Titan", year: 1655, who: "Christiaan Huygens" },
  { name: "Iapetus", year: 1671, who: "Giovanni Cassini" },
  { name: "Rhea", year: 1672, who: "Giovanni Cassini" },
  { name: "Tethys", year: 1684, who: "Giovanni Cassini" },
  { name: "Dione", year: 1684, who: "Giovanni Cassini" },
  { name: "Uranus", year: 1781, who: "William Herschel" },
  { name: "Titania", year: 1787, who: "William Herschel" },
  { name: "Oberon", year: 1787, who: "William Herschel" },
  { name: "Mimas", year: 1789, who: "William Herschel" },
  { name: "Enceladus", year: 1789, who: "William Herschel" },
  { name: "Ceres", year: 1801, who: "Giuseppe Piazzi" },
  { name: "Neptune", year: 1846, who: "Johann Galle, Urbain Le Verrier" },
  { name: "Triton", year: 1846, who: "William Lassell" },
  { name: "Ariel", year: 1851, who: "William Lassell" },
  { name: "Umbriel", year: 1851, who: "William Lassell" },
  { name: "Phobos", year: 1877, who: "Asaph Hall" },
  { name: "Deimos", year: 1877, who: "Asaph Hall" },
  { name: "Pluto", year: 1930, who: "Clyde Tombaugh" },
  { name: "Miranda", year: 1948, who: "Gerard Kuiper" },
  { name: "Charon", year: 1978, who: "James Christy" },
  { name: "Haumea", year: 2004, who: "Mike Brown" },
  { name: "Eris", year: 2005, who: "Mike Brown" },
  { name: "Makemake", year: 2005, who: "Mike Brown" },
];

const yearOf = new Map(FINDS.map((f) => [f.name, f.year]));

/** Whether the body named `name` was known in `year` (bodies not in the list always are). */
export const known = (name: string, year: number): boolean => (yearOf.get(name) ?? 0) <= year;

/** The first and last year of the play-back. */
export const PLAY: readonly [number, number] = [1600, 2026];

const nf = new Intl.NumberFormat(LOCALE, { useGrouping: false });

/** The timeline: a tick for each find, the ones found by `year` lit, and a marker at `year`. */
export function timelineSvg(year: number): string {
  const W = 300;
  const H = 46;
  const x = (y: number) => 8 + ((y - PLAY[0]) / (PLAY[1] - PLAY[0])) * (W - 16);
  const ticks = FINDS.filter((f) => f.year)
    .map(
      (f) =>
        `<line class="${f.year <= year ? "on" : ""}" x1="${x(f.year).toFixed(1)}" y1="12" x2="${x(f.year).toFixed(1)}" y2="28"/>`,
    )
    .join("");
  const marks = [1600, 1700, 1800, 1900, 2000]
    .map((y) => `<text x="${x(y).toFixed(1)}" y="42">${y}</text>`)
    .join("");
  const now = Math.min(year, PLAY[1]);
  return `<svg class="finds-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Oppdagelsene på en tidslinje", "The finds on a timeline")}">
    <line class="axis" x1="8" y1="28" x2="${W - 8}" y2="28"/>${ticks}${marks}
    <circle class="now" cx="${x(now).toFixed(1)}" cy="28" r="3.5"/></svg>`;
}

/** The section «Oppdaget i rekkefølge»: the timeline, the year, the latest finds and the
    button. `year` is the play-back year, or null when it is not playing. */
export function findsHtml(year: number | null, name: (en: string) => string): string {
  const y = year ?? PLAY[1];
  const found = FINDS.filter((f) => f.year && f.year <= y);
  const last = found.slice(-4).reverse();
  const count = FINDS.filter((f) => f.year <= y).length;
  const rows = last
    .map((f) => `<li><span>${name(f.name)}</span><small>${f.year} · ${f.who}</small></li>`)
    .join("");
  return `<div class="kicker" style="margin-top:16px">${tr("Oppdaget i rekkefølge", "Found in order")}</div>
    <p>${tr(
      "Før 1610 kjente folk sola, månen og fem vandrestjerner. Så kom kikkerten. Spill av, og siden viser bare det som var kjent hvert år.",
      "Before 1610 people knew the Sun, the Moon and five wandering stars. Then came the telescope. Play it back, and the page shows only what was known each year.",
    )}</p>
    ${timelineSvg(y)}
    ${year === null ? "" : `<p class="finds-year"><b>${nf.format(Math.floor(y))}</b> · ${tr(`${count} kjente kloder og måner`, `${count} known worlds and moons`)}</p>`}
    ${rows && year !== null ? `<ul class="list">${rows}</ul>` : ""}
    <button type="button" class="btn" data-act="finds" aria-pressed="${year !== null}">${year === null ? tr("Spill av oppdagelsene", "Play the finds") : tr("Stopp", "Stop")}</button>
    <p class="note">${tr(
      "Neptun ble funnet med regning: Le Verrier så at Uranus ble dratt ut av kurs og regnet ut hvor den ukjente planeten måtte stå. Galle fant den der samme natt. I dag kjenner vi over en million småplaneter og over 400 måner.",
      "Neptune was found with a sum: Le Verrier saw Uranus being pulled off course and worked out where the unknown planet had to be. Galle found it there the same night. Today we know over a million minor planets and over 400 moons.",
    )}</p>`;
}
