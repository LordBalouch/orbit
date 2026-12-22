/* ORBIT, level 2: the Roche limit. Come too close to a planet and its tides tear a moon apart:
   the near side is pulled harder than the far side, and inside a certain distance that
   difference beats the moon's own gravity. For a moon held together only by its gravity the
   limit is d = 2.44 R (ρ_planet / ρ_moon)^⅓ (Roche's fluid limit). Saturn's rings lie almost all
   inside theirs: whatever is there cannot gather into a moon. */

import { LOCALE, tr } from "../shared/language.ts";

/** Mean densities (kg/m³), NASA's planetary fact sheets. */
const DENSITY: Readonly<Record<string, number>> = {
  Mercury: 5427,
  Venus: 5243,
  Earth: 5514,
  Mars: 3933,
  Jupiter: 1326,
  Saturn: 687,
  Uranus: 1270,
  Neptune: 1638,
};
export const ICE = 1000;
export const ROCK = 3000;

/** The fluid Roche limit round the planet `name` for a moon of density `moon`, in planet radii
    (NaN for a planet not in the table). */
export function rocheLimit(name: string, moon: number): number {
  const p = DENSITY[name];
  return p ? 2.44 * Math.cbrt(p / moon) : Number.NaN;
}

/** A few words for the planets with a story to tell about it. */
const STORY: Readonly<Record<string, readonly [string, string]>> = {
  Saturn: [
    "Ringene ligger nesten helt innenfor grensen: is og stein der kan ikke klumpe seg til en måne.",
    "The rings lie almost all inside the limit: ice and rock there cannot clump into a moon.",
  ],
  Mars: [
    "Phobos går bare 6 000 km over overflaten og kommer nærmere med rundt 2 meter hvert hundreår. Om 30 til 50 millioner år blir den revet i stykker og kan bli en ring rundt Mars.",
    "Phobos orbits only 6,000 km above the surface and creeps closer by about 2 metres a century. In 30 to 50 million years it will be torn apart and may become a ring round Mars.",
  ],
  Jupiter: [
    "I 1992 kom kometen Shoemaker-Levy 9 innenfor grensen og ble revet i over 20 biter. To år senere traff bitene Jupiter, én etter én.",
    "In 1992 comet Shoemaker-Levy 9 came inside the limit and was torn into over 20 pieces. Two years later the pieces hit Jupiter, one after another.",
  ],
  Neptune: [
    "Triton går baklengs rundt Neptun og synker sakte innover. Om noen milliarder år krysser den grensen.",
    "Triton goes round Neptune backwards and is slowly sinking. In a few billion years it will cross the limit.",
  ],
  Earth: [
    "Månen er trygg: den er 60 jordradier unna og fjerner seg nesten 4 cm i året.",
    "The Moon is safe: it is 60 Earth radii away and moving off by almost 4 cm a year.",
  ],
};

const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** The planet, the limit and a moon at `d` planet radii; inside the limit the moon is drawn
    as pieces spread along its orbit, the more the deeper in. Saturn gets its rings. */
export function rocheSvg(name: string, d: number, limit: number): string {
  const S = 240;
  const c = S / 2;
  const k = (S / 2 - 8) / 4.6;
  const R = k;
  const rings =
    name === "Saturn"
      ? `<circle class="saturn-rings" cx="${c}" cy="${c}" r="${(1.75 * k).toFixed(1)}" style="stroke-width:${(1.03 * k).toFixed(1)}"/>`
      : "";
  const inside = d < limit;
  let moon: string;
  if (!inside) moon = `<circle class="moon" cx="${(c + d * k).toFixed(1)}" cy="${c}" r="6"/>`;
  else {
    const spread = Math.min(Math.PI * 2, ((limit - d) / limit) * 9);
    moon = Array.from({ length: 36 }, (_, i) => {
      const a = (i / 35 - 0.5) * spread;
      const r = d * k * (1 + 0.025 * Math.sin(i * 2.4));
      return `<circle class="bit" cx="${(c + r * Math.cos(a)).toFixed(1)}" cy="${(c + r * Math.sin(a)).toFixed(1)}" r="${(1.2 + (i % 3) * 0.5).toFixed(1)}"/>`;
    }).join("");
  }
  return `<svg class="roche-svg" viewBox="0 0 ${S} ${S}" role="img" aria-label="${tr("Månen og Roche-grensen", "The moon and the Roche limit")}">
    ${rings}<circle class="planet" cx="${c}" cy="${c}" r="${R.toFixed(1)}"/>
    <circle class="limit" cx="${c}" cy="${c}" r="${(limit * k).toFixed(1)}"/>${moon}</svg>`;
}

