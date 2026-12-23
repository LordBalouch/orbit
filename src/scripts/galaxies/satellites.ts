/* ORBIT level 4: «Følgesvennene». The small galaxies in orbit round the Milky Way, from the
   nearby catalogue: everything within about a million light years. The best known get a line
   each, and a sketch shows the two things you cannot see in the dots: the Sagittarius Stream
   wrapped round the disk, and the Magellanic Stream trailing behind the two clouds. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
/** A satellite is within 0.3 Mpc (a million light years) of us. */
export const SATELLITE_MPC = 0.3;
const LY_PER_MPC = 3.26156e6;

/** One line each for the best known, by the name in the catalogue. */
const FAMOUS: Readonly<Record<string, [string, string]>> = {
  "Den store magellanske sky": [
    "Den største, med omtrent en tidel av Melkeveiens masse. Den har sin egen følgesvenn og krasjer inn i Melkeveien om rundt 2,5 milliarder år.",
    "The biggest, with about a tenth of the Milky Way's mass. It has its own companion and crashes into the Milky Way in about 2.5 billion years.",
  ],
  "Den lille magellanske sky": [
    "Blir dratt i av den store. Gass revet ut av dem henger etter som Magellanstrømmen, over halve himmelen.",
    "Pulled at by the large one. Gas torn out of them trails behind as the Magellanic Stream, across half the sky.",
  ],
  "Skytten-dvergen": [
    "Blir revet i stykker akkurat nå, på den andre siden av sentrum. Stjernene ligger i en strøm som går helt rundt Melkeveien.",
    "Being torn apart right now, on the far side of the centre. Its stars lie in a stream that goes all the way round the Milky Way.",
  ],
  "Segue 1": [
    "En av de mørkeste galaksene vi kjenner: noen hundre stjerner, og nesten bare mørk materie.",
    "One of the faintest galaxies known: a few hundred stars, and almost nothing but dark matter.",
  ],
  Draco: [
    "Stjernene går så fort at det trengs hundrevis av ganger mer masse enn det som lyser.",
    "Its stars move so fast that it needs hundreds of times more mass than what shines.",
  ],
  Fornax: [
    "Har seks egne kulehoper, mer enn noen annen dverggalakse rundt oss.",
    "Has six globular clusters of its own, more than any other dwarf galaxy round us.",
  ],
  LeoI: [
    "Den fjerneste og raskeste. Kanskje bare på besøk, ikke i bane.",
    "The furthest and fastest. Perhaps only visiting, not in orbit.",
  ],
};

interface Satellite {
  k: number;
  /** The name in the catalogue, and as shown. */
  name: string;
  label: string;
  mpc: number;
}

const sketch =
  () => `<svg class="satellites" viewBox="0 0 280 130" role="img" aria-label="${tr("Strømmene rundt Melkeveien", "The streams round the Milky Way")}">
  <ellipse cx="140" cy="62" rx="64" ry="38" transform="rotate(-62 140 62)" class="sat-stream"/>
  <ellipse cx="140" cy="62" rx="80" ry="7" class="sat-disk"/><circle cx="140" cy="62" r="9" class="sat-bulge"/>
  <circle cx="168" cy="30" r="4" class="sat-sgr"/>
  <path d="M206,112 C170,122 110,124 60,106" class="sat-mag"/>
  <circle cx="214" cy="109" r="5" class="sat-cloud"/><circle cx="198" cy="116" r="3.5" class="sat-cloud"/>
  <text x="176" y="26" class="sat-label">${tr("Skytten-dvergen", "Sagittarius Dwarf")}</text>
  <text x="40" y="20" class="sat-label">${tr("Skytten-strømmen", "Sagittarius Stream")}</text>
  <text x="50" y="124" class="sat-label">${tr("Magellanstrømmen", "Magellanic Stream")}</text>
  <text x="226" y="104" class="sat-label">LMC</text></svg>`;

/** A distance in Mpc, to the nearest thousand light years. */
const ly = (mpc: number) =>
  `${fmt.format(Math.round((mpc * LY_PER_MPC) / 1000))} 000 ${tr("lysår", "light years")}`;

/** The box. */
export function satellitesHtml(list: readonly Satellite[]): string {
  const famous = list.filter((s) => FAMOUS[s.name]);
  const rest = list.filter((s) => !FAMOUS[s.name]);
  return `<div class="kicker spaced">${tr("Følgesvennene", "The companions")}</div>
    <p class="muted">${tr(
      `${list.length} små galakser går i bane rundt Melkeveien, innenfor en million lysår. Noen er så svake at de ble funnet først etter 2005. Melkeveien spiser dem, én etter én.`,
      `${list.length} small galaxies orbit the Milky Way, within a million light years. Some are so faint they were only found after 2005. The Milky Way eats them, one after the other.`,
    )}</p>
    ${sketch()}
    <ul class="list sat-list">${famous.map((s) => `<li><button type="button" data-pick="nearby:${s.k}"><span>${s.label}</span><small>${ly(s.mpc)}</small></button><p class="note">${tr(...(FAMOUS[s.name] as [string, string]))}</p></li>`).join("")}</ul>
    <p class="note">${tr("De andre", "The others")}: ${rest.map((s) => `<button type="button" class="linkish" data-pick="nearby:${s.k}">${s.label}</button>`).join(", ")}.</p>`;
}
