/* ORBIT, level 1: the Earth's magnetic field, worked out from the IGRF coefficients
   (data/earth/igrf.json, made by pipeline/magnetic.ts). The strength at the ground as a colour,
   field lines out into space, the magnetic poles wandering since 1900, and the compass where
   you are. The Earth is taken as a sphere (geocentric), which moves the numbers by less than a
   degree; enough to see the field, not to navigate by. */
import * as THREE from "three";
import { gridSphere, ramp } from "./sea.ts";
import { lonLat } from "./scene.ts";

const DEG = Math.PI / 180;
export interface Igrf {
  epochs: number[];
  n: number;
  g: number[][];
  sv: number[];
}
/** The field at a place: north, east and down (nT). */
interface Field {
  x: number;
  y: number;
  z: number;
}

export const FIRST_YEAR = 1900;
export const LAST_YEAR = 2030;
export const STRENGTH_STOPS: readonly (readonly [number, string])[] = [
  [22000, "#7c3aed"],
  [30000, "#2563eb"],
  [40000, "#06b6d4"],
  [50000, "#34d399"],
  [58000, "#facc15"],
  [66000, "#ef4444"],
];

/** The coefficients for a year: between two epochs in a straight line, after the last one with
    the change per year (as IGRF does it). */
export function coefficients(m: Igrf, year: number): Float64Array {
  const e = m.epochs,
    last = e.length - 1;
  const out = new Float64Array(m.sv.length);
  if (year >= e[last]) {
    for (let k = 0; k < out.length; k++) out[k] = m.g[last][k] + m.sv[k] * (year - e[last]);
    return out;
  }
  let i = 0;
  while (i < last - 1 && year >= e[i + 1]) i++;
  const f = Math.max(0, (year - e[i]) / (e[i + 1] - e[i]));
  for (let k = 0; k < out.length; k++) out[k] = m.g[i][k] + (m.g[i + 1][k] - m.g[i][k]) * f;
  return out;
}

/* Schmidt semi-normalised associated Legendre functions and their derivatives in θ, for one
   colatitude, up to degree N, at [n * (N + 1) + m]. */
class Legendre {
  readonly P: Float64Array;
  readonly dP: Float64Array;
  private readonly S: Float64Array;
  private readonly N: number;

  constructor(N: number) {
    this.N = N;
    const size = (N + 1) * (N + 1);
    this.P = new Float64Array(size);
    this.dP = new Float64Array(size);
    this.S = new Float64Array(size);
    const S = this.S,
      W = N + 1;
    S[0] = 1;
    for (let n = 1; n <= N; n++) {
      S[n * W] = (S[(n - 1) * W] * (2 * n - 1)) / n;
      for (let m = 1; m <= n; m++)
        S[n * W + m] = S[n * W + m - 1] * Math.sqrt(((n - m + 1) * (m === 1 ? 2 : 1)) / (n + m));
    }
  }

  at(theta: number): void {
    const { P, dP, S, N } = this,
      W = N + 1,
      c = Math.cos(theta),
      s = Math.sin(theta);
    // Gauss-normalised by recursion, then scaled to Schmidt.
    P[0] = 1;
    dP[0] = 0;
    for (let n = 1; n <= N; n++)
      for (let m = 0; m <= n; m++) {
        const i = n * W + m;
        if (m === n) {
          const j = (n - 1) * W + n - 1;
          P[i] = s * P[j];
          dP[i] = s * dP[j] + c * P[j];
        } else {
          const j = (n - 1) * W + m;
          const K = n > 1 ? ((n - 1) * (n - 1) - m * m) / ((2 * n - 1) * (2 * n - 3)) : 0;
          const p2 = n > 1 && m <= n - 2 ? P[(n - 2) * W + m] : 0,
            d2 = n > 1 && m <= n - 2 ? dP[(n - 2) * W + m] : 0;
          P[i] = c * P[j] - K * p2;
          dP[i] = c * dP[j] - s * P[j] - K * d2;
        }
      }
    // All the values are made first; then each is scaled.
    for (let n = N; n >= 1; n--)
      for (let m = 0; m <= n; m++) {
        P[n * W + m] *= S[n * W + m];
        dP[n * W + m] *= S[n * W + m];
      }
  }
}

/** The field from a set of coefficients. */
export class MagneticField {
  readonly N: number;
  private c: Float64Array;
  private readonly leg: Legendre;
  private readonly cosm: Float64Array;
  private readonly sinm: Float64Array;

  constructor(c: Float64Array, N: number) {
    this.c = c;
    this.N = N;
    this.leg = new Legendre(N);
    this.cosm = new Float64Array(N + 1);
    this.sinm = new Float64Array(N + 1);
  }

