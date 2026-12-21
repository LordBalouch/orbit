/* ORBIT, level 1: the tectonic plates. The boundaries between them today from Peter Bird's
   PB2002 model, coloured by what happens there (data/earth/plates.json), and the coastlines of
   the continents back to Pangea from the plate model of Müller et al. 2019
   (data/earth/pangea/{ma}.json). Both are made by pipeline/plates.ts. */
import * as THREE from "three";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { lonLat } from "./scene.ts";
import { tr } from "../shared/language.ts";

/** What happens at a boundary, as four kinds. PB2002's seven classes fall into them. */
export const KINDS = [
  { color: "#34d399", no: "Spredning", en: "Spreading" },
  { color: "#f43f5e", no: "Subduksjon", en: "Subduction" },
  { color: "#f59e0b", no: "Kollisjon", en: "Collision" },
  { color: "#a78bfa", no: "Glir forbi", en: "Sliding past" },
] as const;
// PB2002's classes in the order of the file: OSR, CRB, SUB, OCB, CCB, OTF, CTF.
const KIND_OF = [0, 0, 1, 2, 2, 3, 3];
export const CLASS_NAMES: [string, string][] = [
  ["havrygg", "spreading ridge"],
  ["riftdal på land", "continental rift"],
  ["subduksjonssone", "subduction zone"],
  ["sammenstøt under havet", "oceanic convergent boundary"],
  ["sammenstøt mellom kontinenter", "continental convergent boundary"],
  ["transformforkastning under havet", "oceanic transform fault"],
  ["transformforkastning på land", "continental transform fault"],
];
export const kindOf = (c: number) => KIND_OF[c];

// The 52 plates of PB2002.
const PLATES: Record<string, [string, string]> = {
  AF: ["Den afrikanske", "African"],
  AM: ["Amur-", "Amur"],
  AN: ["Den antarktiske", "Antarctic"],
  AP: ["Altiplano-", "Altiplano"],
  AR: ["Den arabiske", "Arabian"],
  AS: ["Egeerhav-", "Aegean Sea"],
  AT: ["Anatolia-", "Anatolian"],
  AU: ["Den australske", "Australian"],
  BH: ["Birds Head-", "Birds Head"],
  BR: ["Balmoral Reef-", "Balmoral Reef"],
  BS: ["Bandahav-", "Banda Sea"],
  BU: ["Burma-", "Burma"],
  CA: ["Den karibiske", "Caribbean"],
  CL: ["Karoline-", "Caroline"],
  CO: ["Cocos-", "Cocos"],
  CR: ["Conway Reef-", "Conway Reef"],
  EA: ["Påskeøy-", "Easter"],
  EU: ["Den eurasiske", "Eurasian"],
  FT: ["Futuna-", "Futuna"],
  GP: ["Galápagos-", "Galápagos"],
  IN: ["Den indiske", "Indian"],
  JF: ["Juan de Fuca-", "Juan de Fuca"],
  JZ: ["Juan Fernández-", "Juan Fernández"],
  KE: ["Kermadec-", "Kermadec"],
  MA: ["Mariana-", "Mariana"],
  MN: ["Manus-", "Manus"],
  MO: ["Maoke-", "Maoke"],
  MS: ["Molukkhav-", "Molucca Sea"],
  NA: ["Den nordamerikanske", "North American"],
  NB: ["Nord-Bismarck-", "North Bismarck"],
  ND: ["Nord-Andes-", "North Andes"],
  NH: ["Ny-Hebridene-", "New Hebrides"],
  NI: ["Niuafo'ou-", "Niuafo'ou"],
  NZ: ["Nazca-", "Nazca"],
  OK: ["Okhotsk-", "Okhotsk"],
  ON: ["Okinawa-", "Okinawa"],
  PA: ["Stillehavs-", "Pacific"],
  PM: ["Panama-", "Panama"],
  PS: ["Filippinhav-", "Philippine Sea"],
  RI: ["Rivera-", "Rivera"],
  SA: ["Den søramerikanske", "South American"],
  SB: ["Sør-Bismarck-", "South Bismarck"],
  SC: ["Scotia-", "Scotia"],
  SL: ["Shetland-", "Shetland"],
  SO: ["Somali-", "Somali"],
  SS: ["Salomonhav-", "Solomon Sea"],
  SU: ["Sunda-", "Sunda"],
  SW: ["Sandwich-", "Sandwich"],
  TI: ["Timor-", "Timor"],
  TO: ["Tonga-", "Tonga"],
  WL: ["Woodlark-", "Woodlark"],
  YA: ["Yangtze-", "Yangtze"],
};
/** «Den eurasiske platen», «Amurplaten»; «the Eurasian plate». */
export function plateName(code: string): string {
  const [no, en] = PLATES[code] ?? [code, code];
  return tr(no.endsWith("-") ? `${no.slice(0, -1)}platen` : `${no} platen`, `the ${en} plate`);
}

