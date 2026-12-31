/* ORBIT, theme: the distance ladder. The moving drawing for each rung, between the card and the
   ladder. Each drawing reads the state the controls set and the time in seconds. */

import { LIGHT_SPEED_KMS } from "../cosmos/cosmology.ts";
import { tr } from "../shared/language.ts";
import { PREFERS_STILL } from "../shared/environment.ts";
import { jdOf, lunarPosition } from "../solar-system/kepler.ts";
import {
  AU_KM,
  EARTH_RADIUS_KM,
  H0_LADDER,
  H0_PLANCK,
  MOON_RADIUS_KM,
  SPECTRAL_LINES,
  SUPERNOVA_MAGNITUDE,
  apparentMagnitude,
  chordGapArcsec,
  sunOverMoon,
  leavitt,
  shifted,
  type RungKey,
} from "./ladder.ts";
import { fmt, fmt0, fmt1, fmt2 } from "./format.ts";

export interface LadderState {
  /** The rung shown, 0 to 7. */
  rung: number;
  /** Rung 0: the angle of the shadow at Alexandria, and the angle between the Moon and the Sun
      at half Moon (degrees). */
  shadowDeg: number;
  halfMoonDeg: number;
  /** The gap between the two chords across the Sun at the transit of Venus (arc seconds). */
  transitGap: number;
  /** When the last laser pulse left, in seconds of page time. */
  pulseAt: number;
  parallaxLy: number;
  cepheidDays: number;
  supernovaLy: number;
  redshift: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface TextStyle {
  size?: number;
  color?: string;
  align?: CanvasTextAlign;
}

/** A 2D context with the few shapes the drawings use. */
export class Painter {
  readonly ctx: CanvasRenderingContext2D;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  text(
    s: string,
    x: number,
    y: number,
    { size = 12, color = "#94a3b8", align = "left" }: TextStyle = {},
  ): void {
    const { ctx } = this;
    ctx.font = `${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    ctx.fillText(s, x, y);
  }

  /** A ball lit from the upper left. */
  disc(x: number, y: number, r: number, inner: string, outer: string): void {
    const { ctx } = this;
    const gradient = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    gradient.addColorStop(0, inner);
    gradient.addColorStop(1, outer);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  glow(x: number, y: number, r: number, color: string, alpha = 1): void {
    const { ctx } = this;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = alpha;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  line(x0: number, y0: number, x1: number, y1: number, color: string, dash: number[] = []): void {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

/** The same scattered points each frame. */
function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const FAR_STARS = (() => {
  const random = seededRandom(7);
  return Array.from({ length: 70 }, () => ({
    u: random(),
    v: random(),
    alpha: 0.3 + random() * 0.7,
  }));
})();

// ---------- rung 0: antiquity ----------
const RAD = Math.PI / 180;
const SUNLIGHT = "rgba(253,224,71,0.55)";
const ANGLE_ZOOM = 3;

/** An arc for an angle at a point, with its label. */
function angleMark(
  p: Painter,
  x: number,
  y: number,
  r: number,
  from: number,
  to: number,
  label: string,
): void {
  const { ctx } = p;
  ctx.strokeStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(x, y, r, Math.min(from, to), Math.max(from, to));
  ctx.stroke();
  if (!label) return;
  const mid = (from + to) / 2;
  p.text(label, x + (r + 14) * Math.cos(mid), y + (r + 14) * Math.sin(mid) + 4, {
    align: "center",
    color: "#fde68a",
  });
}

/** Eratosthenes: parallel sunlight, a well at Syene with no shadow, a stick at Alexandria. */
function drawEratosthenes(p: Painter, b: Box, state: LadderState): void {
  const { ctx } = p;
  const R = Math.min(b.w * 0.45, b.h * 0.45);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h * 0.34 + R;
  const top = b.y + 30;
  p.text(tr("Eratosthenes, ca. 240 f.Kr.", "Eratosthenes, c. 240 BC"), b.x, b.y + 4, {
    color: "#e7c98a",
  });
  p.text(tr("sollyset kommer parallelt", "the sunlight arrives parallel"), b.x, b.y + 20, {
    size: 10.5,
  });
  const surfaceY = (x: number) => cy - Math.sqrt(Math.max(0, R * R - (x - cx) ** 2));
  for (let x = cx - R * 0.95; x <= cx + R * 0.95; x += R / 4)
    p.line(x, top, x, surfaceY(x), "rgba(253,224,71,0.18)");
  // The Earth, cut off at the bottom of the box.
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x - 40, b.y, b.w + 80, b.h);
  ctx.clip();
  p.disc(cx, cy, R, "#3b82f6", "#0b1f4d");
  ctx.restore();
  // Syene straight below the Sun; Alexandria the shadow angle to the north (left), drawn three
  // times larger so it can be seen.
  const theta = -90 * RAD - ANGLE_ZOOM * state.shadowDeg * RAD;
  const sx = cx;
  const sy = cy - R;
  const ax = cx + R * Math.cos(theta);
  const ay = cy + R * Math.sin(theta);
  const stick = Math.max(30, R * 0.3);
  const tx = cx + (R + stick) * Math.cos(theta);
  const ty = cy + (R + stick) * Math.sin(theta);
  const gx = tx;
  const gy = surfaceY(gx);
  // The rays that matter: down the well, and past the top of the stick.
  ctx.lineWidth = 1.6;
  p.line(sx, top, sx, sy, SUNLIGHT);
  p.line(tx, top, gx, gy, SUNLIGHT);
  ctx.lineWidth = 1;
  p.line(sx, sy, cx, cy, "rgba(226,232,240,0.45)", [4, 4]);
  p.line(ax, ay, cx, cy, "rgba(226,232,240,0.45)", [4, 4]);
  ctx.fillStyle = "rgba(2,6,23,0.75)";
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(tx, ty);
  ctx.lineTo(gx, gy);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 2.5;
  p.line(ax, ay, tx, ty, "#f8fafc");
  ctx.lineWidth = 1;
  ctx.fillStyle = "#020617";
  ctx.fillRect(sx - 3, sy - 1, 6, 9);
  const deg = `${fmt1.format(state.shadowDeg)}°`;
  angleMark(p, cx, cy, Math.min(46, R * 0.35), -90 * RAD, theta, deg);
  angleMark(p, tx, ty, 20, 90 * RAD, 90 * RAD + (theta + 90 * RAD), "");
  p.text("Syene", sx + 8, sy - 8, { color: "#e2e8f0" });
  // The labels beside the stick, on the side where there is room.
  const room = tx - b.x > 120;
  const lx = room ? tx - 12 : tx + 12;
  const align = room ? "right" : "left";
  p.text("Alexandria", lx, ty - 8, { align, color: "#e2e8f0" });
  p.text(tr(`skygge ${deg}`, `shadow ${deg}`), lx, ty + 12, { align, color: "#fde68a" });
  p.text(tr("5 000 stadier", "5,000 stadia"), (sx + tx) / 2, ty - 34, {
    align: "center",
    size: 10.5,
  });
}

/** Aristarchus: at half Moon the angle at the Moon is a right angle, so the angle at the Earth
    between the Moon and the Sun says how much further the Sun is. */
function drawAristarchus(p: Painter, b: Box, t: number, state: LadderState): void {
  const { ctx } = p;
  p.text(tr("Aristarkhos, ca. 270 f.Kr.", "Aristarchus, c. 270 BC"), b.x, b.y + 4, {
    color: "#e7c98a",
  });
  p.text(tr("vinkelen ved halvmåne", "the angle at half Moon"), b.x, b.y + 20, { size: 10.5 });
  const ex = b.x + 30;
  const ey = b.y + b.h - 40;
  const dm = b.h * 0.6;
  const mx = ex;
  const my = ey - dm;
  const h = state.halfMoonDeg * RAD;
  const right = b.x + b.w - 10;
  const sunX = ex + dm * Math.tan(h);
  const onScreen = sunX <= right - 20;
  const endX = onScreen ? sunX : right;
  // Earth to Moon, Moon toward the Sun, Earth toward the Sun.
  p.line(ex, ey, mx, my, "rgba(226,232,240,0.6)");
  p.line(mx, my, endX, my, SUNLIGHT);
  const along = (endX - ex) / Math.sin(h);
  p.line(ex, ey, ex + along * Math.sin(h), ey - along * Math.cos(h), SUNLIGHT, [5, 4]);
  ctx.strokeStyle = "rgba(226,232,240,0.6)";
  ctx.strokeRect(mx, my, 10, 10);
  angleMark(p, ex, ey, 34, -90 * RAD, -90 * RAD + h, `${fmt2.format(state.halfMoonDeg)}°`);
  p.disc(ex, ey, 9, "#7dd3fc", "#1d4ed8");
  // The Moon, lit on the side toward the Sun.
  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.arc(mx, my, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e5e7eb";
  ctx.beginPath();
  ctx.arc(mx, my, 9, -Math.PI / 2, Math.PI / 2);
  ctx.fill();
  p.text(tr("Jorda", "Earth"), ex, ey + 26, { align: "center" });
  p.text(tr("halvmåne", "half Moon"), mx + 16, my + 26);
  const times = fmt.format(sunOverMoon(state.halfMoonDeg));
  if (onScreen) {
    p.glow(sunX, my, 26, "rgba(253,224,71,0.8)");
    p.disc(sunX, my, 8, "#fef9c3", "#f59e0b");
  } else {
    const pulse = PREFERS_STILL ? 0 : 4 * Math.sin(t * 3);
    p.text("→", right - 6 + pulse, my + 5, { size: 18, color: "#fde68a", align: "right" });
  }
  p.text(
    tr(`Sola: ${times} ganger så langt som Månen`, `the Sun: ${times} times as far as the Moon`),
    Math.min(endX, right) - (onScreen ? 0 : 26),
    my - 14,
    { align: "right", color: "#fde68a" },
  );
}

function drawAncient(p: Painter, b: Box, t: number, state: LadderState): void {
  const half = b.w / 2;
  drawEratosthenes(p, { x: b.x, y: b.y, w: half - 20, h: b.h }, state);
  drawAristarchus(p, { x: b.x + half + 20, y: b.y, w: half - 20, h: b.h }, t, state);
}

// ---------- the transit of Venus ----------
const SUN_RADIUS_ARCSEC = 945;
const GAP_ZOOM = 8;

function drawTransit(p: Painter, b: Box, t: number, state: LadderState): void {
  const { ctx } = p;
  // The Sun on the right, the Earth on the left.
  const R = Math.min(b.h * 0.3, b.w * 0.22);
  const sx = b.x + b.w - R - 20;
  const sy = b.y + b.h * 0.5;
  const ex = b.x + 70;
  const ey = sy + R * 0.3;
  const er = 34;
  p.glow(sx, sy, R * 1.35, "rgba(251,146,60,0.35)");
  p.disc(sx, sy, R, "#fff7d6", "#ea580c");
  p.text(tr("Sola", "the Sun"), sx, sy - R - 16, { align: "center" });
  p.disc(ex, ey, er, "#7dd3fc", "#1d4ed8");
  // The observers sit as far apart as the true gap over 2.61, so the sight lines cross where
  // Venus is when the Sun is at its true distance: 28 % of the way.
  const scale = (R * GAP_ZOOM) / SUN_RADIUS_ARCSEC;
  const baseline = (chordGapArcsec(AU_KM) * scale) / (1 / (1 - 0.7233) - 1);
  const limb = (dy: number) => ex + Math.sqrt(Math.max(0, er * er - dy * dy));
  const north = { x: limb(baseline / 2), y: ey - baseline / 2 };
  const south = { x: limb(baseline / 2), y: ey + baseline / 2 };
  // The two chords: the northern observer sees Venus further south on the Sun.
  const half = (state.transitGap * scale) / 2;
  const middle = ey;
  const along = PREFERS_STILL ? 0.5 : (t / 12) % 1;
  const spots = [
    { from: north, y: middle + half, color: "#86efac", line: "rgba(134,239,172,0.45)" },
    { from: south, y: middle - half, color: "#fde68a", line: "rgba(253,230,138,0.45)" },
  ].map((chord) => {
    const w = Math.sqrt(Math.max(0, R * R - (chord.y - sy) ** 2));
    p.line(sx - w, chord.y, sx + w, chord.y, chord.color, [3, 4]);
    const x = sx - w + 2 * w * along;
    p.line(chord.from.x, chord.from.y, x, chord.y, chord.line);
    ctx.fillStyle = "#0b1020";
    ctx.beginPath();
    ctx.arc(x, chord.y, Math.max(3.5, R * 0.03), 0, Math.PI * 2);
    ctx.fill();
    p.disc(chord.from.x, chord.from.y, 4, "#ffffff", chord.color);
    return { x, y: chord.y };
  });
  // Venus is where the two sight lines cross.
  const [a1, b1] = [north, spots[0]];
  const [a2, b2] = [south, spots[1]];
  const d = (b1.x - a1.x) * (b2.y - a2.y) - (b1.y - a1.y) * (b2.x - a2.x);
  if (Math.abs(d) > 1e-6) {
    const u = ((a2.x - a1.x) * (b2.y - a2.y) - (a2.y - a1.y) * (b2.x - a2.x)) / d;
    const vx = a1.x + u * (b1.x - a1.x);
    const vy = a1.y + u * (b1.y - a1.y);
    p.disc(vx, vy, 7, "#fef3c7", "#a16207");
    p.text("Venus", vx, vy - 14, { align: "center", color: "#fef3c7" });
  }
  p.text("Vardø", ex - er - 8, north.y, { align: "right", color: "#86efac" });
  p.text("Tahiti", ex - er - 8, south.y + 12, { align: "right", color: "#fde68a" });
  p.text(tr("sett fra Vardø", "seen from Vardø"), sx, middle + half + 18, {
    align: "center",
    color: "#166534",
  });
  p.text(tr("sett fra Tahiti", "seen from Tahiti"), sx, middle - half - 8, {
    align: "center",
    color: "#92400e",
  });
}

// ---------- rung 1: laser ----------
/** The distance to the Moon right now, centre to centre (km). */
export function moonKm(): number {
  const [x, y, z] = lunarPosition(jdOf(Date.now()));
  return Math.hypot(x, y, z) * AU_KM;
}
export const moonSurfaceKm = (centres: number) => centres - EARTH_RADIUS_KM - MOON_RADIUS_KM;

function drawLaser(p: Painter, b: Box, t: number, state: LadderState): void {
  const { ctx } = p;
  const centres = moonKm();
  const surface = moonSurfaceKm(centres);
  const span = b.w - 80;
  const y = b.y + b.h * 0.45;
  const earthR = Math.max(3, (span * EARTH_RADIUS_KM) / centres);
  const moonR = Math.max(1.5, (span * MOON_RADIUS_KM) / centres);
  const ex = b.x + 40;
  const mx = ex + span;
  p.disc(ex, y, earthR, "#7dd3fc", "#1e3a8a");
  p.disc(mx, y, moonR, "#e5e7eb", "#52525b");
  p.text(tr("Jorda", "Earth"), ex, y + earthR + 18, { align: "center" });
  p.text(tr("Månen", "the Moon"), mx, y + moonR + 18, { align: "center" });
  // The pulse: one way takes surface / c seconds, in real time.
  const oneWay = surface / LIGHT_SPEED_KMS;
  const elapsed = t - state.pulseAt;
  const along =
    elapsed < oneWay ? elapsed / oneWay : elapsed < 2 * oneWay ? 2 - elapsed / oneWay : -1;
  if (along >= 0) {
    const px = ex + earthR + (mx - moonR - ex - earthR) * along;
    ctx.lineWidth = 2;
    p.line(px - (elapsed < oneWay ? 14 : -14), y, px, y, "#4ade80");
    ctx.lineWidth = 1;
    p.glow(px, y, 10, "rgba(74,222,128,0.9)");
  }
  p.line(ex + earthR + 4, y + 40, mx - moonR - 4, y + 40, "rgba(148,163,184,0.25)", [3, 5]);
  const km = fmt0.format(Math.round(surface));
  p.text(
    tr(`${km} km fra bakken til speilet`, `${km} km from the ground to the mirror`),
    (ex + mx) / 2,
    y + 58,
    { align: "center" },
  );
  const back = elapsed >= 2 * oneWay;
  const shown = elapsed < 0 ? 0 : Math.min(elapsed, 2 * oneWay);
  p.text(`${fmt2.format(shown)} s`, (ex + mx) / 2, y - 40, {
    size: 26,
    color: back ? "#4ade80" : "#e2e8f0",
    align: "center",
  });
  const status = back
    ? tr("ekkoet er tilbake", "the echo is back")
    : elapsed >= 0
      ? tr("pulsen er på vei", "the pulse is on its way")
      : "";
  p.text(status, (ex + mx) / 2, y - 18, { align: "center" });
  if (!PREFERS_STILL && elapsed > 2 * oneWay + 2.5) state.pulseAt = t;
}

// ---------- rung 2: parallax ----------
export const PARALLAX_NEAREST = 4.25;
export const PARALLAX_FURTHEST = 30000;

function drawParallax(p: Painter, b: Box, t: number, state: LadderState): void {
  const { ctx } = p;
  const cx = b.x + b.w * 0.42;
  const R = Math.min(b.w, b.h) * 0.16;
  const sy = b.y + b.h - R - 30;
  const angle = (t / 8) * Math.PI * 2;
  const ex = cx + R * Math.cos(angle);
  const ey = sy + R * 0.35 * Math.sin(angle);
  // The far stars at the top, the near star between.
  const top = b.y + 26;
  const depth =
    Math.log10(state.parallaxLy / PARALLAX_NEAREST) /
    Math.log10(PARALLAX_FURTHEST / PARALLAX_NEAREST);
  const nx = cx;
  const ny = sy - (sy - top) * (0.25 + 0.6 * Math.min(1, depth));
  ctx.strokeStyle = "rgba(148,163,184,0.35)";
  ctx.beginPath();
  ctx.ellipse(cx, sy, R, R * 0.35, 0, 0, Math.PI * 2);
  ctx.stroke();
  p.glow(cx, sy, 26, "rgba(253,224,71,0.8)");
  p.disc(cx, sy, 7, "#fef9c3", "#f59e0b");
  for (const star of FAR_STARS) {
    ctx.fillStyle = `rgba(226,232,240,${star.alpha * 0.8})`;
    ctx.fillRect(b.x + star.u * b.w * 0.84, top - 14 + star.v * 18, 1.6, 1.6);
  }
  p.text(tr("fjerne stjerner", "distant stars"), b.x + 4, top - 22);
  // Sight lines from the two ends of the orbit, and from the Earth now.
  const hitTop = (x: number, y: number) => x + ((nx - x) * (top - y)) / (ny - y);
  for (const side of [-1, 1]) {
    const qx = cx + side * R;
    p.line(qx, sy, hitTop(qx, sy), top, "rgba(165,243,252,0.18)");
  }
  p.line(ex, ey, hitTop(ex, ey), top, "rgba(165,243,252,0.7)", [4, 4]);
  p.disc(ex, ey, 5, "#7dd3fc", "#1d4ed8");
  p.glow(nx, ny, 12, "rgba(165,243,252,0.9)");
  p.disc(nx, ny, 3.5, "#ffffff", "#a5f3fc");
  p.text(tr("nær stjerne", "nearby star"), nx + 10, ny + 4, { color: "#a5f3fc" });
  p.text(tr("jordbanen", "Earth's orbit"), cx + R + 8, sy + 4);
  // What we see: the star swinging to and fro against the far ones, once a year.
  const ix = b.x + b.w * 0.78;
  const iy = b.y + b.h * 0.42;
  const iw = b.w * 0.2;
  const ih = 110;
  ctx.strokeStyle = "rgba(148,163,184,0.3)";
  ctx.strokeRect(ix - iw / 2, iy - ih / 2, iw, ih);
  p.text(tr("slik ser vi det", "what we see"), ix, iy - ih / 2 - 8, { align: "center" });
  const random = seededRandom(3);
  ctx.fillStyle = "rgba(226,232,240,0.6)";
  for (let i = 0; i < 16; i++)
    ctx.fillRect(ix - iw / 2 + random() * iw, iy - ih / 2 + random() * ih, 1.6, 1.6);
  const swing = (iw / 2 - 12) * Math.min(1, (PARALLAX_NEAREST / state.parallaxLy) ** 0.3);
  p.glow(ix - swing * Math.cos(angle), iy, 10, "rgba(165,243,252,0.9)");
  p.disc(ix - swing * Math.cos(angle), iy, 3, "#ffffff", "#a5f3fc");
}

// ---------- rung 3: Cepheids ----------
/** A Cepheid's light over one beat (0 to 1): a quick rise and a slow fall. */
function cepheidLight(phase: number): number {
  const f = phase - Math.floor(phase);
  return f < 0.18 ? Math.sin(((f / 0.18) * Math.PI) / 2) : 1 - (f - 0.18) / 0.82;
}

function drawCepheid(p: Painter, b: Box, t: number, state: LadderState): void {
  const { ctx } = p;
  const days = state.cepheidDays;
  const phase = t / (0.8 + Math.log10(days) * 1.5);
  const light = cepheidLight(phase);
  const sx = b.x + b.w * 0.2;
  const sy = b.y + b.h * 0.42;
  const M = leavitt(days);
  const size = 18 + (-M - 2) * 6;
  p.glow(sx, sy, size * (2.4 + light), `rgba(253,230,138,${0.35 + 0.4 * light})`);
  p.disc(sx, sy, size * (1 + 0.08 * light), "#fffbeb", "#f59e0b");
  p.text(
    `${tr("en takt", "one beat")}: ${fmt1.format(days)} ${tr("dager", "days")}`,
    sx,
    sy + size * 2.4 + 24,
    { align: "center", color: "#fde68a" },
  );
  // The light curve, two beats, with a marker at now.
  const cx = b.x + b.w * 0.45;
  const cw = b.w * 0.5;
  const cy = b.y + 20;
  const ch = b.h * 0.32;
  const curveY = (v: number) => cy + ch - 8 - v * (ch - 16);
  ctx.strokeStyle = "rgba(148,163,184,0.25)";
  ctx.strokeRect(cx, cy, cw, ch);
  ctx.strokeStyle = "#fde68a";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i <= 200; i++)
    ctx.lineTo(cx + (cw * i) / 200, curveY(cepheidLight((2 * i) / 200)));
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(cx + cw * ((phase % 2) / 2), curveY(light), 3.5, 0, Math.PI * 2);
  ctx.fill();
  p.text(tr("lyset, to takter", "the light, two beats"), cx, cy - 6);
  // Leavitt's law: period against true brightness.
  const lx = cx;
  const ly = cy + ch + 46;
  const lw = cw;
  const lh = b.h - ch - 80;
  ctx.strokeStyle = "rgba(148,163,184,0.25)";
  ctx.strokeRect(lx, ly, lw, lh);
  const faintest = leavitt(1);
  const brightest = leavitt(100);
  const X = (period: number) => lx + (lw * Math.log10(period)) / 2;
  const Y = (m: number) => ly + lh - 8 - ((faintest - m) / (faintest - brightest)) * (lh - 16);
  p.line(X(1), Y(faintest), X(100), Y(brightest), "rgba(253,230,138,0.6)");
  const random = seededRandom(11);
  ctx.fillStyle = "rgba(253,230,138,0.45)";
  for (let i = 0; i < 40; i++) {
    const period = 10 ** (0.05 + random() * 1.9);
    const m = Math.max(brightest, Math.min(faintest, leavitt(period) + (random() - 0.5) * 0.5));
    ctx.fillRect(X(period) - 1.5, Y(m) - 1.5, 3, 3);
  }
  p.glow(X(days), Y(M), 10, "rgba(255,255,255,0.9)");
  p.text(
    tr("Leavitts lov: takten gir lysstyrken", "Leavitt's law: the beat gives the brightness"),
    lx,
    ly - 6,
  );
  for (const period of [1, 10, 100] as const) {
    const align = period === 1 ? "left" : period === 100 ? "right" : "center";
    p.text(`${period} d`, X(period), ly + lh + 14, { align, size: 10.5 });
  }
  p.text(tr("lysere ↑", "brighter ↑"), lx + 6, ly + 16, { size: 10.5 });
}

// ---------- rung 4: supernovae ----------
const GALAXY = (() => {
  const random = seededRandom(21);
  return Array.from({ length: 900 }, (_, i) => {
    const s = random() ** 0.7;
    const angle = s * 7 + (i % 2) * Math.PI + (random() - 0.5) * 0.6;
    return { x: Math.cos(angle) * s, y: Math.sin(angle) * s * 0.45, alpha: 0.25 + random() * 0.6 };
  });
})();

/** The supernova's light: up in under a second, then fading, every seven seconds. */
function supernovaLight(t: number): number {
  const f = t % 7;
  return f < 0.8 ? f / 0.8 : f < 5.5 ? Math.exp(-(f - 0.8) * 0.9) : 0;
}

const MAGNITUDE_MARKS: readonly (readonly [number, string])[] = [
  [-1.5, "Sirius"],
  [6, tr("øyet", "the eye")],
  [13, tr("kikkert", "binoculars")],
  [25, tr("store teleskoper", "big telescopes")],
  [31, "Hubble / JWST"],
];

function drawSupernova(p: Painter, b: Box, t: number, state: LadderState): void {
  const { ctx } = p;
  const cx = b.x + b.w * 0.42;
  const cy = b.y + b.h * 0.36;
  const size = Math.max(8, Math.min(b.w * 0.36, 260 * (1e7 / state.supernovaLy) ** 0.3));
  const fade = Math.min(1, (3e8 / state.supernovaLy) ** 0.15);
  for (const star of GALAXY) {
    ctx.fillStyle = `rgba(203,213,225,${star.alpha * fade * 0.7})`;
    ctx.fillRect(cx + star.x * size, cy + star.y * size, 1.5, 1.5);
  }
  p.glow(cx, cy, size * 0.25, `rgba(254,243,199,${0.5 * fade})`);
  const light = supernovaLight(t);
  const qx = cx + size * 0.42;
  const qy = cy - size * 0.12;
  if (light > 0.01) {
    p.glow(qx, qy, 6 + 26 * light, `rgba(255,237,213,${light})`);
    p.disc(qx, qy, 1.5 + 2 * light, "#ffffff", "#fb923c");
  }
  // How faint it looks, on the magnitude scale, with what can see it.
  const m = apparentMagnitude(SUPERNOVA_MAGNITUDE, state.supernovaLy);
  const lx = b.x + 20;
  const lw = b.w - 40;
  const ly = b.y + b.h - 60;
  const X = (v: number) => lx + (lw * (v + 2)) / 34;
  p.line(lx, ly, lx + lw, ly, "rgba(148,163,184,0.4)");
  for (const [v, label] of MAGNITUDE_MARKS) {
    ctx.fillStyle = "rgba(148,163,184,0.6)";
    ctx.fillRect(X(v) - 0.5, ly - 6, 1, 12);
    p.text(label, X(v), ly + 22, { align: "center", size: 10.5 });
  }
  p.glow(X(m), ly, 12, "rgba(251,146,60,0.9)");
  p.text(`${tr("ser ut som", "looks like")} ${fmt1.format(m)}`, X(m), ly - 14, {
    align: "center",
    color: "#fdba74",
  });
  p.text(
    tr("← lysere      størrelsesklasse      svakere →", "← brighter      magnitude      fainter →"),
    lx + lw / 2,
    ly + 42,
    { align: "center", size: 10.5, color: "#64748b" },
  );
}

// ---------- rung 5: redshift ----------
const NM_MIN = 350;
const NM_MAX = 12000;
type Rgb = readonly [number, number, number];
const VISIBLE: readonly (readonly [number, Rgb])[] = [
  [380, [120, 60, 200]],
  [440, [60, 80, 255]],
  [490, [0, 200, 255]],
  [530, [60, 230, 90]],
  [580, [250, 230, 40]],
  [620, [255, 130, 20]],
  [750, [200, 20, 20]],
];

/** Rough visible colours, or null beyond what the eye sees. */
function wavelengthColor(nm: number): Rgb | null {
  if (nm < 380 || nm > 750) return null;
  const i = VISIBLE.findIndex(([edge]) => nm <= edge);
  if (i <= 0) return VISIBLE[0][1];
  const [a, ca] = VISIBLE[i - 1];
  const [b, cb] = VISIBLE[i];
  const f = (nm - a) / (b - a);
  return [0, 1, 2].map((j) => Math.round(ca[j] + (cb[j] - ca[j]) * f)) as unknown as Rgb;
}

const WAVELENGTH_MARKS: readonly (readonly [number, string])[] = [
  [400, "400 nm"],
  [700, "700 nm"],
  [1000, "1 µm"],
  [2000, "2 µm"],
  [5000, "5 µm"],
  [10000, "10 µm"],
];

function drawRedshift(p: Painter, b: Box, t: number, state: LadderState): void {
  const { ctx } = p;
  const lx = b.x + 20;
  const lw = b.w - 40;
  const X = (nm: number) => lx + (lw * Math.log(nm / NM_MIN)) / Math.log(NM_MAX / NM_MIN);
  const spectrum = (y: number, z: number, label: string) => {
    for (let x = 0; x < lw; x += 2) {
      const color = wavelengthColor(NM_MIN * (NM_MAX / NM_MIN) ** (x / lw));
      ctx.fillStyle = color ? `rgb(${color.join(",")})` : "rgba(71,85,105,0.55)";
      ctx.fillRect(lx + x, y, 2, 26);
    }
    ctx.fillStyle = "#020617";
    for (const line of SPECTRAL_LINES) {
      const nm = shifted(line.nm, z);
      if (nm <= NM_MAX) ctx.fillRect(X(nm) - 1.5, y, 3, 26);
    }
    p.text(label, lx, y - 8);
  };
  const y1 = b.y + 30;
  const y2 = b.y + 110;
  spectrum(y1, 0, tr("i laboratoriet", "in the laboratory"));
  spectrum(
    y2,
    state.redshift,
    `${tr("fra galaksen", "from the galaxy")}, z = ${fmt.format(state.redshift)}`,
  );
  for (const line of SPECTRAL_LINES) {
    const nm = shifted(line.nm, state.redshift);
    if (nm <= NM_MAX) p.line(X(line.nm), y1 + 26, X(nm), y2, "rgba(244,114,182,0.35)");
  }
  for (const [nm, label] of WAVELENGTH_MARKS)
    p.text(label, X(nm), y2 + 44, { align: "center", size: 10.5 });
  p.text(tr("synlig lys", "visible light"), (X(380) + X(750)) / 2, y2 + 60, {
    align: "center",
    size: 10.5,
    color: "#64748b",
  });
  p.text(tr("infrarødt →", "infrared →"), X(2500), y2 + 60, {
    align: "center",
    size: 10.5,
    color: "#64748b",
  });
  // A wave on its way to us, stretched as it goes.
  const wy = b.y + Math.min(b.h * 0.62, 300);
  const x0 = b.x + 40;
  const x1 = b.x + b.w - 40;
  ctx.strokeStyle = "#f472b6";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  let phase = -t * 6;
  for (let x = x0; x <= x1; x += 2) {
    const wavelength = 14 * (1 + state.redshift * ((x - x0) / (x1 - x0)));
    phase += (4 * Math.PI) / wavelength;
    ctx.lineTo(x, wy + Math.sin(phase) * 14);
  }
  ctx.stroke();
  ctx.lineWidth = 1;
  p.glow(x0 - 14, wy, 18, "rgba(203,213,225,0.7)");
  p.text(tr("galaksen", "the galaxy"), x0 - 14, wy + 36, { align: "center" });
  p.glow(x1 + 14, wy, 18, "rgba(125,211,252,0.7)");
  p.text(tr("oss", "us"), x1 + 14, wy + 36, { align: "center" });
}

// ---------- rung 6: the ruler ----------
const RING_RADIUS = 0.16;
const FIELD = (() => {
  const random = seededRandom(41);
  const centres = Array.from(
    { length: 7 },
    () => [0.12 + random() * 0.76, 0.12 + random() * 0.76] as const,
  );
  const points: { x: number; y: number; ring: boolean }[] = [];
  for (const [x, y] of centres) {
    for (let i = 0; i < 40; i++) {
      const angle = random() * Math.PI * 2;
      const d = RING_RADIUS * (1 + (random() - 0.5) * 0.12);
      points.push({ x: x + Math.cos(angle) * d, y: y + Math.sin(angle) * d, ring: true });
    }
    for (let i = 0; i < 12; i++)
      points.push({ x: x + (random() - 0.5) * 0.05, y: y + (random() - 0.5) * 0.05, ring: true });
  }
  for (let i = 0; i < 600; i++) points.push({ x: random(), y: random(), ring: false });
  return { points, centres };
})();

function drawRuler(p: Painter, b: Box, t: number): void {
  const { ctx } = p;
  const side = Math.min(b.w * 0.55, b.h - 40);
  const fx = b.x;
  const fy = b.y + 10;
  const show = 0.5 + 0.5 * Math.sin(t * 0.8);
  for (const point of FIELD.points) {
    ctx.fillStyle = point.ring
      ? `rgba(196,181,253,${0.45 + 0.4 * show})`
      : "rgba(148,163,184,0.45)";
    ctx.fillRect(fx + point.x * side, fy + point.y * side, 1.8, 1.8);
  }
  ctx.strokeStyle = `rgba(196,181,253,${0.15 + 0.5 * show})`;
  ctx.setLineDash([4, 5]);
  for (const [x, y] of FIELD.centres) {
    ctx.beginPath();
    ctx.arc(fx + x * side, fy + y * side, RING_RADIUS * side, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const [c0x, c0y] = FIELD.centres[0];
  p.line(
    fx + c0x * side,
    fy + c0y * side,
    fx + (c0x + RING_RADIUS) * side,
    fy + c0y * side,
    "#c4b5fd",
  );
  p.text(
    tr("480 mill. lysår", "480M light years"),
    fx + (c0x + RING_RADIUS / 2) * side,
    fy + c0y * side - 6,
    { align: "center", color: "#ddd6fe", size: 11 },
  );
  // The two answers for the expansion rate.
  const hx = b.x + side + 40;
  const hw = b.w - side - 50;
  const hy = b.y + b.h * 0.3;
  if (hw < 120) return;
  const X = (v: number) => hx + (hw * (v - 64)) / 12;
  p.line(hx, hy + 110, hx + hw, hy + 110, "rgba(148,163,184,0.35)");
  for (const v of [64, 67, 70, 73, 76])
    p.text(String(v), X(v), hy + 126, { align: "center", size: 10.5 });
  p.text("km/s per megaparsec", hx + hw / 2, hy + 144, {
    align: "center",
    size: 10.5,
    color: "#64748b",
  });
  p.text(tr("Hvor fort universet vokser", "How fast the universe grows"), hx, hy - 16, {
    color: "#e2e8f0",
    size: 12.5,
  });
  const answers = [
    {
      value: H0_PLANCK,
      y: hy + 30,
      color: "#c4b5fd",
      name: tr("linjalen (Planck)", "the ruler (Planck)"),
    },
    {
      value: H0_LADDER,
      y: hy + 75,
      color: "#fbbf24",
      name: tr("stigen (SH0ES)", "the ladder (SH0ES)"),
    },
  ];
  for (const {
    value: [v, error],
    y,
    color,
    name,
  } of answers) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(X(v - error), y - 5, X(v + error) - X(v - error), 10);
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(X(v), y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    p.text(`${name}: ${fmt1.format(v)} ± ${fmt1.format(error)}`, X(v), y - 12, {
      align: "center",
      color,
      size: 11,
    });
  }
}

export const DRAWINGS: Record<
  RungKey,
  (p: Painter, b: Box, t: number, state: LadderState) => void
> = {
  ancient: drawAncient,
  transit: drawTransit,
  laser: drawLaser,
  parallax: drawParallax,
  cepheids: drawCepheid,
  supernovae: drawSupernova,
  redshift: drawRedshift,
  ruler: drawRuler,
};
