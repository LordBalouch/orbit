/* ORBIT, level 1: how satellite navigation finds you. The GPS, GLONASS, Galileo and BeiDou
   satellites above your horizon right now, a line from you to each, and how good their spread
   across the sky is (the dilution of precision, DOP). Worked out each frame from the positions
   the page already has. */

import * as THREE from "three";
import { lonLat, type OrbitScene } from "./scene.ts";

/** The navigation systems, by their name in FAMS. */
export const NAV_SYSTEMS = ["GPS", "GLONASS", "Galileo", "BeiDou"] as const;
/** Satellites lower than this above the horizon are not counted (receivers do the same). */
export const MASK_DEG = 10;
const MAX_LINES = 160;
const DEG = Math.PI / 180;

/**
 * The dilution of precision from the directions (unit vectors) from the receiver to the
 * satellites: how much the geometry blows up the error of each range. PDOP is for the position,
 * GDOP adds the clock. Infinity when there are fewer than four or they give no fix.
 */
export function dop(units: readonly (readonly [number, number, number])[]): {
  pdop: number;
  gdop: number;
} {
  const none = { pdop: Infinity, gdop: Infinity };
  if (units.length < 4) return none;
  // GᵀG, with a row [−u, 1] for each satellite.
  const m = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  for (const [x, y, z] of units) {
    const row = [-x, -y, -z, 1];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) m[i][j] += row[i] * row[j];
  }
  // Its inverse, by Gauss–Jordan with the largest pivot.
  const inv = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => (i === j ? 1 : 0)));
  for (let c = 0; c < 4; c++) {
    let p = c;
    for (let r = c + 1; r < 4; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    if (Math.abs(m[p][c]) < 1e-9) return none;
    [m[c], m[p]] = [m[p], m[c]];
    [inv[c], inv[p]] = [inv[p], inv[c]];
    const d = m[c][c];
    for (let j = 0; j < 4; j++) {
      m[c][j] /= d;
      inv[c][j] /= d;
    }
    for (let r = 0; r < 4; r++) {
      if (r === c) continue;
      const f = m[r][c];
      for (let j = 0; j < 4; j++) {
        m[r][j] -= f * m[c][j];
        inv[r][j] -= f * inv[c][j];
      }
    }
  }
  const p = inv[0][0] + inv[1][1] + inv[2][2];
  return { pdop: Math.sqrt(p), gdop: Math.sqrt(p + inv[3][3]) };
}

export interface SkyCount {
  /** Satellites above the mask, per system (in the order of NAV_SYSTEMS). */
  per: number[];
  /** The position DOP of all of them together. */
  pdop: number;
}

/** Lines from a place on the ground to the navigation satellites above its horizon. */
export class NavSky {
  private scene: OrbitScene;
  private lines: THREE.LineSegments;
  private colors: THREE.Color[];

  constructor(scene: OrbitScene, colors: string[]) {
    this.scene = scene;
    this.colors = colors.map((c) => new THREE.Color(c));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_LINES * 6), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(MAX_LINES * 6), 3));
    g.setDrawRange(0, 0);
    this.lines = new THREE.LineSegments(
      g,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    this.lines.frustumCulled = false;
    this.lines.visible = false;
    scene.scene.add(this.lines);
  }

  setVisible(on: boolean) {
    this.lines.visible = on;
  }

  /**
   * Draw the lines from (lon, lat) to each satellite of `system` (index in NAV_SYSTEMS for each
   * object, −1 for the rest) that is above the mask, and count them.
   */
  update(lon: number, lat: number, system: Int8Array, shown: (k: number) => boolean): SkyCount {
    const s = this.scene,
      here = s.earth.localToWorld(lonLat(lon, lat, 1)),
      up = here.clone().normalize();
    const pos = this.lines.geometry.attributes.position as THREE.BufferAttribute,
      col = this.lines.geometry.attributes.color as THREE.BufferAttribute;
    const per = NAV_SYSTEMS.map(() => 0),
      units: [number, number, number][] = [];
    const sat = new THREE.Vector3(),
      d = new THREE.Vector3();
    const sinMask = Math.sin(MASK_DEG * DEG);
    let k = 0;
    for (let i = 0; i < system.length; i++) {
      const sys = system[i];
      if (sys < 0 || !shown(sys)) continue;
      s.point(i, sat);
      if (!Number.isFinite(sat.x)) continue;
      d.subVectors(sat, here).normalize();
      if (d.dot(up) < sinMask) continue;
      per[sys]++;
      units.push([d.x, d.y, d.z]);
      if (k < MAX_LINES) {
        pos.setXYZ(2 * k, here.x, here.y, here.z);
        pos.setXYZ(2 * k + 1, sat.x, sat.y, sat.z);
        const c = this.colors[sys];
        col.setXYZ(2 * k, c.r, c.g, c.b);
        col.setXYZ(2 * k + 1, c.r * 0.4, c.g * 0.4, c.b * 0.4);
        k++;
      }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    this.lines.geometry.setDrawRange(0, 2 * k);
    return { per, pdop: dop(units).pdop };
  }
}
