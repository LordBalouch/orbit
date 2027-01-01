/* ORBIT, theme: theories. Where else in ORBIT a card's idea is shown with data: a line of links
   under the card. */

import { tr } from "../shared/language.ts";

const UNIVERSE = ["universe.html", tr("nivå 6, Universet", "level 6, The universe")] as const;
const BLACK_HOLES = ["black-holes.html", tr("Svarte hull", "Black holes")] as const;
const MERGERS = [
  "black-holes.html#mode=mergers",
  tr("tyngdebølgene fra svarte hull", "the gravitational waves from black holes"),
] as const;
const DISTANCES = ["distances.html", tr("Avstandene", "Distances")] as const;
const PEDIGREE = [
  "distances.html#view=pedigree",
  tr("stamtavlen til en avstand", "the pedigree of a distance"),
] as const;
const GALAXIES = ["galaxies.html", tr("nivå 4, Galaksene", "level 4, Galaxies")] as const;
const CLUSTERS = ["clusters.html", tr("nivå 5, Hopene", "level 5, Clusters")] as const;
const SIZES = [
  "sizes.html",
  tr("Størrelser, fra det minste til det største", "Sizes, from the smallest to the largest"),
] as const;
const CALENDAR = ["calendar.html", tr("den kosmiske kalenderen", "the cosmic calendar")] as const;
const RADIO = [
  "stars.html#radio=1",
  tr("radioboblen vår blant stjernene", "our radio bubble among the stars"),
] as const;

export const LINKS: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  fate: [UNIVERSE, CALENDAR],
  hubble: [DISTANCES, PEDIGREE],
  inflation: [UNIVERSE],
  "first-elements": [CALENDAR, UNIVERSE],
  einstein: [MERGERS, BLACK_HOLES],
  "dark-matter": [GALAXIES, CLUSTERS],
  hawking: [BLACK_HOLES],
  wormholes: [DISTANCES],
  "double-slit": [SIZES],
  "many-worlds": [SIZES],
  dimensions: [SIZES],
  fermi: [RADIO],
  timeline: [CALENDAR],
};

/** The line under a card, or nothing. */
export function seeAlso(id: string): string {
  const links = LINKS[id];
  if (!links?.length) return "";
  const list = links.map(([href, label]) => `<a href="${href}">${label}</a>`);
  const joined =
    list.length === 1
      ? list[0]
      : `${list.slice(0, -1).join(", ")} ${tr("og", "and")} ${list[list.length - 1]}`;
  return `<p class="note see-also">${tr("Se også", "See also")} ${joined}.</p>`;
}
