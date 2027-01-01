/* ORBIT, theme: light. Where else in ORBIT a card's subject is shown with data: a line of links
   under the card. */

import { seeAlsoLine } from "../shared/card-page.ts";
import { tr } from "../shared/language.ts";

const GALAXIES = {
  href: "galaxies.html",
  label: tr(
    "nivå 4, der M82 vises i seks bølgelengder",
    "level 4, where M82 is shown in six wavelengths",
  ),
};
const STARS = {
  href: "stars.html",
  label: tr(
    "nivå 3, stjernene farget etter temperatur",
    "level 3, the stars coloured by temperature",
  ),
};
const SUN_NOW = {
  href: "./#mode=weather",
  label: tr(
    "romværet og nordlyset på nivå 1",
    "the space weather and the northern lights on level 1",
  ),
};
const REDSHIFT = {
  href: "distances.html#view=measure&ex=spectrum",
  label: tr("«Mål rødforskyvningen» på Avstandene", "“Measure the redshift” on Distances"),
};
const REACH = {
  href: "distances.html",
  label: tr("«Hvor langt kan du se?» på Avstandene", "“How far can you see?” on Distances"),
};
const PLANETS = {
  href: "stars.html#mode=planets",
  label: tr("alle de kjente eksoplanetene på nivå 3", "all the known exoplanets on level 3"),
};
const UNIVERSE = {
  href: "universe.html",
  label: tr("bakgrunnsstrålingen på nivå 6", "the background radiation on level 6"),
};

const LINKS: Readonly<Record<string, readonly { href: string; label: string }[]>> = {
  spectrum: [GALAXIES],
  glow: [STARS, UNIVERSE],
  sun: [SUN_NOW],
  photons: [REACH],
  barcodes: [REDSHIFT],
  mystery: [SUN_NOW],
  doppler: [PLANETS],
};

export const lightLinks = (id: string): string => seeAlsoLine(LINKS[id]);