interface PlateLine {
  c: number;
  a: string;
  b: string;
  xy: number[];
  v: number[];
}
interface PlatesFile {
  classes: string[];
  lines: PlateLine[];
  km: number[];
  source: string;
}
/** A step of a boundary: the line, which step, and its middle. */
export interface PlateStep {
  line: PlateLine;
  k: number;
  lon: number;
  lat: number;
}

const DEG = Math.PI / 180;
/** The angle between two places, in degrees. */
function arc(lon1: number, lat1: number, lon2: number, lat2: number): number {
  const s =
    Math.sin(lat1 * DEG) * Math.sin(lat2 * DEG) +
    Math.cos(lat1 * DEG) * Math.cos(lat2 * DEG) * Math.cos((lon2 - lon1) * DEG);
  return Math.acos(Math.max(-1, Math.min(1, s))) / DEG;
}

/** Undo the packing of a coastline ring: whole tenths, each point after the first relative to
    the one before. Gives [lon, lat, …] in degrees. */
export function unpackRing(packed: readonly number[]): number[] {
  const out: number[] = [];
  let x = 0,
    y = 0;
  for (let k = 0; k + 1 < packed.length; k += 2) {
    x += packed[k];
    y += packed[k + 1];
    out.push(x / 10, y / 10);
  }
  return out;
}

interface PlatesScene {
  earth: THREE.Object3D;
  sun: THREE.Vector3;
  width: number;
  height: number;
}

const getOk = (url: string) => fetch(url).then((r) => (r.ok ? r : Promise.reject(new Error(url))));

export class Plates {
  data: PlatesFile | null = null;
  /** The kinds of boundary that are hidden. */
  hidden = new Set<number>();
  private readonly scene: PlatesScene;
  private loading: Promise<PlatesFile> | null = null;
  private lines: LineSegments2 | null = null;
  private steps: PlateStep[] = [];
  private on = false;

  constructor(scene: PlatesScene) {
    this.scene = scene;
  }

  load(): Promise<PlatesFile> {
    this.loading ??= getOk("data/earth/plates.json")
      .then((r) => r.json() as Promise<PlatesFile>)
      .then((d) => {
        this.data = d;
        for (const line of d.lines)
          for (let k = 0; k < line.v.length; k++) {
            const [x0, y0, x1, y1] = line.xy.slice(k * 2, k * 2 + 4);
            this.steps.push({ line, k, lon: midLon(x0, x1), lat: (y0 + y1) / 2 });
          }
        this.draw();
        return d;
      });
    this.loading.catch(() => {
      this.loading = null;
    });
    return this.loading;
  }

  private draw() {
    if (!this.data) return;
    const pos: number[] = [],
      col: number[] = [];
    const c = new THREE.Color();
    for (const line of this.data.lines) {
      const kind = kindOf(line.c);
      if (this.hidden.has(kind)) continue;
      c.set(KINDS[kind].color);
      for (let k = 0; k + 3 < line.xy.length; k += 2) {
        const a = lonLat(line.xy[k], line.xy[k + 1], 1.0058),
          b = lonLat(line.xy[k + 2], line.xy[k + 3], 1.0058);
        pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
        col.push(c.r, c.g, c.b, c.r, c.g, c.b);
      }
    }
    if (this.lines) {
      this.scene.earth.remove(this.lines);
      this.lines.geometry.dispose();
    }
    if (!pos.length) {
      this.lines = null;
      return;
    }
    const g = new LineSegmentsGeometry().setPositions(pos).setColors(col);
    const m = new LineMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      linewidth: 2.4,
    });
    m.resolution.set(this.scene.width || 1, this.scene.height || 1);
    this.lines = new LineSegments2(g, m);
    this.lines.renderOrder = 13;
    this.lines.visible = this.on;
    this.scene.earth.add(this.lines);
  }

  toggle(kind: number): void {
    if (this.hidden.has(kind)) this.hidden.delete(kind);
    else this.hidden.add(kind);
    this.draw();
  }

  setVisible(on: boolean): void {
    this.on = on;
    if (this.lines) this.lines.visible = on;
  }

  frame(): void {
    if (this.on && this.lines)
      this.lines.material.resolution.set(this.scene.width, this.scene.height);
  }

  /** The step of a shown boundary nearest a place, if it is within `within` degrees. */
  nearest(lon: number, lat: number, within = 1.5): PlateStep | null {
    let best: PlateStep | null = null,
      d = within;
    for (const s of this.steps) {
      if (this.hidden.has(kindOf(s.line.c)) || Math.abs(s.lat - lat) > d) continue;
      const a = arc(lon, lat, s.lon, s.lat);
      if (a < d) [best, d] = [s, a];
    }
    return best;
  }

  /** How far, in degrees, a place is from the nearest boundary (all kinds). */
  distance(lon: number, lat: number): number {
    let d = 180;
    for (const s of this.steps)
      if (Math.abs(s.lat - lat) < d) d = Math.min(d, arc(lon, lat, s.lon, s.lat));
    return d;
  }
}