  /** North, east and down (nT) at a latitude and longitude (degrees), at r Earth radii from
      the centre (6,371.2 km, the reference radius of IGRF). */
  at(lat: number, lon: number, r = 1): Field {
    const { N, c, leg, cosm, sinm } = this,
      W = N + 1;
    const theta = (90 - lat) * DEG,
      phi = lon * DEG;
    leg.at(theta);
    for (let m = 0; m <= N; m++) {
      cosm[m] = Math.cos(m * phi);
      sinm[m] = Math.sin(m * phi);
    }
    const st = Math.max(1e-9, Math.sin(theta));
    let br = 0,
      bt = 0,
      bp = 0,
      k = 0;
    let ar = 1 / r;
    ar *= ar;
    for (let n = 1; n <= N; n++) {
      ar /= r;
      for (let m = 0; m <= n; m++) {
        const g = c[k++],
          h = m ? c[k++] : 0;
        const i = n * W + m,
          P = leg.P[i],
          dP = leg.dP[i];
        const gh = g * cosm[m] + h * sinm[m];
        br += (n + 1) * ar * gh * P;
        bt -= ar * gh * dP;
        bp += (ar * m * (g * sinm[m] - h * cosm[m]) * P) / st;
      }
    }
    return { x: -bt, y: bp, z: -br };
  }
}

export const strength = (f: Field) => Math.hypot(f.x, f.y, f.z);
/** Where the compass points: degrees east of true north. */
export const declination = (f: Field) => Math.atan2(f.y, f.x) / DEG;
/** How steeply the field dips below the horizon, in degrees (down is positive). */
export const inclination = (f: Field) => Math.atan2(f.z, Math.hypot(f.x, f.y)) / DEG;

/** The dip pole (where the field points straight down, or up for the south one), by searching
    ever smaller patches round a first guess. */
export function dipPole(field: MagneticField, guess: [number, number]): [number, number] {
  let [lon, lat] = guess,
    span = 12;
  for (let round = 0; round < 7; round++) {
    const p = lonLat(lon, lat),
      east = new THREE.Vector3(-Math.sin(lon * DEG), 0, -Math.cos(lon * DEG)),
      north = new THREE.Vector3().crossVectors(p, east);
    let best = Infinity,
      at: [number, number] = [lon, lat];
    for (let i = -8; i <= 8; i++)
      for (let j = -8; j <= 8; j++) {
        const q = p
          .clone()
          .addScaledVector(east, (i / 8) * span * DEG)
          .addScaledVector(north, (j / 8) * span * DEG)
          .normalize();
        const qlat = Math.asin(q.y) / DEG,
          qlon = Math.atan2(-q.z, q.x) / DEG;
        const f = field.at(qlat, qlon);
        const h = Math.hypot(f.x, f.y);
        if (h < best) [best, at] = [h, [qlon, qlat]];
      }
    [lon, lat] = at;
    span *= 0.3;
  }
  return [lon, lat];
}

/** The geomagnetic north pole: where the axis of the best-fitting dipole comes out. */
export function dipoleAxis(c: Float64Array): [number, number] {
  const [g10, g11, h11] = [c[0], c[1], c[2]];
  const b0 = Math.hypot(g10, g11, h11);
  return [Math.atan2(-h11, -g11) / DEG, 90 - Math.acos(-g10 / b0) / DEG];
}

/* What is drawn: the colour of the strength at the ground, the field lines, the paths of the
   poles and the dipole's axis. */
interface MagneticScene {
  earth: THREE.Object3D;
}
const GRID = { rows: 180, columns: 360, lat0: 89.5, lon0: -179.5 };

export class MagneticView {
  private readonly group = new THREE.Group();
  private readonly tex: THREE.DataTexture;
  private readonly sphere: THREE.Mesh;
  private lines: THREE.LineSegments | null = null;
  private poles: THREE.Points | null = null;
  private tracks: THREE.Group | null = null;
  private axis: THREE.Line | null = null;

  constructor(scene: MagneticScene) {
    [this.tex, this.sphere] = gridSphere(scene, GRID, 1.0025);
    this.group.visible = false;
    scene.earth.add(this.group);
  }

