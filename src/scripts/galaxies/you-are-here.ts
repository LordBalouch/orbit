/* ORBIT level 4: «Du er her». The Milky Way seen from above, with its spiral arms and the Sun in
   the small Orion Arm. We sit inside the disk, so the map is put together from distances to
   young stars and gas clouds. The arms are log spirals, R = R₀ · exp(−(β − β₀) tan ψ), with the
   anchor points and pitch angles of Reid et al. 2019, one pitch per arm. The Sun is 8.15 kpc
   from the centre. β is the angle round the centre, 0 towards the Sun and growing in the
   direction the disk turns. Seen from the north, the disk turns clockwise. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
export const R_SUN = 8.15; // kpc
const LY_PER_KPC = 3261.56;
const DEG = Math.PI / 180;
const SIZE = 300;
const SCALE = SIZE / 2 / 14; // pixels per kpc: 14 kpc to the edge

type Two = [string, string];

interface Arm {
  name: Two;
  r0: number;
  beta0: number;
  pitch: number;
  /** Where to draw, in degrees of β. */
  from: number;
  to: number;
}

export const ARMS: Arm[] = [
  { name: ["Norma", "Norma"], r0: 4.46, beta0: 18, pitch: 13, from: -40, to: 150 },
  {
    name: ["Scutum–Centaurus", "Scutum–Centaurus"],
    r0: 4.91,
    beta0: 23,
    pitch: 14.1,
    from: -200,
    to: 90,
  },
  {
    name: ["Skytten–Kjølen", "Sagittarius–Carina"],
    r0: 6.04,
    beta0: 24,
    pitch: 17.1,
    from: -90,
    to: 110,
  },
  { name: ["Orionarmen", "The Orion Arm"], r0: 8.26, beta0: 9, pitch: 11.4, from: -15, to: 30 },
  { name: ["Perseus", "Perseus"], r0: 8.87, beta0: 40, pitch: 10.3, from: -25, to: 200 },
];

const ORION = 3;

/** Distance from the centre of an arm at angle β, in kpc. */
export const armRadius = (arm: Arm, beta: number): number =>
  arm.r0 * Math.exp(-(beta - arm.beta0) * DEG * Math.tan(arm.pitch * DEG));

/** A place seen from the Sun: galactic longitude in degrees and distance in light years. */
interface Place {
  name: Two;
  l: number;
  ly: number;
  arm: number;
  about: Two;
}

export const PLACES: Place[] = [
  {
    name: ["Oriontåken", "The Orion Nebula"],
    l: 209,
    ly: 1344,
    arm: ORION,
    about: [
      "Nærmeste store stjernefabrikk. Synlig med blotte øyet i sverdet til Orion.",
      "The nearest big star factory. Visible to the naked eye in Orion's sword.",
    ],
  },
  {
    name: ["Ørnetåken", "The Eagle Nebula"],
    l: 17,
    ly: 5700,
    arm: 2,
    about: [
      "Skaperverkets søyler. Den ligger i neste arm innover, mot sentrum.",
      "The Pillars of Creation. It lies in the next arm in, towards the centre.",
    ],
  },
  {
    name: ["Carinatåken", "The Carina Nebula"],
    l: 287.6,
    ly: 7500,
    arm: 2,
    about: [
      "Med Eta Carinae, en av de tyngste stjernene vi kjenner. Bare synlig fra sør.",
      "With Eta Carinae, one of the heaviest stars we know. Only visible from the south.",
    ],
  },
  {
    name: ["Dobbelthopen i Perseus", "The Double Cluster in Perseus"],
    l: 134.6,
    ly: 7500,
    arm: 4,
    about: [
      "To unge stjernehoper i armen utenfor vår. Synlig med blotte øyet fra Norge.",
      "Two young star clusters in the arm outside ours. Visible to the naked eye from Norway.",
    ],
  },
  {
    name: ["Sgr A*", "Sgr A*"],
    l: 0,
    ly: R_SUN * LY_PER_KPC,
    arm: -1,
    about: [
      "Det svarte hullet i sentrum, 4 millioner solmasser. Gjemt bak støv, men sett i radio og infrarødt.",
      "The black hole at the centre, 4 million suns. Hidden behind dust, but seen in radio and infrared.",
    ],
  },
];

/** Where a place is, in kpc from the centre: x in the direction the disk turns at the Sun. */
export function placeXY(p: Place): [number, number] {
  const d = p.ly / LY_PER_KPC;
  return [d * Math.sin(p.l * DEG), R_SUN - d * Math.cos(p.l * DEG)];
}

