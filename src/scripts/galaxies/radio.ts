/* ORBIT level 4: «Bygg en radioantenne». Cold hydrogen gas sends out radio waves 21 cm long, and
   they go straight through the dust that hides the rest of the Milky Way. Point the antenna along
   a galactic longitude and the spectrum shows a peak for each arm the line of sight crosses,
   moved by the speed of the gas towards or away from us. With a flat rotation curve (236 km/s,
   Reid et al. 2019) that speed is v = V₀ sin l (R₀/R − 1), which tells how far from the centre
   the gas is. Sweep the sky and the map fills in, as it did for Oort, Kerr and Westerhout in
   1958. Inside the Sun's orbit each speed fits two distances, which astronomers had to sort out
   in other ways; here the gas is drawn where it really is. */

import { LOCALE, tr } from "../shared/language.ts";
import { ARMS, R_SUN, armRadius } from "./you-are-here.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const DEG = Math.PI / 180;
const V0 = 236;
const EDGE = 15; // kpc, where the gas thins out
const WIDTH = 0.35; // kpc, half-width of an arm
const REACH = 22; // kpc along the line of sight
const DD = 0.05;
export const V_MAX = 160;
const BIN = 2;

/** Where a point d kpc out along longitude l lies, kpc from the centre (as in «Du er her»). */
const at = (l: number, d: number): [number, number] => [
  d * Math.sin(l * DEG),
  R_SUN - d * Math.cos(l * DEG),
];

/** How much hydrogen there is at a point, 0–1: the arms, and a thin layer between. */
export function gasAt(x: number, y: number): number {
  const r = Math.hypot(x, y);
  if (r > EDGE || r < 3) return 0;
  const beta = Math.atan2(x, y) / DEG;
  let sum = 0.08;
  for (const arm of ARMS)
    for (const turn of [-360, 0, 360]) {
      const b = beta + turn;
      // Fade the arm out over 30° at each end.
      const fade = Math.min(1, (b - arm.from + 20) / 30, (arm.to + 20 - b) / 30);
      if (fade <= 0) continue;
      const gap = (r - armRadius(arm, b)) / WIDTH;
      sum += fade * Math.exp(-gap * gap);
    }
  return Math.min(1, sum);
}

/** Speed of the gas towards (−) or away from (+) us, km/s, d kpc out along longitude l. */
export function radialSpeed(l: number, d: number): number {
  const [x, y] = at(l, d);
  return V0 * Math.sin(l * DEG) * (R_SUN / Math.hypot(x, y) - 1);
}

/** The 21 cm spectrum along longitude l: how much gas at each speed, −V_MAX to V_MAX. */
export function spectrum(l: number): number[] {
  const bins = Array.from({ length: (2 * V_MAX) / BIN + 1 }, () => 0);
  for (let d = DD; d < REACH; d += DD) {
    const [x, y] = at(l, d);
    const gas = gasAt(x, y);
    if (gas === 0) continue;
    const v = radialSpeed(l, d);
    // The gas is warm and stirred, so each bit is smeared over about ±8 km/s.
    for (let k = -4; k <= 4; k++) {
      const i = Math.round((v + V_MAX) / BIN) + k;
      if (i >= 0 && i < bins.length) bins[i] += gas * Math.exp(-((k * BIN) ** 2) / 64);
    }
  }
  return bins;
}

/** The peaks of a spectrum: speeds where it is higher than around it, and clearly above the floor. */
export function peaks(bins: number[]): number[] {
  const top = Math.max(...bins);
  const out: number[] = [];
  for (let i = 3; i < bins.length - 3; i++) {
    const v = bins[i];
    if (v < top * 0.25) continue;
    let highest = true;
    for (let k = -3; k <= 3; k++) if (bins[i + k] > v) highest = false;
    if (highest && (out.length === 0 || i * BIN - V_MAX - out[out.length - 1] > 6))
      out.push(i * BIN - V_MAX);
  }
  return out;
}

function spectrumSvg(l: number): string {
  const bins = spectrum(l);
  const top = Math.max(...bins, 1e-9);
  const W = 300;
  const H = 110;
  const L = 8;
  const R = W - 8;
  const base = H - 20;
  const x = (v: number) => L + ((v + V_MAX) / (2 * V_MAX)) * (R - L);
  const pts = bins
    .map((b, i) => `${x(i * BIN - V_MAX).toFixed(1)},${(base - (b / top) * 70).toFixed(1)}`)
    .join(" ");
  const ticks = [-150, -100, -50, 0, 50, 100, 150]
    .map(
      (v) =>
        `<line x1="${x(v)}" x2="${x(v)}" y1="${base}" y2="${base + 4}" class="radio-axis"/><text x="${x(v)}" y="${H - 4}" text-anchor="middle" class="rc-tick">${v}</text>`,
    )
    .join("");
  const marks = peaks(bins)
    .map((v) => `<line x1="${x(v)}" x2="${x(v)}" y1="10" y2="${base}" class="radio-peak"/>`)
    .join("");
  return `<svg class="radio-spec" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("21 cm-spekteret", "The 21 cm spectrum")}">
    ${marks}<polyline points="${pts}" class="radio-line"/>
    <line x1="${L}" x2="${R}" y1="${base}" y2="${base}" class="radio-axis"/>${ticks}
    <text x="${L}" y="10" class="rc-tick">${tr("mot oss", "towards us")}</text>
    <text x="${R}" y="10" text-anchor="end" class="rc-tick">${tr("bort fra oss, km/s", "away from us, km/s")}</text></svg>`;
}

