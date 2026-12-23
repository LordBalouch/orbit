/* ORBIT, black holes: «M87* ved siden av Sgr A*». The two black holes the Event Horizon Telescope
   has imaged, drawn (not the photos) as rings round a shadow, with the bright side where the
   images show it. Two views: as they look on the sky, where they are almost the same size (52
   and 42 microarcseconds), and as they really are, where M87* is 1,500 times larger and would
   swallow the Solar System, while Sgr A* would fit inside Mercury's orbit. Ring sizes and masses
   are from the EHT papers (2019, 2022). */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

interface Hole {
  name: string;
  /** Solar masses. */
  mass: number;
  /** Light years. */
  distance: number;
  /** Ring diameter on the sky, microarcseconds. */
  ring: number;
  /** Where the bright side is, degrees clockwise from the top. */
  bright: number;
}

const SGR: Hole = { name: "Sgr A*", mass: 4.3e6, distance: 27000, ring: 51.8, bright: 130 };
const M87: Hole = { name: "M87*", mass: 6.5e9, distance: 5.5e7, ring: 42, bright: 190 };
/** AU per solar mass: the ring is about 5.2 Schwarzschild radii across (√27 times GM/c², twice). */
const RING_AU_PER_SUN = (2 * Math.sqrt(27) * 1.476625) / 1.496e8;

export const ringAu = (mass: number): number => RING_AU_PER_SUN * mass;

/** A ring as SVG: a dark shadow and a glowing doughnut, brighter on one side. */
function ring(id: string, x: number, y: number, r: number, bright: number): string {
  if (r < 0.6) return `<circle cx="${x}" cy="${y}" r="0.9" class="cmp-dot"/>`;
  const a = ((bright - 90) * Math.PI) / 180;
  const fx = (50 + 30 * Math.cos(a)).toFixed(0);
  const fy = (50 + 30 * Math.sin(a)).toFixed(0);
  return `<defs><radialGradient id="${id}" cx="50%" cy="50%" r="50%" fx="${fx}%" fy="${fy}%">
      <stop offset="0%" stop-color="#fff3c4"/><stop offset="45%" stop-color="#fb923c"/><stop offset="100%" stop-color="#7c2d12"/></radialGradient></defs>
    <circle cx="${x}" cy="${y}" r="${r.toFixed(2)}" fill="none" stroke="url(#${id})" stroke-width="${(r * 0.45).toFixed(2)}"/>
    <circle cx="${x}" cy="${y}" r="${(r * 0.78).toFixed(2)}" class="cmp-shadow"/>`;
}

/** The picture in one of the two views. */
function compareSvg(view: "sky" | "true"): string {
  if (view === "sky") {
    const scale = 0.9;
    return `<svg class="compare" viewBox="0 0 280 130" role="img" aria-label="${tr("Slik de ser ut på himmelen", "As they look on the sky")}">
      ${ring("g-sgr", 75, 62, (SGR.ring / 2) * scale, SGR.bright)}${ring("g-m87", 205, 62, (M87.ring / 2) * scale, M87.bright)}
      <text x="75" y="122" class="cmp-label" text-anchor="middle">Sgr A* · ${fmt1.format(SGR.ring)} µas</text>
      <text x="205" y="122" class="cmp-label" text-anchor="middle">M87* · ${fmt.format(M87.ring)} µas</text></svg>`;
  }
  // True size: the Solar System's orbits for scale, in AU; M87* fills most of the box.
  const m87 = ringAu(M87.mass);
  const scale = 90 / m87;
  const orbit = (au: number, label: string) =>
    `<circle cx="140" cy="60" r="${(au * scale).toFixed(2)}" class="cmp-orbit"/><text x="${(140 + au * scale * 0.71 + 2).toFixed(1)}" y="${(60 - au * scale * 0.71).toFixed(1)}" class="cmp-label">${label}</text>`;
  return `<svg class="compare" viewBox="0 0 280 130" role="img" aria-label="${tr("Ekte størrelse", "True size")}">
    ${ring("g-m87t", 140, 60, (m87 / 2) * scale, M87.bright)}
    ${orbit(39.5, tr("Plutos bane", "Pluto's orbit"))}
    ${ring("g-sgrt", 140, 60, (ringAu(SGR.mass) / 2) * scale, SGR.bright)}
    <text x="140" y="126" class="cmp-label" text-anchor="middle">${tr("Sgr A* er prikken i midten", "Sgr A* is the dot in the middle")}</text></svg>`;
}

/** One table row. */
const row = (h: Hole): string =>
  `<tr><td>${h.name}</td><td>${h.mass >= 1e9 ? `${fmt1.format(h.mass / 1e9)} ${tr("milliarder", "billion")}` : `${fmt1.format(h.mass / 1e6)} ${tr("millioner", "million")}`} ${tr("solmasser", "suns")}, ${h.distance >= 1e6 ? `${fmt.format(h.distance / 1e6)} ${tr("millioner lysår", "million light years")}` : `${fmt.format(h.distance)} ${tr("lysår", "light years")}`}, ${tr("ringen", "ring")} ${(ringAu(h.mass) < 10 ? fmt1 : fmt).format(ringAu(h.mass))} AU</td></tr>`;

/** The box. */
export function compareHtml(view: "sky" | "true"): string {
  const button = (v: "sky" | "true", label: string) =>
    `<button type="button" class="btn ghost" data-act="compare" data-view="${v}" aria-pressed="${v === view}">${label}</button>`;
  return `<div class="kicker spaced">${tr("M87* ved siden av Sgr A*", "M87* beside Sgr A*")}</div>
    <p class="muted">${tr(
      "Event Horizon Telescope har tatt bilde av to svarte hull: M87* i 2019 og vårt eget Sgr A* i 2022. På himmelen er de nesten like store, som en smultring på månen sett fra jorda. Men M87* er 2 000 ganger lenger unna og 1 500 ganger tyngre.",
      "The Event Horizon Telescope has imaged two black holes: M87* in 2019 and our own Sgr A* in 2022. On the sky they are almost the same size, like a doughnut on the Moon seen from Earth. But M87* is 2,000 times further away and 1,500 times heavier.",
    )}</p>
    <div class="row life-presets">${button("sky", tr("Slik vi ser dem", "As we see them"))}${button("true", tr("Ekte størrelse", "True size"))}</div>
    <div data-compare-view>${compareSvg(view)}</div>
    <table class="travel">${row(SGR)}${row(M87)}</table>
    <p class="note">${tr(
      "Tegnet etter bildene, ikke bildene selv. Den lyse siden er der gassen kommer mot oss. Sgr A* ble vanskeligst: gassen rundt går rundt på minutter, så bildet endret seg mens det ble tatt. Ringen er omtrent 5,2 Schwarzschild-radier på tvers, fordi lyset bøyes rundt hullet.",
      "Drawn after the images, not the images themselves. The bright side is where the gas comes towards us. Sgr A* was the hardest: the gas round it goes round in minutes, so the picture changed while it was taken. The ring is about 5.2 Schwarzschild radii across, because light bends round the hole.",
    )}</p>`;
}

/** Just the picture, for switching view. */
export const compareView = (view: "sky" | "true"): string => compareSvg(view);
