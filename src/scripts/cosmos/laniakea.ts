/* ORBIT level 5: «Slik ble Laniakea funnet». In 2014 Brent Tully, Hélène Courtois, Yehuda Hoffman
   and Daniel Pomarède took the measured motions of 8,000 galaxies, worked out the flow of
   matter, and drew it as streams, like rivers to the sea. Where the streams part, like a
   watershed, lies the border of a basin; ours they named Laniakea, "immeasurable heaven" in
   Hawaiian. Here is a toy of the same idea: the pull of the clusters in the catalogue that have
   a measured mass, worked out in the supergalactic plane (the plane where most nearby galaxies
   lie) out to 160 Mpc. Each line follows the pull downhill until it reaches a heavy cluster;
   the lines are coloured by where they end, and our own basin is the bright one. It uses only
   the clusters, not the galaxies or the empty voids that push, so it is a picture of the idea,
   not of the real Laniakea. */

import { tr } from "../shared/language.ts";

const RAD = Math.PI / 180;
const HALF = 160; // Mpc
const GRID = 24;
const STEP = 2.5; // Mpc
const SOFT2 = 20 ** 2;
const SINK = 30; // Mpc: the heavy cluster nearest to where a stream stops, within this
const HEAVY = 1; // 10¹⁴ solar masses

type V3 = [number, number, number];

const unit = (l: number, b: number): V3 => [
  Math.cos(b * RAD) * Math.cos(l * RAD),
  Math.cos(b * RAD) * Math.sin(l * RAD),
  Math.sin(b * RAD),
];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The supergalactic axes in galactic coordinates (de Vaucouleurs): the pole at l = 47.37°,
    b = 6.32°, and SGL = 0 at l = 137.37°, b = 0. */
const SZ = unit(47.37, 6.32);
const SX = unit(137.37, 0);
const SY: V3 = [
  SZ[1] * SX[2] - SZ[2] * SX[1],
  SZ[2] * SX[0] - SZ[0] * SX[2],
  SZ[0] * SX[1] - SZ[1] * SX[0],
];

/** Supergalactic X, Y, Z of a galactic position. */
export const supergalactic = (p: V3): V3 => [dot(p, SX), dot(p, SY), dot(p, SZ)];

interface Lump {
  x: number;
  y: number;
  z: number;
  mass: number;
}

interface Catalogue {
  x: number[];
  y: number[];
  z: number[];
  mass: (number | null)[];
}

/** The clusters with a mass within reach, in supergalactic coordinates. */
export function lumpsOf(c: Catalogue): Lump[] {
  const out: Lump[] = [];
  for (let i = 0; i < c.x.length; i++) {
    const m = c.mass[i];
    if (m === null || m === undefined) continue;
    const [x, y, z] = supergalactic([c.x[i], c.y[i], c.z[i]]);
    if (Math.hypot(x, y, z) < 2.2 * HALF) out.push({ x, y, z, mass: m });
  }
  return out;
}

/** The pull in the plane at (x, y). */
export function pullAt(lumps: Lump[], x: number, y: number): [number, number] {
  let ax = 0;
  let ay = 0;
  for (const l of lumps) {
    const dx = l.x - x;
    const dy = l.y - y;
    const r2 = dx * dx + dy * dy + l.z * l.z + SOFT2;
    const f = l.mass / (r2 * Math.sqrt(r2));
    ax += f * dx;
    ay += f * dy;
  }
  return [ax, ay];
}

interface Stream {
  points: number[];
  /** index of the heavy cluster it ends at, or −1 */
  sink: number;
}

/** Follows the pull downhill from (x, y) until it stands still, and ends at the heavy cluster
    nearest to where it stopped. */
export function follow(lumps: Lump[], heavy: number[], x: number, y: number): Stream {
  const points = [x, y];
  let px = x;
  let py = y;
  for (let n = 0; n < 200; n++) {
    const [ax, ay] = pullAt(lumps, px, py);
    const a = Math.hypot(ax, ay) || 1;
    px += (ax / a) * STEP;
    py += (ay / a) * STEP;
    if (Math.abs(px) > HALF * 1.3 || Math.abs(py) > HALF * 1.3) return { points, sink: -1 };
    points.push(px, py);
    const k = points.length - 22;
    if (k >= 0 && Math.hypot(points[k] - px, points[k + 1] - py) < 2 * STEP) break;
  }
  let sink = -1;
  let best = SINK;
  for (const k of heavy) {
    const d = Math.hypot(lumps[k].x - px, lumps[k].y - py);
    if (d < best) {
      best = d;
      sink = k;
    }
  }
  return { points, sink };
}

export interface Flow {
  streams: Stream[];
  /** where the line from the Milky Way ends */
  ours: number;
  /** that cluster's place in the plane */
  end: [number, number] | null;
}