  /** Paints the strength at the ground, and gives the weakest place: [lon, lat, nT]. */
  paint(field: MagneticField): [number, number, number] {
    const out = this.tex.image.data as Uint8Array;
    let low: [number, number, number] = [0, 0, Infinity];
    for (let r = 0; r < GRID.rows; r++)
      for (let c = 0; c < GRID.columns; c++) {
        const lat = GRID.lat0 - r,
          lon = GRID.lon0 + c;
        const f = strength(field.at(lat, lon));
        if (f < low[2]) low = [lon, lat, f];
        out.set([...ramp(STRENGTH_STOPS, f).map((v) => v * 0.7), 130], (r * GRID.columns + c) * 4);
      }
    this.tex.needsUpdate = true;
    return low;
  }

  /** Field lines from points on the ground in the north, followed until they come down again
      or leave (ten Earth radii). */
  trace(field: MagneticField): void {
    const pos: number[] = [],
      col: number[] = [];
    const inner = new THREE.Color("#22d3ee"),
      outer = new THREE.Color("#c084fc"),
      c = new THREE.Color();
    const dir = (p: THREE.Vector3, out: THREE.Vector3) => {
      const r = p.length(),
        lat = Math.asin(p.y / r) / DEG,
        lon = Math.atan2(-p.z, p.x) / DEG;
      const f = field.at(lat, lon, r);
      const up = p.clone().normalize(),
        east = new THREE.Vector3(-Math.sin(lon * DEG), 0, -Math.cos(lon * DEG)),
        north = new THREE.Vector3().crossVectors(up, east);
      return out
        .copy(north)
        .multiplyScalar(f.x)
        .addScaledVector(east, f.y)
        .addScaledVector(up, -f.z)
        .normalize();
    };
    const d1 = new THREE.Vector3(),
      d2 = new THREE.Vector3(),
      mid = new THREE.Vector3();
    for (const lat0 of [22, 34, 44, 52, 58, 63])
      for (let lon0 = -180; lon0 < 180; lon0 += 30) {
        const p = lonLat(lon0 + (lat0 % 20), lat0, 1.0);
        // Out of the ground: against the field in the north, where it points down.
        const sign = dir(p, d1).dot(p) > 0 ? 1 : -1;
        for (let k = 0; k < 900; k++) {
          const r = p.length(),
            h = 0.012 * r * sign;
          dir(p, d1);
          mid.copy(p).addScaledVector(d1, h / 2);
          dir(mid, d2);
          const q = p.clone().addScaledVector(d2, h);
          const rq = q.length();
          c.copy(inner).lerp(outer, Math.min(1, (Math.max(r, rq) - 1) / 4));
          pos.push(p.x, p.y, p.z, q.x, q.y, q.z);
          col.push(c.r, c.g, c.b, c.r, c.g, c.b);
          p.copy(q);
          if (rq < 1 || rq > 10) break;
        }
      }
    if (this.lines) {
      this.group.remove(this.lines);
      this.lines.geometry.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    this.lines = new THREE.LineSegments(
      g,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.lines.renderOrder = 4;
    this.group.add(this.lines);
  }

  /** The paths of the two dip poles, and where they are in the year shown. */
  setPoles(north: [number, number][], south: [number, number][], now: [number, number][]): void {
    if (this.tracks) this.group.remove(this.tracks);
    this.tracks = new THREE.Group();
    for (const [path, color] of [
      [north, 0xfbbf24],
      [south, 0xfb923c],
    ] as const) {
      const g = new THREE.BufferGeometry().setFromPoints(
        path.map(([lon, lat]) => lonLat(lon, lat, 1.006)),
      );
      this.tracks.add(
        new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 })),
      );
    }
    this.group.add(this.tracks);
    if (this.poles) {
      this.group.remove(this.poles);
      this.poles.geometry.dispose();
    }
    this.poles = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(now.map(([lon, lat]) => lonLat(lon, lat, 1.008))),
      new THREE.PointsMaterial({ color: 0xfff3c4, size: 9, sizeAttenuation: false }),
    );
    this.poles.renderOrder = 5;
    this.group.add(this.poles);
  }

  /** The axis of the dipole, through the Earth and a little out on each side. */
  setAxis([lon, lat]: [number, number]): void {
    if (this.axis) {
      this.group.remove(this.axis);
      this.axis.geometry.dispose();
    }
    const a = lonLat(lon, lat, 1.5);
    this.axis = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([a.clone().negate(), a]),
      new THREE.LineDashedMaterial({
        color: 0xe2e8f0,
        dashSize: 0.04,
        gapSize: 0.03,
        transparent: true,
        opacity: 0.6,
      }),
    );
    this.axis.computeLineDistances();
    this.group.add(this.axis);
  }

  setLines(on: boolean): void {
    if (this.lines) this.lines.visible = on;
  }

  setVisible(on: boolean): void {
    this.group.visible = on;
    this.sphere.visible = on;
  }
}
