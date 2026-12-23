/* ORBIT level 4: «Kast en stjerne ut». Jack Hills worked out in 1988 that when a pair of stars
   comes too close to a giant black hole, the hole can pull them apart: one is caught on a tight
   orbit, and the other is flung away with the energy it lost, at thousands of km/s. In 2019 the
   star S5-HVS1 was found racing out of the Milky Way at 1755 km/s, thrown out of the centre
   4.8 million years ago (Koposov et al. 2020). Here two stars of one solar mass each, 0.1 AU apart,
   fall in from 150 AU towards a black hole of 4.3 million suns (Sgr A*), on a parabolic path that
   comes closest at the chosen share of the tidal radius, r_t = a·(M/m)^⅓. Three bodies, the hole
   held still, Runge–Kutta with a step that shrinks when anything is close. AU and years. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const G = 39.478; // AU³ per sun per year²
const HOLE = 4.3e6;
const STAR = 1;
const SEP = 0.1;
const START = 150;
const KMS_PER_AU_YR = 4.7406;
/** Years the run lasts, and the frames kept for drawing. */
const DURATION = 0.6;
const FRAMES = 900;
const VIEW = 1500; // AU from the hole to the edge of the picture
const SOFT_AU = 8; // the picture is logarithmic in distance beyond about this

/** Where a pair of stars is pulled apart, AU from the hole. */
export const TIDAL_AU = SEP * Math.cbrt(HOLE / (2 * STAR));

type State = number[];

/** Pull on both stars from the hole and from each other. */
function rates(s: State): State {
  const [x1, y1, vx1, vy1, x2, y2, vx2, vy2] = s;
  const r1 = Math.hypot(x1, y1) ** 3;
  const r2 = Math.hypot(x2, y2) ** 3;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const d3 = Math.hypot(dx, dy) ** 3;
  return [
    vx1,
    vy1,
    (-G * HOLE * x1) / r1 + (G * STAR * dx) / d3,
    (-G * HOLE * y1) / r1 + (G * STAR * dy) / d3,
    vx2,
    vy2,
    (-G * HOLE * x2) / r2 - (G * STAR * dx) / d3,
    (-G * HOLE * y2) / r2 - (G * STAR * dy) / d3,
  ];
}

