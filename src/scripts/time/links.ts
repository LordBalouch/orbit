/* ORBIT, theme: time. Where else in ORBIT a card's subject is shown: a line of links under it. */

import { seeAlsoLine } from "../shared/card-page.ts";
import { tr } from "../shared/language.ts";

const LIGHT = {
  href: "./#mode=light",
  label: tr("dag, natt og årstidene på nivå 1", "day, night and the seasons on level 1"),
};
const CONSTELLATIONS = {
  href: "stars.html",
  label: tr("stjernebildene i 3D på nivå 3", "the constellations in 3D on level 3"),
};
const CALENDAR = {
  href: "calendar.html",
  label: tr("den kosmiske kalenderen", "the cosmic calendar"),
};
const MOON = {
  href: "distances.html#view=measure&ex=photons",
  label: tr("laseren mot Månen på Avstandene", "the laser to the Moon on Distances"),
};
const EINSTEIN = {
  href: "theories.html#einstein",
  label: tr("Einstein på prøve under Teorier", "Einstein put to the test under Theories"),
};

const LINKS: Readonly<Record<string, readonly { href: string; label: string }[]>> = {
  noon: [LIGHT],
  sidereal: [CONSTELLATIONS],
  precession: [CONSTELLATIONS],
  calendar: [CALENDAR],
  slowing: [MOON, CALENDAR],
  height: [EINSTEIN],
};

export const timeLinks = (id: string): string => seeAlsoLine(LINKS[id]);
