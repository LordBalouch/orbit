/* ORBIT level 5: «Gudsfingrene». A map of the galaxies made from their redshifts puts each one
   at the distance its speed gives. In a cluster the galaxies rush about at a thousand km/s, so
   on such a map the cluster is drawn out into a long finger that points straight at us: the
   Fingers of God (Jackson 1972). Here a thin slice of the 2MASS Redshift Survey round a
   nearby cluster, seen from the side, with the Earth below. The switch shows the cluster as it
   most likely lies: round, so each member is put as far in front or behind the middle as it is
   to the side of it on the other axis across the sky. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./data.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const HUBBLE = 70;
/** How far round the cluster, Mpc: across the sky, along the line of sight, and the thickness. */
const ACROSS = 12;
const ALONG = 24;
const THICK = 2.5;
/** Members: within this distance of the middle on the sky, Mpc. */
const REACH = 1.5;
const SCALE = 6; // px per Mpc

interface Survey {
  x: number[];
  y: number[];
  z: number[];
}

interface Dot {
  /** Mpc across the sky */
  across: number;
  /** Mpc along the line of sight, from the redshift (away from us is positive) */
  along: number;
  /** Mpc along the line of sight if the cluster is round; only for members */
  round: number | null;
}

export interface Slice {
  dots: Dot[];
  /** How many times longer the finger is than it is wide. */
  stretch: number;
}

/** The unit vectors to a point and across the sky there: u towards it, e1 at right angles to the
    galactic pole and u, e2 at right angles to both. */
export function skyAxes(centre: Vector): [Vector, Vector, Vector] {
  const d = Math.hypot(...centre);
  const u = centre.map((v) => v / d) as Vector;
  const e1Raw: Vector = [-u[1], u[0], 0];
  const e1Len = Math.hypot(...e1Raw) || 1;
  const e1 = e1Raw.map((v) => v / e1Len) as Vector;
  const e2: Vector = [
    u[1] * e1[2] - u[2] * e1[1],
    u[2] * e1[0] - u[0] * e1[2],
    u[0] * e1[1] - u[1] * e1[0],
  ];
  return [u, e1, e2];
}

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const spread = (v: number[]) => {
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  return Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, v.length - 1));
};

/** The galaxies in a thin slice through a cluster at `centre` (Mpc) whose galaxies spread in
    speed by `sigma` km/s. */
export function slice(survey: Survey, centre: Vector, sigma: number): Slice {
  const [u, e1, e2] = skyAxes(centre);
  const deep = (3 * sigma) / HUBBLE;
  const dots: Dot[] = [];
  for (let i = 0; i < survey.x.length; i++) {
    const rel: Vector = [survey.x[i] - centre[0], survey.y[i] - centre[1], survey.z[i] - centre[2]];
    const along = dot(rel, u);
    const across = dot(rel, e1);
    const thick = dot(rel, e2);
    if (Math.abs(along) > ALONG || Math.abs(across) > ACROSS || Math.abs(thick) > THICK) continue;
    const member = Math.hypot(across, thick) < REACH && Math.abs(along) < deep;
    dots.push({ across, along, round: member ? thick : null });
  }
  const members = dots.filter((d) => d.round !== null);
  const wide = spread(members.map((d) => d.across));
  return {
    dots,
    stretch: members.length > 2 && wide > 0 ? spread(members.map((d) => d.along)) / wide : 1,
  };
}

const W = 2 * ACROSS * SCALE + 12;
const H = 2 * ALONG * SCALE + 40;
const CX = W / 2;
const CY = ALONG * SCALE + 8;

function picture(s: Slice, round: boolean): string {
  const dots = s.dots
    .map((d) => {
      const x = (CX + d.across * SCALE).toFixed(1);
      const y = (CY - d.along * SCALE).toFixed(1);
      if (d.round === null) return `<circle class="fg-dot" cx="${x}" cy="${y}" r="1.6"/>`;
      const shift = ((d.along - d.round) * SCALE).toFixed(1);
      return `<circle class="fg-member" cx="${x}" cy="${y}" r="2.2" style="--dy:${shift}px"/>`;
    })
    .join("");
  const bottom = 2 * ALONG * SCALE + 8;
  return `<svg class="fingers${round ? " round" : ""}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Galaksene rundt hopen, sett fra siden", "The galaxies round the cluster, seen from the side")}">
    <rect class="fg-box" x="6" y="8" width="${W - 12}" height="${bottom - 8}"/>${dots}
    <text class="fg-label" x="${CX}" y="${bottom + 13}" text-anchor="middle">↓ ${tr("mot jorda", "towards the Earth")}</text>
    <text class="fg-label" x="${CX}" y="${bottom + 26}" text-anchor="middle">${tr(`${fmt.format(2 * ACROSS * 3.26)} millioner lysår på tvers`, `${fmt.format(2 * ACROSS * 3.26)} million light years across`)}</text>
  </svg>`;
}

/** The box in the panel of a nearby cluster. */
export function fingersHtml(s: Slice, round: boolean): string {
  const members = s.dots.filter((d) => d.round !== null).length;
  const button = (on: boolean, label: string) =>
    `<button type="button" class="btn ghost" data-act="fingers" data-round="${on ? 1 : 0}" aria-pressed="${on === round}">${label}</button>`;
  return `<div class="kicker spaced">${tr("Gudsfingrene", "The Fingers of God")}</div>
    <p class="muted">${tr(
      `Et kart laget fra rødforskyvningen setter hver galakse der farten sier. I en hop farer galaksene rundt med tusen km/s, så på kartet blir hopen en lang finger som peker rett mot oss. Her er en tynn skive rundt hopen, sett fra siden. De ${members} gule er i hopen.`,
      `A map made from the redshifts puts each galaxy where its speed says. In a cluster the galaxies rush about at a thousand km/s, so on the map the cluster becomes a long finger that points straight at us. Here is a thin slice round the cluster, seen from the side. The ${members} yellow ones are in the cluster.`,
    )}</p>
    ${picture(s, round)}
    <div class="row life-presets">
      ${button(false, tr("Kartet fra rødforskyvning", "The map from redshift"))}
      ${button(true, tr("Slik hopen trolig ligger", "How the cluster likely lies"))}
    </div>
    <p>${tr(
      `På kartet er fingeren ${fmt.format(s.stretch)} ganger så lang som den er bred.`,
      `On the map the finger is ${fmt.format(s.stretch)} times as long as it is wide.`,
    )}</p>
    <p class="note">${tr(
      "Hopen er antatt rund: hver galakse er flyttet like langt foran eller bak midten som den ligger til siden på den andre leden over himmelen. Det motsatte skjer i stor skala: galakser som faller inn mot en vegg, gjør den flatere på kartet (Kaiser-effekten). Navnet er fra Jackson 1972. Data fra 2MASS Redshift Survey.",
      "The cluster is taken to be round: each galaxy is moved as far in front of or behind the middle as it lies to the side on the other axis across the sky. The opposite happens on large scales: galaxies falling in towards a wall make it flatter on the map (the Kaiser effect). The name is from Jackson 1972. Data from the 2MASS Redshift Survey.",
    )}</p>`;
}