const midLon = (a: number, b: number) => {
  const m = (a + b) / 2;
  return Math.abs(a - b) > 180 ? (m > 0 ? m - 180 : m + 180) : m;
};

/* The Earth long ago: the coastlines then, painted on a map that covers the globe. */
export class Pangea {
  ma = 0;
  private readonly canvas = document.createElement("canvas");
  private readonly tex: THREE.CanvasTexture;
  private readonly sphere: THREE.Mesh;
  private readonly cache = new Map<number, Promise<number[][]>>();
  private on = false;

  constructor(scene: PlatesScene) {
    this.canvas.width = 2048;
    this.canvas.height = 1024;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.minFilter = THREE.LinearFilter;
    this.tex.generateMipmaps = false;
    const material = new THREE.ShaderMaterial({
      uniforms: { uTex: { value: this.tex }, uSun: { value: scene.sun } },
      vertexShader: `varying vec3 vO; varying vec3 vN;
        void main(){ vO = position; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform sampler2D uTex; uniform vec3 uSun; varying vec3 vO; varying vec3 vN;
        void main(){
          vec3 o = normalize(vO);
          vec2 uv = vec2(atan(-o.z, o.x) / 6.2831853 + .5, asin(clamp(o.y, -1., 1.)) / 3.1415927 + .5);
          vec3 c = pow(texture2D(uTex, uv).rgb, vec3(2.2));
          float light = .5 + .5 * smoothstep(-.25, .35, dot(normalize(vN), uSun));
          gl_FragColor = vec4(c * light * .42, 1.);
        }`,
    });
    this.sphere = new THREE.Mesh(new THREE.SphereGeometry(1.0012, 128, 96), material);
    this.sphere.renderOrder = 1;
    this.sphere.visible = false;
    scene.earth.add(this.sphere);
  }

  private get(ma: number): Promise<number[][]> {
    let p = this.cache.get(ma);
    if (!p) {
      p = getOk(`data/earth/pangea/${ma}.json`).then((r) => r.json() as Promise<number[][]>);
      p.catch(() => this.cache.delete(ma));
      this.cache.set(ma, p);
    }
    return p;
  }

  /** Shows the Earth `ma` million years ago (0 is today: the map is hidden). */
  async show(ma: number): Promise<void> {
    this.ma = ma;
    if (!ma) {
      this.sphere.visible = false;
      return;
    }
    const rings = await this.get(ma);
    if (this.ma !== ma) return;
    this.paint(rings);
    this.sphere.visible = this.on;
    // The next step back is fetched while this one is looked at.
    if (ma < 250) this.get(ma + 10).catch(() => {});
  }

  private paint(rings: number[][]) {
    const ctx = this.canvas.getContext("2d")!,
      W = this.canvas.width,
      H = this.canvas.height;
    const sea = ctx.createLinearGradient(0, 0, 0, H);
    sea.addColorStop(0, "#1b3f66");
    sea.addColorStop(0.5, "#0f3a68");
    sea.addColorStop(1, "#1b3f66");
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, W, H);
    const path = (r: number[]) => {
      ctx.beginPath();
      for (let k = 0; k + 1 < r.length; k += 2) {
        const x = ((r[k] + 180) / 360) * W,
          y = ((90 - r[k + 1]) / 180) * H;
        if (k) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.closePath();
    };
    const all = rings.map(unpackRing);
    // A shallow shelf round the land, then the land.
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#2f6f8f";
    ctx.lineWidth = 7;
    for (const r of all) {
      path(r);
      ctx.stroke();
    }
    // The pieces of land lie edge to edge: an outline in the same colour closes the seams.
    ctx.fillStyle = ctx.strokeStyle = "#b3a274";
    ctx.lineWidth = 1.5;
    for (const r of all) {
      path(r);
      ctx.fill();
      ctx.stroke();
    }
    this.tex.needsUpdate = true;
  }

  setVisible(on: boolean): void {
    this.on = on;
    this.sphere.visible = on && this.ma > 0;
  }
}
