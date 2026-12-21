/* ORBIT, level 1: «Over meg nå». The sky above a place as a dome, as when you lie on your back
   with your head to the north: the zenith in the middle, the horizon on the rim, east to the
   left. Every active satellite above the horizon is a dot in its group's colour, bright when it
   is in sunlight while it is dark where you are (then you might see it), and the Sun is drawn
   when it is up. Worked out from the positions the page already has. */

import { lonLat, type OrbitScene } from "./scene.ts";

type Vec3 = readonly [number, number, number];
const DEG = Math.PI / 180;
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * The altitude and azimuth in degrees (azimuth from north towards east, 0–360) of the unit
 * direction `d`, given the place's up, north and east unit vectors.
 */
export function altAz(d: Vec3, up: Vec3, north: Vec3, east: Vec3): [number, number] {
  const alt = Math.asin(Math.max(-1, Math.min(1, dot(d, up)))) / DEG;
  const az = Math.atan2(dot(d, east), dot(d, north)) / DEG;
  return [alt, (az + 360) % 360];
}

/** Where on a dome of radius 1 (y down, as on a canvas): north up, east to the left. */
export function domeXY(alt: number, az: number): [number, number] {
  const r = (90 - alt) / 90;
  return [-r * Math.sin(az * DEG), -r * Math.cos(az * DEG)];
}

/** Is the point (in Earth radii) in sunlight, outside the Earth's shadow (a cylinder)? */
export function sunlit(p: Vec3, sun: Vec3): boolean {
  const s = dot(p, sun);
  return s > 0 || dot(p, p) - s * s > 1;
}

interface SkyDot {
  i: number;
  x: number;
  y: number;
  lit: boolean;
}

export class OverheadSky {
  dots: SkyDot[] = [];
  /** Above the horizon, above 10°, and in sunlight while it is dark here. */
  count = { up: 0, high: 0, lit: 0 };
  /** Per group, above the horizon. */
  per: number[] = [];
  sunAlt = 0;
  private sunXY: [number, number] | null = null;
  private scene: OrbitScene;

  constructor(scene: OrbitScene) {
    this.scene = scene;
  }

  /** The sky over (lon, lat) now: the objects `include` lets in, sorted into `groups`. */
  update(lon: number, lat: number, n: number, include: (i: number) => boolean, group: number[]) {
    const s = this.scene,
      w = s.earth.localToWorld(lonLat(lon, lat, 1));
    const here: Vec3 = [w.x, w.y, w.z],
      up: Vec3 = [w.x / w.length(), w.y / w.length(), w.z / w.length()];
    // North: the pole (world +Y) along the ground; east from north × up.
    let north: Vec3 = [-up[1] * up[0], 1 - up[1] * up[1], -up[1] * up[2]];
    const nl = Math.hypot(...north) || 1;
    north = [north[0] / nl, north[1] / nl, north[2] / nl];
    const east: Vec3 = [
      north[1] * up[2] - north[2] * up[1],
      north[2] * up[0] - north[0] * up[2],
      north[0] * up[1] - north[1] * up[0],
    ];
    const sun: Vec3 = [s.sun.x, s.sun.y, s.sun.z];
    this.sunAlt = altAz(sun, up, north, east)[0];
    this.sunXY =
      this.sunAlt > -0.8 ? domeXY(Math.max(0, this.sunAlt), altAz(sun, up, north, east)[1]) : null;
    const dark = this.sunAlt < -6;
    this.dots = [];
    this.count = { up: 0, high: 0, lit: 0 };
    this.per = [];
    const pos = s.pos;
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3];
      if (!Number.isFinite(x) || !include(i)) continue;
      const p: Vec3 = [x, pos[i * 3 + 1], pos[i * 3 + 2]];
      const d: Vec3 = [p[0] - here[0], p[1] - here[1], p[2] - here[2]];
      const len = Math.hypot(...d);
      const u: Vec3 = [d[0] / len, d[1] / len, d[2] / len];
      if (dot(u, up) <= 0) continue;
      const [alt, az] = altAz(u, up, north, east);
      const lit = dark && sunlit(p, sun);
      const [dx, dy] = domeXY(alt, az);
      this.dots.push({ i, x: dx, y: dy, lit });
      this.count.up++;
      if (alt >= 10) this.count.high++;
      if (lit) this.count.lit++;
      this.per[group[i]] = (this.per[group[i]] ?? 0) + 1;
    }
  }

  /** Draw the dome on a square canvas, with the dots coloured by `color` and `mark` ringed. */
  draw(
    canvas: HTMLCanvasElement,
    color: (i: number) => string,
    mark: Map<number, string>,
    letters: string[],
  ) {
    const ratio = window.devicePixelRatio || 1,
      size = canvas.clientWidth || 180;
    if (canvas.width !== Math.round(size * ratio)) {
      canvas.width = canvas.height = Math.round(size * ratio);
    }
    const g = canvas.getContext("2d");
    if (!g) return;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, size, size);
    const c = size / 2,
      r = c - 14;
    // The sky: blue by day, deep blue in twilight, near black at night.
    g.fillStyle = this.sunAlt > 0 ? "#123a63" : this.sunAlt > -12 ? "#0b1f3d" : "#040b18";
    g.beginPath();
    g.arc(c, c, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(160, 200, 255, 0.18)";
    g.lineWidth = 1;
    for (const a of [30, 60]) {
      g.beginPath();
      g.arc(c, c, (r * (90 - a)) / 90, 0, Math.PI * 2);
      g.stroke();
    }
    g.strokeStyle = "rgba(160, 200, 255, 0.4)";
    g.beginPath();
    g.arc(c, c, r, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "#9fb3c8";
    g.font = "600 10px Inter, system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    // North, east, south, west: top, left, bottom, right.
    [
      [c, 6],
      [6, c],
      [c, size - 6],
      [size - 6, c],
    ].forEach(([x, y], k) => g.fillText(letters[k], x, y));
    if (this.sunXY) {
      g.fillStyle = "#fde047";
      g.beginPath();
      g.arc(c + this.sunXY[0] * r, c + this.sunXY[1] * r, 6, 0, Math.PI * 2);
      g.fill();
    }
    const dark = this.sunAlt < -6;
    for (const d of this.dots) {
      g.globalAlpha = !dark || d.lit ? 0.95 : 0.4;
      g.fillStyle = color(d.i);
      g.fillRect(c + d.x * r - 1.2, c + d.y * r - 1.2, 2.4, 2.4);
    }
    g.globalAlpha = 1;
    g.strokeStyle = "#fff";
    g.fillStyle = "#fff";
    g.textAlign = "left";
    for (const d of this.dots) {
      const label = mark.get(d.i);
      if (label == null) continue;
      const x = c + d.x * r,
        y = c + d.y * r;
      g.beginPath();
      g.arc(x, y, 5, 0, Math.PI * 2);
      g.stroke();
      if (label) g.fillText(label, x + 7, y);
    }
  }

  /** The object nearest (x, y) in CSS pixels on the canvas, within 8 px, or −1. */
  nearest(canvas: HTMLCanvasElement, x: number, y: number): number {
    const size = canvas.clientWidth || 180,
      c = size / 2,
      r = c - 14;
    let best = -1,
      bd = 64;
    for (const d of this.dots) {
      const dd = (c + d.x * r - x) ** 2 + (c + d.y * r - y) ** 2;
      if (dd < bd) {
        bd = dd;
        best = d.i;
      }
    }
    return best;
  }
}
