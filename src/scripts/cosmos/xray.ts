/* ORBIT level 5: «Røntgen mot synlig lys». Abell 1689, 2.2 billion light years away, as Hubble
   sees it (the galaxies, and the arcs of galaxies far behind, bent by the cluster's mass) and as
   Chandra sees it (the hot gas between the galaxies). The same field, 3.2 arcminutes across;
   the slider fades from one to the other. Both pictures from the Chandra photo album (2008):
   X-ray NASA/CXC/MIT/E.-H. Peng et al., optical NASA/STScI, stored here at 600 pixels. */

import { tr } from "../shared/language.ts";

/** Presets for the slider: visible, both, X-rays. */
const STOPS = [0, 50, 100] as const;

/** The box. */
export function xrayHtml(mix: number): string {
  const button = (v: number, label: string) =>
    `<button type="button" class="btn ghost" data-act="xray" data-mix="${v}" aria-pressed="${v === mix}">${label}</button>`;
  return `<div class="kicker spaced">${tr("Røntgen mot synlig lys", "X-rays against visible light")}</div>
    <p class="muted">${tr(
      "Abell 1689, 2,2 milliarder lysår unna. I synlig lys ser du galaksene, og buer av galakser langt bak, bøyd av massen i hopen. I røntgen ser du gassen mellom galaksene, 100 millioner grader varm. Gassen veier rundt seks ganger så mye som alle stjernene. Dra fra det ene til det andre.",
      "Abell 1689, 2.2 billion light years away. In visible light you see the galaxies, and arcs of galaxies far behind, bent by the mass of the cluster. In X-rays you see the gas between the galaxies, 100 million degrees hot. The gas weighs about six times as much as all the stars. Drag from one to the other.",
    )}</p>
    <div class="xr-stack">
      <img class="xr-optical" src="img/clusters/a1689-optical.jpg" alt="${tr("Abell 1689 i synlig lys (Hubble)", "Abell 1689 in visible light (Hubble)")}" width="578" height="600" loading="lazy"/>
      <img class="xr-xray" src="img/clusters/a1689-xray.jpg" alt="${tr("Abell 1689 i røntgen (Chandra)", "Abell 1689 in X-rays (Chandra)")}" width="578" height="600" loading="lazy" style="opacity:${mix / 100}"/>
    </div>
    <label class="roche-slider">${tr("Synlig lys – røntgen", "Visible light – X-rays")}
      <input type="range" data-xray min="0" max="100" value="${mix}"/></label>
    <div class="row life-presets">
      ${button(STOPS[0], tr("Synlig lys", "Visible light"))}
      ${button(STOPS[1], tr("Begge", "Both"))}
      ${button(STOPS[2], tr("Røntgen", "X-rays"))}
    </div>
    <p class="note">${tr(
      "Bildet er 3,2 bueminutter på tvers, rundt 2 millioner lysår ved hopen. Røntgen: NASA/CXC/MIT/E.-H. Peng mfl.; synlig lys: NASA/STScI (Hubble). Fra Chandras bildearkiv, 2008. Massen som bøyer lyset, er mest mørk materie; se gravitasjonslinsen i panelet for Abell 1689.",
      "The picture is 3.2 arcminutes across, about 2 million light years at the cluster. X-rays: NASA/CXC/MIT/E.-H. Peng et al.; visible light: NASA/STScI (Hubble). From the Chandra photo album, 2008. The mass that bends the light is mostly dark matter; see the gravitational lens in the panel for Abell 1689.",
    )} <a href="https://chandra.harvard.edu/photo/2008/a1689/" target="_blank" rel="noopener">chandra.harvard.edu</a></p>`;
}
