/* ORBIT, black holes: «Hvis sola ble et svart hull». The Sun cannot become one (it is far too
   light), but if it were squeezed to a hole of the same mass: 2.95 km in radius. Gravity out here
   would be just the same, so the planets keep their orbits and years. What changes is the light
   and the warmth. From the Earth the hole would bend the light of the stars behind it within
   √(4GM/(c² d)) = 41 arcseconds of it, the Einstein radius, while the hole itself would be 0.02
   arcseconds across. The cooling figures are rough estimates often quoted for a Sun that went
   dark. */

import { tr } from "../shared/language.ts";

/** The Einstein radius at distance d (km) for a hole of the Sun's mass, arcseconds. */
export function einsteinArcsec(dKm: number): number {
  const rg = 1.476625; // GM/c², km
  return Math.sqrt((4 * rg) / dKm) * 206_264.8;
}

const PLANETS: [string, number, number, string][] = [
  // name, orbit in AU, year in days, colour
  ["Merkur", 0.387, 88, "#a8a29e"],
  ["Venus", 0.723, 225, "#fde68a"],
  ["Jorda", 1, 365, "#60a5fa"],
  ["Mars", 1.524, 687, "#f87171"],
];

function sunHoleSvg(hole: boolean): string {
  const c = 90;
  const scale = 52;
  const orbits = PLANETS.map(
    ([, au, days, colour]) =>
      `<circle cx="${c}" cy="${c}" r="${(au * scale).toFixed(1)}" class="sh-orbit"/><g><circle cx="${(c + au * scale).toFixed(1)}" cy="${c}" r="3" fill="${colour}"/><animateTransform attributeName="transform" type="rotate" from="0 ${c} ${c}" to="-360 ${c} ${c}" dur="${((days / 365) * 6).toFixed(2)}s" repeatCount="indefinite"/></g>`,
  ).join("");
  return `<svg class="bh-sunhole" viewBox="0 0 180 180" role="img" aria-label="${hole ? tr("Et svart hull der sola var, med planetene i de samme banene", "A black hole where the Sun was, with the planets in the same orbits") : tr("Sola og de indre planetene", "The Sun and the inner planets")}">
    ${orbits}
    ${hole ? `<circle cx="${c}" cy="${c}" r="2" class="sh-hole"/>` : `<circle cx="${c}" cy="${c}" r="9" class="sh-sun"/>`}
  </svg>`;
}

/** The live part. */
export function sunHoleOut(hole: boolean): string {
  const rows: [string, string][] = hole
    ? [
        [tr("Størrelse", "Size"), tr("5,9 km på tvers", "5.9 km across")],
        [tr("Planetene", "The planets"), tr("Samme baner, samme år", "Same orbits, same years")],
        [
          tr("Vi merker det", "We notice"),
          tr(
            "etter 8 min 20 s, når lyset slutter å komme",
            "after 8 min 20 s, when the light stops coming",
          ),
        ],
        [
          tr("Jorda", "The Earth"),
          tr(
            "under −18 °C etter en uke, rundt −73 °C etter et år",
            "below −18 °C after a week, about −73 °C after a year",
          ),
        ],
        [
          tr("På himmelen", "In the sky"),
          tr(
            "et usynlig punkt som bøyer stjernelyset innenfor 41″",
            "an invisible point that bends starlight within 41″",
          ),
        ],
      ]
    : [
        [tr("Størrelse", "Size"), tr("1,39 millioner km på tvers", "1.39 million km across")],
        [
          tr("Planetene", "The planets"),
          tr(
            "Merkur 88 døgn, Venus 225, jorda 365, Mars 687",
            "Mercury 88 days, Venus 225, Earth 365, Mars 687",
          ),
        ],
      ];
  return `${sunHoleSvg(hole)}
    <table class="travel">${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join("")}</table>`;
}

/** The box. */
export function sunHoleHtml(hole: boolean): string {
  const button = (h: boolean, label: string) =>
    `<button type="button" class="btn ghost" data-act="sun-hole" data-hole="${h}" aria-pressed="${h === hole}">${label}</button>`;
  return `<div class="kicker spaced">${tr("Hvis sola ble et svart hull", "If the Sun became a black hole")}</div>
    <p class="muted">${tr(
      "Ville vi bli sugd inn? Nei. Et svart hull trekker ikke hardere enn det samme stoffet gjorde før, bortsett fra helt inntil. Bytt ut sola og se hva som skjer med planetene.",
      "Would we be sucked in? No. A black hole pulls no harder than the same stuff did before, except very close in. Swap out the Sun and see what happens to the planets.",
    )}</p>
    <div class="row life-presets">${button(false, tr("Sola", "The Sun"))}${button(true, tr("Svart hull", "Black hole"))}</div>
    <div data-sun-hole-out>${sunHoleOut(hole)}</div>
    <p class="note">${tr(
      "Sola kan ikke bli et svart hull: den er for lett og blir en hvit dverg. Her er den klemt sammen til et hull med samme masse. Planetene går med ett år på 6 sekunder. Temperaturene er grove anslag for en jord uten sollys; varmen fra innsiden av jorda og det dype havet holder lenger. 41″ er Einstein-radien, rundt en førtiendedel av fullmånen.",
      "The Sun cannot become a black hole: it is too light and will become a white dwarf. Here it is squeezed to a hole of the same mass. The planets go round with a year in 6 seconds. The temperatures are rough estimates for an Earth without sunlight; the heat from inside the Earth and the deep sea last longer. 41″ is the Einstein radius, about a fortieth of the full Moon.",
    )}</p>`;
}
