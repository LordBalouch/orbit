/* Small helpers for the drawings on the theory cards: axes with grid lines, lines and labels on
   a 2D canvas. */

import { LOCALE } from "../shared/language.ts";

export type Point = readonly [x: number, y: number];
export interface Padding {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
/** A grid line: its value, where it is drawn, and an optional label instead of the value. */
export type Tick = readonly [value: number, at: number, label?: string];

const oneDecimal = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const GRID = "rgba(148,180,220,0.18)";
const LABEL = "#7f93a8";

export function axes(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pad: Padding,
  xTicks: readonly Tick[],
  yTicks: readonly Tick[],
  xLabel: string,
  yLabel: string,
): void {
  ctx.strokeStyle = GRID;
  ctx.fillStyle = LABEL;
  ctx.font = "10px JetBrains Mono, ui-monospace, monospace";
  ctx.lineWidth = 1;
  for (const [value, x, label] of xTicks) {
    ctx.beginPath();
    ctx.moveTo(x, pad.top);
    ctx.lineTo(x, height - pad.bottom);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillText(label ?? oneDecimal.format(value), x, height - pad.bottom + 14);
  }
  for (const [value, y, label] of yTicks) {
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(width - pad.right, y);
    ctx.stroke();
    ctx.textAlign = "right";
    ctx.fillText(label ?? oneDecimal.format(value), pad.left - 6, y + 3);
  }
  ctx.textAlign = "left";
  ctx.fillText(yLabel, pad.left, pad.top - 8);
  ctx.textAlign = "right";
  ctx.fillText(xLabel, width - pad.right, height - pad.bottom + 28);
}

export function polyline(
  ctx: CanvasRenderingContext2D,
  points: readonly Point[],
  color: string,
  width = 2,
  dash: number[] = [],
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  points.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.setLineDash([]);
}

export function drawLabel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  color: string,
  align: CanvasTextAlign = "left",
): void {
  ctx.font = "600 11.5px Inter, system-ui, sans-serif";
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

export function drawDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/** Well-spread colours, one for each k. */
export const hue = (k: number): string => `hsl(${(k * 137.5) % 360} 80% 65%)`;

/** The same random numbers on every visit (a linear congruential generator). */
export function seededRandom(seed = 12345): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
