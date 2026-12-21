/* ORBIT, level 1: «Potetjorda», the geoid. Where the sea would stand if it lay still and followed
   gravity alone, above or below the smooth ellipsoid: from −107 m south of Sri Lanka to +86 m
   over New Guinea. The globe is drawn with the heights blown up many thousand times, so the
   Earth looks like a lumpy potato, and coloured by them. From EGM2008 (data/earth/geoid.bin,
   made by pipeline/geoid.ts). */

import * as THREE from "three";
import { ramp } from "./sea.ts";
import type { OrbitScene } from "./scene.ts";

export interface GeoidGrid {
  rows: number;
  columns: number;
  step: number;
  lat0: number;
  lon0: number;
  /** Metres per unit in the file. */
  unit: number;
  high: [number, number, number];
  low: [number, number, number];
  source: string;
}

/** The colours by height in metres: blue lows, green near zero, red highs. */
export const GEOID_STOPS = [
  [-100, "#1d4ed8"],
  [-50, "#38bdf8"],
  [0, "#6ee7b7"],
  [40, "#facc15"],
  [80, "#ef4444"],
] as const;

const R_EARTH = 6_371_000;
const DEG = Math.PI / 180;

/** The geoid height in metres at a place, between the four grid points around it. */
export function geoidAt(g: GeoidGrid, values: Int16Array, lon: number, lat: number): number {
  const y = Math.max(0, Math.min(g.rows - 1.000001, (g.lat0 - lat) / g.step)),
    x = ((((lon - g.lon0) / g.step) % g.columns) + g.columns) % g.columns;
  const r = Math.floor(y),
    c = Math.floor(x),
    fy = y - r,
    fx = x - c,
    c1 = (c + 1) % g.columns;
  const v = (rr: number, cc: number) => values[rr * g.columns + cc];
  const top = v(r, c) * (1 - fx) + v(r, c1) * fx,
    bottom = v(r + 1, c) * (1 - fx) + v(r + 1, c1) * fx;
  return (top * (1 - fy) + bottom * fy) * g.unit;
}

/** Longitude and latitude of a direction from the Earth's centre, in the Earth's own axes. */
const lonLatOf = (v: THREE.Vector3): [number, number] => [
  Math.atan2(-v.z, v.x) / DEG,
  Math.asin(Math.max(-1, Math.min(1, v.y))) / DEG,
];

export class Potato {
  private scene: OrbitScene;
  private mesh: THREE.Mesh;
  private dirs: Float32Array;
  private heights: Float32Array;
  grid: GeoidGrid | null = null;
  private values: Int16Array | null = null;
  /** How many times the heights are blown up. */
  scale = 0;

  constructor(scene: OrbitScene) {
    this.scene = scene;
    const geo = new THREE.SphereGeometry(1, 360, 180);
    const pos = geo.attributes.position;
    this.dirs = Float32Array.from(pos.array as Float32Array);
    this.heights = new Float32Array(pos.count);
    geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uDay: { value: null } },
      vertexColors: true,
      vertexShader: `varying vec3 vC; varying vec3 vN; varying vec3 vO;
        void main(){ vC = color; vO = normalize(position); vN = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform sampler2D uDay; varying vec3 vC; varying vec3 vN; varying vec3 vO;
        void main(){
          vec3 n = normalize(vN);
          // Lit from above the camera's left shoulder, so the bumps show from every side.
          float light = .3 + .8 * max(dot(n, normalize(vec3(-.45, .55, .7))), 0.);
          // The continents a little brighter than the sea, from the Blue Marble.
          vec2 uv = vec2(atan(-vO.z, vO.x) / 6.2831853 + .5, asin(clamp(vO.y, -1., 1.)) / 3.1415927 + .5);
          vec3 g = texture2D(uDay, uv).rgb;
          float sea = smoothstep(0.1, 0.0, g.r + g.g * .5 - g.b * .6);
          vec3 c = pow(vC, vec3(2.2)) * mix(1.05, .62, sea);
          gl_FragColor = vec4(c * light * .8, 1.);
        }`,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.visible = false;
    scene.earth.add(this.mesh);
  }

  /** The grid has loaded: the height and the colour of each point of the mesh. */
  setGrid(grid: GeoidGrid, values: Int16Array) {
    this.grid = grid;
    this.values = values;
    const col = this.mesh.geometry.attributes.color as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let k = 0; k < this.heights.length; k++) {
      v.fromArray(this.dirs, k * 3);
      const [lon, lat] = lonLatOf(v);
      const h = geoidAt(grid, values, lon, lat);
      this.heights[k] = h;
      const [r, g, b] = ramp(GEOID_STOPS, h);
      col.setXYZ(k, r / 255, g / 255, b / 255);
    }
    col.needsUpdate = true;
    this.setScale(this.scale);
  }

  /** Blow the heights up `scale` times (0 is the smooth sphere). */
  setScale(scale: number) {
    this.scale = scale;
    const geo = this.mesh.geometry,
      pos = geo.attributes.position as THREE.BufferAttribute,
      d = this.dirs;
    for (let k = 0; k < this.heights.length; k++) {
      const r = 1 + (this.heights[k] * scale) / R_EARTH;
      pos.setXYZ(k, d[k * 3] * r, d[k * 3 + 1] * r, d[k * 3 + 2] * r);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  }

  /** The height in metres at a place, once loaded. */
  at(lon: number, lat: number): number | null {
    return this.grid && this.values ? geoidAt(this.grid, this.values, lon, lat) : null;
  }

  /** The place under a point on the screen, on the blown-up surface: [lon, lat], or null. */
  pick(x: number, y: number): [number, number] | null {
    if (!this.grid) return null;
    const s = this.scene,
      ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((x / s.width) * 2 - 1, -(y / s.height) * 2 + 1), s.camera);
    const centre = s.earth.getWorldPosition(new THREE.Vector3()),
      sphere = new THREE.Sphere(centre, 1),
      hit = new THREE.Vector3();
    // Hit the sphere, read the height there, hit the sphere of that radius, and again.
    for (let k = 0; k < 4; k++) {
      if (!ray.ray.intersectSphere(sphere, hit)) return null;
      const [lon, lat] = lonLatOf(s.earth.worldToLocal(hit.clone()).normalize());
      sphere.radius = 1 + ((this.at(lon, lat) ?? 0) * this.scale) / R_EARTH;
      if (k === 3) return [lon, lat];
    }
    return null;
  }

  setVisible(on: boolean) {
    const s = this.scene;
    if (on === this.mesh.visible) return;
    this.mesh.visible = on;
    (this.mesh.material as THREE.ShaderMaterial).uniforms.uDay.value =
      s.earthMat.uniforms.uDay.value;
    s.globe.visible = !on;
    s.atmo.visible = !on && s.layerState.atmosphere !== false;
    s.setToday(!on);
  }
}