/** All the streams on a grid over the plane. */
export function flowOf(lumps: Lump[]): Flow {
  const heavy = lumps.flatMap((l, k) => (l.mass >= HEAVY && Math.abs(l.z) < 30 ? [k] : []));
  const streams: Stream[] = [];
  for (let i = 0; i < GRID; i++)
    for (let j = 0; j < GRID; j++) {
      const x = -HALF + ((i + 0.5) / GRID) * 2 * HALF;
      const y = -HALF + ((j + 0.5) / GRID) * 2 * HALF;
      streams.push(follow(lumps, heavy, x, y));
    }
  const ours = follow(lumps, heavy, 0, 0).sink;
  return { streams, ours, end: ours >= 0 ? [lumps[ours].x, lumps[ours].y] : null };
}

const COLOURS = ["#60a5fa", "#f472b6", "#34d399", "#f59e0b", "#a78bfa", "#22d3ee", "#fb7185"];

/** Draws the streams; ours bright, the others dim in their own colours. */
export function paintFlow(
  ctx: CanvasRenderingContext2D,
  f: Flow,
  size: number,
  onlyOurs: boolean,
): void {
  ctx.fillStyle = "#020617";
  ctx.fillRect(0, 0, size, size);
  const px = (v: number) => (v / HALF / 2 + 0.5) * size;
  const sinks = [...new Set(f.streams.map((s) => s.sink))];
  for (const s of f.streams) {
    const ours = s.sink === f.ours && s.sink >= 0;
    if (onlyOurs && !ours) continue;
    ctx.strokeStyle = ours
      ? "rgba(253,224,71,0.85)"
      : `${COLOURS[sinks.indexOf(s.sink) % COLOURS.length]}66`;
    ctx.lineWidth = ours ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(px(s.points[0]), size - px(s.points[1]));
    for (let k = 2; k < s.points.length; k += 2)
      ctx.lineTo(px(s.points[k]), size - px(s.points[k + 1]));
    ctx.stroke();
  }
  if (f.end) {
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px(f.end[0]), size - px(f.end[1]), 12, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 5, 0, 2 * Math.PI);
  ctx.fill();
  ctx.font = "20px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(tr("oss", "us"), size / 2, size / 2 - 12);
}

/** The box. */
export function laniakeaHtml(onlyOurs: boolean): string {
  return `<div class="kicker spaced">${tr("Slik ble Laniakea funnet", "How Laniakea was found")}</div>
    <p class="muted">${tr(
      "I 2014 tok Brent Tully og tre andre de målte bevegelsene til 8 000 galakser og tegnet strømmen av materie, som elver mot havet. Der strømmene skilles, som et vannskille, går grensen for et basseng. Vårt kalte de Laniakea, «umålelig himmel» på hawaiisk. Her er en leke-versjon av samme idé: hver linje følger tyngden nedover til en tung hop. Den gule strømmen er vår: den ender ved Centaurus-hopen, rett ved Den store attraktoren, slik som i det ekte Laniakea.",
      "In 2014 Brent Tully and three others took the measured motions of 8,000 galaxies and drew the flow of matter, like rivers to the sea. Where the streams part, like a watershed, runs the border of a basin. Ours they named Laniakea, «immeasurable heaven» in Hawaiian. Here is a toy version of the same idea: each line follows gravity downhill to a heavy cluster. The yellow stream is ours: it ends at the Centaurus Cluster, right by the Great Attractor, as in the real Laniakea.",
    )}</p>
    <canvas class="lk-flow" width="600" height="600"></canvas>
    <div class="row life-presets">
      <button type="button" class="btn ghost" data-act="laniakea" data-only="0" aria-pressed="${!onlyOurs}">${tr("Alle strømmene", "All the streams")}</button>
      <button type="button" class="btn ghost" data-act="laniakea" data-only="1" aria-pressed="${onlyOurs}">${tr("Bare vårt basseng", "Only our basin")}</button>
    </div>
    <p class="note">${tr(
      "Tully, Courtois, Hoffman og Pomarède 2014 (Nature). Her: det supergalaktiske planet, 320 Mpc (rundt en milliard lysår) på tvers, med tyngden fra hopene i katalogen som har målt masse. Galaksene og tomrommene som presser, er ikke med, så bildet viser idéen, ikke det ekte Laniakea, som er rundt 520 millioner lysår på tvers.",
      "Tully, Courtois, Hoffman and Pomarède 2014 (Nature). Here: the supergalactic plane, 320 Mpc (about a billion light years) across, with the pull of the clusters in the catalogue that have a measured mass. The galaxies and the voids that push are left out, so the picture shows the idea, not the real Laniakea, which is about 520 million light years across.",
    )}</p>`;
}