/** The part that changes with the slider. */
export function radioOut(l: number, scanned: number): string {
  const n = peaks(spectrum(l)).length;
  return `${spectrumSvg(l)}<table class="travel">
    <tr><td>${tr("Antennen peker mot", "The antenna points at")}</td><td>l = ${fmt.format(l)}°</td></tr>
    <tr><td>${tr("Armer langs siktlinja", "Arms along the line of sight")}</td><td>${n}</td></tr>
    <tr><td>${tr("Himmel lyttet til", "Sky listened to")}</td><td>${fmt.format((scanned / 360) * 100)} %</td></tr></table>`;
}

export function paintRadio(
  ctx: CanvasRenderingContext2D,
  scanned: ReadonlySet<number>,
  l: number,
  arms: boolean,
  size: number,
): void {
  const c = size / 2;
  const k = c / 16;
  const sx = (x: number) => c - x * k;
  const sy = (y: number) => c + y * k;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#03060d";
  ctx.fillRect(0, 0, size, size);
  for (const s of scanned)
    for (let d = 0.1; d < REACH; d += 0.1) {
      const [x, y] = at(s, d);
      const gas = gasAt(x, y);
      if (gas < 0.1) continue;
      ctx.fillStyle = `rgba(125,211,252,${(gas * 0.9).toFixed(2)})`;
      ctx.fillRect(sx(x) - 1, sy(y) - 1, 2.2, 2.2);
    }
  if (arms) {
    ctx.strokeStyle = "rgba(251,191,36,0.6)";
    ctx.lineWidth = 1.2;
    for (const arm of ARMS) {
      ctx.beginPath();
      let first = true;
      for (let b = arm.from; b <= arm.to; b += 3) {
        const r = armRadius(arm, b);
        if (r > EDGE || r < 3) continue;
        const px = sx(r * Math.sin(b * DEG));
        const py = sy(r * Math.cos(b * DEG));
        if (first) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        first = false;
      }
      ctx.stroke();
    }
  }
  const [ex, ey] = at(l, REACH);
  ctx.strokeStyle = "rgba(248,113,113,0.8)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx(0), sy(R_SUN));
  ctx.lineTo(sx(ex), sy(ey));
  ctx.stroke();
  ctx.fillStyle = "rgba(255,226,170,0.9)";
  ctx.beginPath();
  ctx.arc(sx(0), sy(0), 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.arc(sx(0), sy(R_SUN), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "11px system-ui, sans-serif";
  ctx.fillStyle = "rgba(226,232,240,0.85)";
  ctx.fillText(tr("Sola", "the Sun"), sx(0) + 7, sy(R_SUN) + 14);
  ctx.fillText(tr("sentrum", "centre"), sx(0) + 6, sy(0) - 6);
}

/** The box. */
export function radioHtml(l: number, scanned: number, sweeping: boolean, arms: boolean): string {
  return `<div class="kicker spaced">${tr("Bygg en radioantenne", "Build a radio antenna")}</div>
    <p class="muted">${tr(
      "Kald hydrogengass sender ut radiobølger som er 21 cm lange, og de går rett gjennom støvet. Pek antennen rundt i Melkeveiens plan. Hver topp i spekteret er en arm, og farten forteller hvor langt unna den er. Lytt til hele himmelen, så tegner kartet seg.",
      "Cold hydrogen gas sends out radio waves 21 cm long, and they go straight through the dust. Point the antenna round the plane of the Milky Way. Each peak in the spectrum is an arm, and the speed tells how far away it is. Listen to the whole sky, and the map draws itself.",
    )}</p>
    <label class="roche-slider"><span>${tr("Galaktisk lengde", "Galactic longitude")}</span><input type="range" min="0" max="359" step="1" value="${l}" data-radio/></label>
    <div data-radio-out>${radioOut(l, scanned)}</div>
    <canvas class="web-sim radio-sim" width="300" height="300"></canvas>
    <div class="row"><button type="button" class="btn" data-act="radio-sweep">${sweeping ? tr("Stopp", "Stop") : tr("Sveip hele himmelen", "Sweep the whole sky")}</button><button type="button" class="btn ghost" data-act="radio-arms" aria-pressed="${arms}">${tr("Vis armene", "Show the arms")}</button></div>
    <p class="note">${tr(
      "Jan Oort, Frank Kerr og Gart Westerhout satte sammen det første kartet over spiralarmene slik i 1958, med radioteleskoper i Nederland og Australia. Innenfor Solas bane passer hver fart med to avstander, så de måtte gjette hvilken. Her er gassen tegnet der den faktisk er.",
      "Jan Oort, Frank Kerr and Gart Westerhout put together the first map of the spiral arms this way in 1958, with radio telescopes in the Netherlands and Australia. Inside the Sun's orbit each speed fits two distances, so they had to guess which. Here the gas is drawn where it really is.",
    )}</p>`;
}
