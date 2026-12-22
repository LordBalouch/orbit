/* ORBIT, level 3: the neighbours in the order we found them. From Halley noticing that stars
   move, through the first distances, the faint and small neighbours, to the brown dwarfs and
   planets of the last thirty years. Each points at a star (by its proper name, or for 61 Cygni
   by where it is) or a planetary system, when it is in the data. */

import { tr } from "../shared/language.ts";

/** Where an event points: a named star, a star at a place (RA and Dec in degrees, parsecs), or a
    planetary system by its name in the archive. */
type Target =
  | { star: string }
  | { ra: number; dec: number; pc: number }
  | { system: string }
  | null;

const EVENTS: readonly { year: number; label: string; no: string; en: string; target: Target }[] = [
  {
    year: 1718,
    label: "Arcturus",
    no: "Edmond Halley ser at Arcturus, Sirius og Aldebaran har flyttet seg siden oldtiden: stjernene står ikke stille.",
    en: "Edmond Halley sees that Arcturus, Sirius and Aldebaran have moved since ancient times: the stars do not stand still.",
    target: { star: "Arcturus" },
  },
  {
    year: 1838,
    label: "61 Cygni",
    no: "Friedrich Bessel måler den første avstanden til en stjerne, 61 Cygni, med parallaksen.",
    en: "Friedrich Bessel measures the first distance to a star, 61 Cygni, by its parallax.",
    target: { ra: 316.7248, dec: 38.7494, pc: 3.49 },
  },
  {
    year: 1839,
    label: "Alpha Centauri",
    no: "Thomas Henderson gir ut avstanden til Alpha Centauri, det nærmeste systemet.",
    en: "Thomas Henderson publishes the distance to Alpha Centauri, the nearest system.",
    target: { star: "Rigil Kentaurus" },
  },
  {
    year: 1862,
    label: "Sirius B",
    no: "Alvan Graham Clark ser følgesvennen til Sirius, Sirius B, senere en av de første kjente hvite dvergene.",
    en: "Alvan Graham Clark sees the companion of Sirius, Sirius B, later one of the first known white dwarfs.",
    target: { star: "Sirius" },
  },
  {
    year: 1915,
    label: "Proxima Centauri",
    no: "Robert Innes finner Proxima Centauri, den nærmeste stjernen av alle, for svak til å ses med øyet.",
    en: "Robert Innes finds Proxima Centauri, the nearest star of all, too faint to see with the eye.",
    target: { star: "Proxima Centauri" },
  },
  {
    year: 1916,
    label: "Barnard's Star",
    no: "Edward Barnard finner stjernen som flytter seg raskest over himmelen.",
    en: "Edward Barnard finds the star that moves fastest across the sky.",
    target: { star: "Barnard's Star" },
  },
  {
    year: 1995,
    label: "Gliese 229 B",
    no: "Den første sikre brune dvergen, Gliese 229 B: for liten til å bli en stjerne.",
    en: "The first certain brown dwarf, Gliese 229 B: too small to become a star.",
    target: { system: "GJ 229" },
  },
  {
    year: 1995,
    label: "51 Pegasi b",
    no: "Michel Mayor og Didier Queloz finner den første planeten rundt en sollik stjerne.",
    en: "Michel Mayor and Didier Queloz find the first planet round a Sun-like star.",
    target: { system: "51 Peg" },
  },
  {
    year: 1997,
    label: "Hipparcos",
    no: "Hipparcos-katalogen gir avstanden til rundt 118 000 stjerner.",
    en: "The Hipparcos catalogue gives the distances to about 118,000 stars.",
    target: null,
  },
  {
    year: 2013,
    label: "Luhman 16",
    no: "Kevin Luhman finner et par brune dverger bare 6,5 lysår unna, det tredje nærmeste systemet.",
    en: "Kevin Luhman finds a pair of brown dwarfs only 6.5 light years away, the third nearest system.",
    target: { system: "Luhman 16 A" },
  },
  {
    year: 2016,
    label: "Proxima b",
    no: "En planet rundt Proxima Centauri, i den beboelige sonen.",
    en: "A planet round Proxima Centauri, in the habitable zone.",
    target: { system: "Proxima Cen" },
  },
  {
    year: 2017,
    label: "TRAPPIST-1",
    no: "Sju jordstore planeter rundt den lille stjernen TRAPPIST-1.",
    en: "Seven Earth-sized planets round the small star TRAPPIST-1.",
    target: { system: "TRAPPIST-1" },
  },
  {
    year: 2022,
    label: "Gaia DR3",
    no: "Gaia gir ut posisjon og fart for nesten to milliarder stjerner. Det er dataene på dette nivået.",
    en: "Gaia releases positions and motions for nearly two billion stars. That is the data on this level.",
    target: null,
  },
];

/** The section; `pick` turns an event into a data-pick value, or null if it is not in the data. */
export function discoveredHtml(pick: (target: Target) => string | null): string {
  return `<div class="kicker spaced">${tr("Naboene i den rekkefølgen vi fant dem", "The neighbours in the order we found them")}</div>
    <ul class="found-line">${EVENTS.map((e) => {
      const p = pick(e.target);
      const name = p
        ? `<button type="button" class="found-pick" data-pick="${p}">${e.label}</button>`
        : `<b>${e.label}</b>`;
      return `<li><span class="mono">${e.year}</span><div>${name}<br>${tr(e.no, e.en)}</div></li>`;
    }).join("")}</ul>`;
}
