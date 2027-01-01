/* ORBIT, theme: life in space. Where else in ORBIT a card's subject is shown: links under it. */

import { seeAlsoLine } from "../shared/card-page.ts";
import { tr } from "../shared/language.ts";

const SOLAR = {
  href: "solar-system.html",
  label: tr("klodene på nivå 2", "the worlds on level 2"),
};
const PLANETS = {
  href: "stars.html#mode=planets",
  label: tr(
    "eksoplanetene og den beboelige sonen på nivå 3",
    "the exoplanets and the habitable zone on level 3",
  ),
};
const RADIO = {
  href: "stars.html#radio=1",
  label: tr("radioboblen vår på nivå 3", "our radio bubble on level 3"),
};
const FERMI = {
  href: "theories.html#fermi",
  label: tr("Fermis paradoks under Teorier", "Fermi's paradox under Theories"),
};
const LINES = {
  href: "light.html#view=lines",
  label: tr("strekkodene på Lyset", "the bar codes on Light"),
};
const CALENDAR = {
  href: "calendar.html",
  label: tr("livet på jorda i den kosmiske kalenderen", "life on Earth in the cosmic calendar"),
};

const LINKS: Readonly<Record<string, readonly { href: string; label: string }[]>> = {
  limits: [CALENDAR],
  places: [SOLAR],
  air: [LINES, PLANETS],
  watchers: [RADIO, FERMI],
  "pale-blue-dot": [SOLAR],
};

export const lifeLinks = (id: string): string => seeAlsoLine(LINKS[id]);
