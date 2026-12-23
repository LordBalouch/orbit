/* ORBIT level 4: «Galaksene i den rekkefølgen vi fant dem». Each nearby galaxy gets the year of
   the catalogue that named it: Messier 1781, the NGC 1888, the IC 1908, and on to the dwarfs
   found by the Sloan survey and radio surveys after 2005. Many were seen before their catalogue
   came out, so the year is a latest date, not the day of discovery. The Milky Way has always
   been there, al-Sufi described Andromeda and the Large Magellanic Cloud in 964, and Magellan's
   crew brought the Small one to Europe in 1519. A slider hides the galaxies not yet found. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
type Two = [string, string];

export const FOUND_FIRST = 900;
export const FOUND_LAST = 2025;

// Whole names first, then catalogue prefixes.
const NAMED: Record<string, number> = {
  "Milky Way": -Infinity,
  MESSIER031: 964,
  LMC: 964,
  SMC: 1519,
  WLM: 1909,
  Sculptor: 1937,
  Fornax: 1938,
  LeoI: 1950,
  LeoII: 1950,
  Draco: 1954,
  UMin: 1954,
  LeoA: 1959,
  SexA: 1959,
  SexB: 1959,
  Pegasus: 1959,
  Phoenix: 1976,
  Carina: 1977,
  "Sag dIr": 1977,
  "LGS 3": 1978,
  SexDSph: 1990,
  Tucana: 1990,
  "Sag dSph": 1994,
  Antlia: 1997,
  Cetus: 1999,
  Willman1: 2005,
  "UMa I": 2005,
  "UMa II": 2006,
  BootesI: 2006,
  CVnI: 2006,
  LeoT: 2006,
  BootesII: 2007,
  CVnII: 2007,
  ComaI: 2007,
  Hercules: 2007,
  LeoIV: 2007,
  BootesIII: 2008,
  LeoV: 2008,
  PiscesII: 2010,
  LeoP: 2013,
  "And I": 1972,
  "And II": 1972,
  "And III": 1972,
};

const PREFIX: [RegExp, number][] = [
  [/^MESSIER/, 1781],
  [/^NGC/, 1888],
  [/^IC/, 1908],
  [/^Holm/, 1950],
  [/^DDO/, 1959],
  [/^CGCG/, 1961],
  [/^MCG/, 1962],
  [/^(KDG|Maffei)/, 1968],
  [/^UGCA/, 1974],
  [/^UGC/, 1973],
  [/^(CIRCINUS|MRK)/, 1977],
  [/^(ESO|BK)/, 1982],
  [/^KUG/, 1984],
  [/^VCC/, 1985],
  [/^AM/, 1987],
  [/^PGC/, 1989],
  [/^LSBC/, 1992],
  [/^Dw/, 1994],
  [/^MB/, 1995],
  [/^Segue/, 2007],
  [/^And /, 2008],
  [/^HIZSS/, 2003],
  [/^HIPASS/, 2004],
  [/^(AGC|HIDEEP|HIJASS)/, 2005],
  [/^(LeG|d\d)/, 2009],
  [/^LV /, 2013],
  [/^\[[A-Z]+(\d{4})\]/, 0],
];

/** The year of the catalogue that named a galaxy. */
export function foundYear(catalogue: string): number {
  const named = NAMED[catalogue];
  if (named !== undefined) return named;
  for (const [re, year] of PREFIX) {
    const m = re.exec(catalogue);
    if (m) return year || Number(m[1]);
  }
  return 2000; // the many small catalogues of dwarfs round the turn of the century
}