// Screen: the centre in the middle, the Sun below it, and clockwise turning seen from the north,
// so x grows to the left.
const sx = (x: number) => SIZE / 2 - x * SCALE;
const sy = (y: number) => SIZE / 2 + y * SCALE;

function armPath(arm: Arm): string {
  let d = "";
  for (let b = arm.from; b <= arm.to; b += 3) {
    const r = armRadius(arm, b);
    if (r > 14 || r < 2.5) continue;
    d += `${d ? "L" : "M"}${sx(r * Math.sin(b * DEG)).toFixed(1)},${sy(r * Math.cos(b * DEG)).toFixed(1)}`;
  }
  return d;
}

function mapSvg(k: number): string {
  const place = PLACES[k];
  const [px, py] = placeXY(place);
  const arms = ARMS.map(
    (a, j) =>
      `<path d="${armPath(a)}" class="here-arm${j === ORION ? " orion" : ""}${j === place.arm ? " lit" : ""}"/>`,
  ).join("");
  // The bar is about 10 kpc long, at about 30° to the line from the Sun.
  const bar = `<ellipse cx="${SIZE / 2}" cy="${SIZE / 2}" rx="${5 * SCALE}" ry="${1 * SCALE}" transform="rotate(${-60} ${SIZE / 2} ${SIZE / 2})" class="here-bar"/>`;
  return `<svg class="here-map" viewBox="0 0 ${SIZE} ${SIZE}" role="img" aria-label="${tr("Kart over Melkeveien sett ovenfra", "Map of the Milky Way seen from above")}">
    <circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${14 * SCALE}" class="here-disk"/>${bar}${arms}
    <line x1="${sx(0)}" y1="${sy(R_SUN)}" x2="${sx(px)}" y2="${sy(py)}" class="here-ray"/>
    <circle cx="${sx(px)}" cy="${sy(py)}" r="4" class="here-place"/>
    <circle cx="${sx(0)}" cy="${sy(R_SUN)}" r="4" class="here-sun"/>
    <text x="${sx(0) + 8}" y="${sy(R_SUN) + 14}" class="here-label you">${tr("Du er her", "You are here")}</text>
    <text x="${SIZE - 6}" y="${SIZE - 6}" text-anchor="end" class="here-label">${tr("Armen lyser: ", "Arm lit: ")}${place.arm < 0 ? tr("ingen", "none") : tr(ARMS[place.arm].name[0], ARMS[place.arm].name[1])}</text></svg>`;
}

/** The part that changes with the buttons. */
export function hereOut(k: number): string {
  const p = PLACES[k];
  return `${mapSvg(k)}<table class="travel">
    <tr><td>${tr(p.name[0], p.name[1])}</td><td>${fmt.format(Math.round(p.ly / 100) * 100)} ${tr("lysår fra oss", "light years from us")}</td></tr></table>
    <p class="note">${tr(p.about[0], p.about[1])}</p>`;
}

/** The box. */
export function hereHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Du er her", "You are here")}</div>
    <p class="muted">${tr(
      `Sola ligger i Orionarmen, en liten arm mellom Perseusarmen og Skytten–Kjølen-armen, ${fmt.format(Math.round((R_SUN * LY_PER_KPC) / 1000) * 1000)} lysår fra sentrum. Vi ser Melkeveien fra innsiden, så ingen har sett den slik. Kartet er satt sammen av målte avstander til unge stjerner og gasskyer.`,
      `The Sun lies in the Orion Arm, a small arm between the Perseus Arm and the Sagittarius–Carina Arm, ${fmt.format(Math.round((R_SUN * LY_PER_KPC) / 1000) * 1000)} light years from the centre. We see the Milky Way from inside, so nobody has seen it like this. The map is put together from measured distances to young stars and gas clouds.`,
    )}</p>
    <div class="row life-presets">${PLACES.map((p, j) => `<button type="button" class="btn ghost" data-act="here" data-k="${j}" aria-pressed="${j === k}">${tr(p.name[0], p.name[1])}</button>`).join("")}</div>
    <div data-here-out>${hereOut(k)}</div>
    <p class="note">${tr(
      "Armene er forenklet etter Reid mfl. 2019, med én stigning per arm. Sett ovenfra fra nord snurrer Melkeveien med klokka.",
      "The arms are simplified from Reid et al. 2019, with one pitch per arm. Seen from above from the north, the Milky Way turns clockwise.",
    )}</p>`;
}