function rk4(s: State, dt: number): State {
  const k1 = rates(s);
  const k2 = rates(s.map((v, i) => v + (dt / 2) * k1[i]));
  const k3 = rates(s.map((v, i) => v + (dt / 2) * k2[i]));
  const k4 = rates(s.map((v, i) => v + dt * k3[i]));
  return s.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

/** Speed far away (km/s) if a star is free of the hole, or null if it is caught. */
function escapeSpeed(x: number, y: number, vx: number, vy: number): number | null {
  const e = 0.5 * (vx * vx + vy * vy) - (G * HOLE) / Math.hypot(x, y);
  return e > 0 ? Math.sqrt(2 * e) * KMS_PER_AU_YR : null;
}

export interface HillsRun {
  /** x1, y1, x2, y2 for each frame. */
  frames: number[][];
  outcome: "split" | "pair" | "both";
  /** Speed of the star thrown out, km/s, and which of the two it is. */
  thrown: number | null;
  who: number;
  closest: number;
}

/** Send a pair in, coming closest at this share of the tidal radius, turned to this phase. */
export function runHills(share: number, phase: number): HillsRun {
  const q = share * TIDAL_AU;
  const f = -Math.acos((2 * q) / START - 1);
  const h = Math.sqrt(2 * G * HOLE * q);
  const vr = ((G * HOLE) / h) * Math.sin(f);
  const vt = h / START;
  const cx = START * Math.cos(f);
  const cy = START * Math.sin(f);
  const cvx = vr * Math.cos(f) - vt * Math.sin(f);
  const cvy = vr * Math.sin(f) + vt * Math.cos(f);
  const vo = Math.sqrt((G * 2 * STAR) / SEP) / 2;
  const c = Math.cos(phase);
  const n = Math.sin(phase);
  let s: State = [
    cx + (SEP / 2) * c,
    cy + (SEP / 2) * n,
    cvx - vo * n,
    cvy + vo * c,
    cx - (SEP / 2) * c,
    cy - (SEP / 2) * n,
    cvx + vo * n,
    cvy - vo * c,
  ];
  const frames: number[][] = [[s[0], s[1], s[4], s[5]]];
  let t = 0;
  let closest = START;
  for (let steps = 0; t < DURATION && steps < 200_000; steps++) {
    const d = Math.hypot(s[4] - s[0], s[5] - s[1]);
    const near = Math.min(Math.hypot(s[0], s[1]), Math.hypot(s[4], s[5]));
    closest = Math.min(closest, near);
    const dt = Math.min(
      (0.02 * d ** 1.5) / Math.sqrt(G * 2 * STAR),
      (0.02 * near ** 1.5) / Math.sqrt(G * HOLE),
    );
    s = rk4(s, dt);
    t += dt;
    while (frames.length * (DURATION / FRAMES) <= t && frames.length <= FRAMES)
      frames.push([s[0], s[1], s[4], s[5]]);
  }
  const free1 = escapeSpeed(s[0], s[1], s[2], s[3]);
  const free2 = escapeSpeed(s[4], s[5], s[6], s[7]);
  const apart = Math.hypot(s[4] - s[0], s[5] - s[1]);
  if (apart < 2) return { frames, outcome: "pair", thrown: null, who: -1, closest };
  if (free1 !== null && free2 !== null)
    return { frames, outcome: "both", thrown: null, who: -1, closest };
  return { frames, outcome: "split", thrown: free1 ?? free2, who: free1 === null ? 1 : 0, closest };
}

export function paintHills(
  ctx: CanvasRenderingContext2D,
  run: HillsRun | null,
  frame: number,
  size: number,
): void {
  const c = size / 2;
  // Distance from the hole on a log scale, so 10 AU and 1000 AU both fit; directions are kept.
  const span = Math.log1p(VIEW / SOFT_AU);
  const radius = (r: number) => ((c - 6) * Math.log1p(r / SOFT_AU)) / span;
  const sx = (x: number, y: number) => c + (x / (Math.hypot(x, y) || 1)) * radius(Math.hypot(x, y));
  const sy = (x: number, y: number) => c - (y / (Math.hypot(x, y) || 1)) * radius(Math.hypot(x, y));
  ctx.fillStyle = "#03060d";
  ctx.fillRect(0, 0, size, size);
  // The tidal radius, and the hole.
  ctx.strokeStyle = "rgba(248,113,113,0.35)";
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.arc(c, c, radius(TIDAL_AU), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = "10px system-ui, sans-serif";
  ctx.strokeStyle = "rgba(226,232,240,0.12)";
  ctx.fillStyle = "rgba(226,232,240,0.5)";
  for (const r of [100, 1000]) {
    ctx.beginPath();
    ctx.arc(c, c, radius(r), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillText(`${r} AU`, c + 3, c - radius(r) + 12);
  }
  ctx.fillStyle = "#000";
  ctx.strokeStyle = "#fbbf24";
  ctx.beginPath();
  ctx.arc(c, c, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = "11px system-ui, sans-serif";
  ctx.fillStyle = "rgba(226,232,240,0.8)";
  ctx.font = "11px system-ui, sans-serif";
  ctx.fillStyle = "rgba(226,232,240,0.85)";
  ctx.fillText("Sgr A*", c + 8, c - 8);
  if (!run) return;
  const last = Math.min(frame, run.frames.length - 1);
  const colours = ["125,211,252", "251,146,60"];
  for (const who of [0, 1]) {
    ctx.strokeStyle = `rgba(${colours[who]},0.6)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i <= last; i++) {
      const p = run.frames[i];
      const x = sx(p[who * 2], p[who * 2 + 1]);
      const y = sy(p[who * 2], p[who * 2 + 1]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    const p = run.frames[last];
    ctx.fillStyle = `rgb(${colours[who]})`;
    ctx.beginPath();
    const px = sx(p[who * 2], p[who * 2 + 1]);
    const py = sy(p[who * 2], p[who * 2 + 1]);
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
    if (last === run.frames.length - 1 && run.who >= 0) {
      const x = 10 + (who === run.who ? 0 : 90);
      ctx.beginPath();
      ctx.arc(x + 4, size - 14, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText(
        who === run.who ? tr("skutt ut", "flung out") : tr("fanget", "caught"),
        x + 12,
        size - 10,
      );
    }
  }
}

/** The text under the picture, once the run has played. */
export function hillsOut(run: HillsRun | null, share: number): string {
  const rows = `<tr><td>${tr("Nærmest hullet", "Closest to the hole")}</td><td>${fmt.format(share * TIDAL_AU)} AU</td></tr>`;
  if (!run) return `<table class="travel">${rows}</table>`;
  const verdict =
    run.outcome === "pair"
      ? tr(
          "Paret overlevde. Det kom ikke nær nok til at hullet rev dem fra hverandre.",
          "The pair survived. It did not come close enough for the hole to pull them apart.",
        )
      : run.outcome === "both"
        ? tr("Begge stjernene slapp unna hver for seg.", "Both stars got away on their own.")
        : tr(
            `Revet fra hverandre! Den ene er fanget i bane rundt hullet, som stjernene som går rundt Sgr A* i dag. Den andre er skutt ut med ${fmt.format(run.thrown ?? 0)} km/s, ${fmt.format((run.thrown ?? 0) / 230)} ganger så fort som Sola går rundt galaksen.`,
            `Pulled apart! One is caught in orbit round the hole, like the stars that circle Sgr A* today. The other is flung out at ${fmt.format(run.thrown ?? 0)} km/s, ${fmt.format((run.thrown ?? 0) / 230)} times as fast as the Sun goes round the galaxy.`,
          );
  return `<table class="travel">${rows}
    <tr><td>${tr("Skutt ut med", "Flung out at")}</td><td>${run.thrown === null ? "–" : `${fmt.format(run.thrown)} km/s`}</td></tr></table>
    <p class="note">${verdict}</p>`;
}

/** The box. */
export function hillsHtml(share: number, run: HillsRun | null): string {
  return `<div class="kicker spaced">${tr("Kast en stjerne ut", "Throw a star out")}</div>
    <p class="muted">${tr(
      "Send et stjernepar mot det svarte hullet i sentrum. Kommer det innenfor den stiplede ringen, river hullet stjernene fra hverandre: den ene blir fanget, og den andre skytes ut av galaksen.",
      "Send a pair of stars at the black hole in the centre. If it comes inside the dashed ring, the hole pulls the stars apart: one is caught, and the other is shot out of the galaxy.",
    )}</p>
    <canvas class="web-sim hills-sim" width="300" height="300"></canvas>
    <label class="roche-slider"><span>${tr("Hvor nær hullet paret kommer", "How close the pair comes to the hole")}</span><input type="range" min="20" max="250" step="5" value="${Math.round(share * 100)}" data-hills/></label>
    <div class="row"><button type="button" class="btn" data-act="hills-go">${tr("Send inn et par", "Send in a pair")}</button></div>
    <div data-hills-out>${hillsOut(run, share)}</div>
    <p class="note">${tr(
      "Jack Hills regnet ut dette i 1988. I 2019 ble stjerna S5-HVS1 funnet på vei ut av Melkeveien med 1755 km/s. Den ble kastet ut fra sentrum for 4,8 millioner år siden og kommer aldri tilbake. Hvert par går forskjellig, for stjernene står ulikt når de kommer.",
      "Jack Hills worked this out in 1988. In 2019 the star S5-HVS1 was found on its way out of the Milky Way at 1755 km/s. It was thrown out of the centre 4.8 million years ago and will never come back. Each pair goes differently, for the stars stand differently when they arrive.",
    )}</p>`;
}