const MILESTONES: { year: number; text: Two }[] = [
  {
    year: 964,
    text: [
      "Al-Sufi beskriver Andromeda som «en liten sky» og Den store magellanske sky som «den hvite oksen» i Boken om fiksstjernene.",
      "Al-Sufi describes Andromeda as «a little cloud» and the Large Magellanic Cloud as «the white ox» in the Book of Fixed Stars.",
    ],
  },
  {
    year: 1519,
    text: [
      "Magellans mannskap ser begge skyene fra sørhavet. De har vært kjent for folk på den sørlige halvkula mye lenger.",
      "Magellan's crew see both clouds from the southern seas. People in the southern hemisphere had known them much longer.",
    ],
  },
  {
    year: 1781,
    text: [
      "Messier lager en liste over tåker som ikke er kometer, så kometjegere ikke skal la seg lure. Seks av dem er her.",
      "Messier makes a list of nebulae that are not comets, so comet hunters will not be fooled. Six of them are here.",
    ],
  },
  {
    year: 1888,
    text: [
      "NGC, Dreyers store katalog, mye fra William, Caroline og John Herschel. Ingen vet ennå at mange av tåkene er galakser.",
      "The NGC, Dreyer's great catalogue, much from William, Caroline and John Herschel. Nobody knows yet that many of the nebulae are galaxies.",
    ],
  },
  {
    year: 1908,
    text: [
      "Tilleggskatalogen IC. Fotografiske plater ser svakere ting enn øyet.",
      "The supplement, the IC. Photographic plates see fainter things than the eye.",
    ],
  },
  {
    year: 1937,
    text: [
      "Shapley finner Sculptor og Fornax: de første dverggalaksene rundt Melkeveien.",
      "Shapley finds Sculptor and Fornax: the first dwarf galaxies round the Milky Way.",
    ],
  },
  {
    year: 1959,
    text: [
      "Van den Bergh går gjennom Palomar-platene og finner hundre dverggalakser (DDO).",
      "Van den Bergh goes through the Palomar plates and finds a hundred dwarf galaxies (DDO).",
    ],
  },
  {
    year: 1973,
    text: [
      "UGC og så ESO-Uppsala i 1982: hele himmelen, nord og sør, galakse for galakse.",
      "The UGC and then ESO-Uppsala in 1982: the whole sky, north and south, galaxy by galaxy.",
    ],
  },
  {
    year: 1994,
    text: [
      "Skytten-dvergen, gjemt bak Melkeveiens sentrum, og Dwingeloo 1, gjemt bak støvet og funnet med radio.",
      "The Sagittarius Dwarf, hidden behind the Milky Way's centre, and Dwingeloo 1, hidden behind the dust and found with radio.",
    ],
  },
  {
    year: 2000,
    text: [
      "Karachentseva og Karachentsev leter gjennom plater av hele himmelen og finner hundrevis av svake dverger.",
      "Karachentseva and Karachentsev search plates of the whole sky and find hundreds of faint dwarfs.",
    ],
  },
  {
    year: 2005,
    text: [
      "Sloan-kartleggingen finner dverger så svake at de bare er en klump av noen hundre stjerner. Radioteleskoper finner galakser som er nesten bare gass.",
      "The Sloan survey finds dwarfs so faint that they are just a clump of a few hundred stars. Radio telescopes find galaxies that are almost only gas.",
    ],
  },
];

/** The part that changes with the slider. */
export function foundOut(year: number, count: number, total: number): string {
  let milestone = MILESTONES[0];
  for (const m of MILESTONES) if (m.year <= year) milestone = m;
  return `<table class="travel">
    <tr><td>${tr("Året", "The year")}</td><td>${year}</td></tr>
    <tr><td>${tr("Kjente galakser her", "Galaxies known here")}</td><td>${fmt.format(count)} ${tr("av", "of")} ${fmt.format(total)}</td></tr></table>
    <p class="note"><strong>${milestone.year}.</strong> ${tr(milestone.text[0], milestone.text[1])}</p>`;
}

/** The box. */
export function foundHtml(year: number, count: number, total: number): string {
  return `<div class="kicker spaced">${tr("Galaksene i den rekkefølgen vi fant dem", "The galaxies in the order we found them")}</div>
    <p class="muted">${tr(
      "Dra i året og se nabolaget fylles opp. Først de store og lyse, så de svake dvergene, og sist de som er gjemt bak Melkeveien.",
      "Drag the year and watch the neighbourhood fill up. First the big bright ones, then the faint dwarfs, and last those hidden behind the Milky Way.",
    )}</p>
    <label class="roche-slider"><span>${tr("Året", "The year")}</span><input type="range" min="${FOUND_FIRST}" max="${FOUND_LAST}" step="1" data-found value="${year}"/></label>
    <div data-found-out>${foundOut(year, count, total)}</div>
    <p class="note">${tr(
      "Året er når katalogen som ga galaksen navn kom ut. Mange ble sett før det.",
      "The year is when the catalogue that named the galaxy came out. Many were seen before that.",
    )}</p>`;
}
