/* ORBIT level 5: «Hva en hop består av». A big cluster of 10¹⁵ solar masses, round numbers:
   dark matter about 85 %, hot gas between the galaxies about 13 % (from X-rays), the stars in
   the galaxies 1.5 %, stars that float between the galaxies, torn loose in close passes, about
   0.5 % (the intracluster light), cold gas in the galaxies 0.1 %, and the black holes in the
   middle of the galaxies about 10⁻⁴. The same bar as for the Milky Way on level 4: each zoom
   takes away the biggest part. */

import { tr } from "../shared/language.ts";
import { partsOut, type Part } from "../galaxies/recipe.ts";

const CLUSTER: Part[] = [
  { no: "Mørk materie", en: "Dark matter", mass: 8.5e14, colour: "#6366f1" },
  {
    no: "Varm gass mellom galaksene",
    en: "Hot gas between the galaxies",
    mass: 1.3e14,
    colour: "#c084fc",
  },
  { no: "Stjerner i galaksene", en: "Stars in the galaxies", mass: 1.5e13, colour: "#fbbf24" },
  {
    no: "Stjerner mellom galaksene",
    en: "Stars between the galaxies",
    mass: 5e12,
    colour: "#fde68a",
  },
  { no: "Kald gass i galaksene", en: "Cold gas in the galaxies", mass: 1e12, colour: "#38bdf8" },
  { no: "Svarte hull", en: "Black holes", mass: 1e11, colour: "#f8fafc" },
];

/** The deepest zoom: the cold gas and the black holes left. */
export const CLUSTER_DEEPEST = CLUSTER.length - 2;

/** The part that changes with the zoom. */
export const clusterRecipeOut = (zoom: number): string =>
  partsOut(CLUSTER, zoom, tr("Hopen fordelt etter masse", "The cluster divided by mass"));

/** The box. */
export function clusterRecipeHtml(zoom: number): string {
  return `<div class="kicker spaced">${tr("Hva en hop består av", "What a cluster is made of")}</div>
    <p class="muted">${tr(
      "En stor hop på 10<sup>15</sup> solmasser. Galaksene, det vi ser i et vanlig teleskop, er bare et par prosent. Det meste av det vanlige stoffet er varm gass mellom dem, og nesten alt er mørk materie. Zoom inn: hver gang tas den største delen bort.",
      "A big cluster of 10<sup>15</sup> solar masses. The galaxies, what we see in an ordinary telescope, are only a couple of per cent. Most of the ordinary matter is hot gas between them, and nearly all of it is dark matter. Zoom in: each time the biggest part is taken away.",
    )}</p>
    <div class="row"><button type="button" class="btn" data-act="cluster-zoom" data-step="1">${tr("Zoom inn", "Zoom in")}</button><button type="button" class="btn ghost" data-act="cluster-zoom" data-step="-1">${tr("Zoom ut", "Zoom out")}</button></div>
    <div data-cluster-recipe-out>${clusterRecipeOut(zoom)}</div>
    <p class="note">${tr(
      "Runde tall. Andelen gass er målt med røntgen og SZ-skyggen, stjernene mellom galaksene med svært dype bilder (Montes 2019). Forholdet mellom vanlig stoff og mørk materie i hoper er nesten det samme som i hele universet, én til fem og en halv: hopene er store nok til å være en rettferdig prøve.",
      "Round numbers. The share of gas is measured with X-rays and the SZ shadow, the stars between the galaxies with very deep images (Montes 2019). The ratio of ordinary matter to dark matter in clusters is nearly the same as in the whole universe, one to five and a half: clusters are big enough to be a fair sample.",
    )}</p>`;
}