const readout = (d: number, limit: number, rKm: number) =>
  d < limit
    ? tr(
        `<b>${nf2.format(d)} radier</b> (${nf0.format(d * rKm)} km): innenfor grensen. Månen rives i stykker og sprer seg ut til en ring.`,
        `<b>${nf2.format(d)} radii</b> (${nf0.format(d * rKm)} km): inside the limit. The moon is torn apart and spreads into a ring.`,
      )
    : tr(
        `<b>${nf2.format(d)} radier</b> (${nf0.format(d * rKm)} km): utenfor grensen. Månen holder.`,
        `<b>${nf2.format(d)} radii</b> (${nf0.format(d * rKm)} km): outside the limit. The moon holds.`,
      );

/** The section «Roche-grensen» for a planet of radius `rKm`. */
export function rocheHtml(name: string, shown: string, rKm: number): string {
  const ice = rocheLimit(name, ICE);
  if (Number.isNaN(ice)) return "";
  const rock = rocheLimit(name, ROCK);
  const d = Math.min(4.3, Math.max(ice + 1, 3.4));
  const story = STORY[name];
  return `<div class="kicker" style="margin-top:14px">${tr("Roche-grensen", "The Roche limit")}</div>
    <p>${tr(
      `Kommer en måne for nær, river tidevannet den i stykker: siden som vender mot ${shown} dras hardere enn baksiden. For en ismåne går grensen ${nf2.format(ice)} radier ut, ${nf0.format(ice * rKm)} km fra sentrum; en steinmåne tåler å komme til ${nf2.format(rock)}. ${story ? story[0] : ""}`,
      `Come too close and the tides tear a moon apart: the side facing ${shown} is pulled harder than the far side. For an icy moon the limit is ${nf2.format(ice)} radii out, ${nf0.format(ice * rKm)} km from the centre; a rocky moon can come in to ${nf2.format(rock)}. ${story ? story[1] : ""}`,
    )}</p>
    <div class="roche" data-planet="${name}" data-limit="${ice}" data-rkm="${rKm}">
      ${rocheSvg(name, d, ice)}
      <label class="roche-slider">${tr("Dra ismånen nærmere", "Drag the icy moon closer")}
        <input type="range" data-roche min="1.1" max="4.5" step="0.05" value="${d.toFixed(2)}"/></label>
      <p class="note" data-roche-out>${readout(d, ice, rKm)}</p>
    </div>
    <button type="button" class="btn" data-act="roche" aria-pressed="false">${tr("Vis grensen i rommet", "Show the limit in space")}</button>`;
}

/** Moves the moon as the slider moves (the panel keeps the listener across renders). */
export function wireRoche(panel: HTMLElement): void {
  panel.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    if (!input.matches("[data-roche]")) return;
    const box = input.closest<HTMLElement>(".roche");
    if (!box) return;
    const limit = Number(box.dataset.limit);
    const d = Number(input.value);
    const svg = box.querySelector("svg");
    if (svg) svg.outerHTML = rocheSvg(box.dataset.planet ?? "", d, limit);
    const out = box.querySelector("[data-roche-out]");
    if (out) out.innerHTML = readout(d, limit, Number(box.dataset.rkm));
  });
}
