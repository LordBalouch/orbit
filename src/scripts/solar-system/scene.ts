/* ORBIT level 2: the solar system in 3D. Units: AU. Frame: heliocentric ecliptic J2000, with
   the ecliptic as the horizontal plane (ecliptic x, y, z -> three.js x, z, -y).

   The small bodies are moved on the graphics card: each point carries its orbital elements, and
   the vertex shader solves Kepler's equation for the current time. Planets and spacecraft are
   placed from JavaScript (kepler.ts). Levels 3 to 6 and the black holes build on this scene. */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

import type { BodySpec } from "./globes.ts";

/** A point in the ecliptic frame: x, y, z (AU). */
type Point = ArrayLike<number>;

/** An ecliptic point as a three.js vector (the ecliptic is the horizontal plane). */
export const toThree = (p: Point, out = new THREE.Vector3()): THREE.Vector3 =>
  out.set(p[0], p[2], -p[1]);
/** A colour "#rrggbb" as linear RGB. */
export const lin = (h: string): number[] =>
  [1, 3, 5].map((k) => (parseInt(h.slice(k, k + 2), 16) / 255) ** 2.2);

interface Flight {
  fromT: THREE.Vector3;
  toT: THREE.Vector3;
  d0: number;
  d1: number;
  dir0: THREE.Vector3;
  dir1: THREE.Vector3;
  start: number;
  ms: number;
}
/** The part of the screen to mark things in, px. */
export interface ScreenBox {
  l: number;
  t: number;
  r: number;
  b: number;
}
type Uniforms = Record<string, THREE.IUniform>;
/** Slow at both ends, fast in the middle (cubic). */
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const uniformsOf = (m: THREE.Material): Uniforms => (m as THREE.ShaderMaterial).uniforms;

// GLSL: position on an ellipse from elements (degrees) and the days since the epoch.
const KEPLER_GLSL = `
const float DEG = 0.017453292519943295;
vec3 keplerPos(vec3 el1, vec3 el2, float dt){
  float a = el1.x, e = el1.y, inc = el1.z * DEG, node = el2.x * DEG, peri = el2.y * DEG;
  float M = mod(el2.z + 0.9856076686 / pow(a, 1.5) * dt, 360.) * DEG;
  if (M > 3.14159265) M -= 6.28318531;
  float E = M + e * sin(M);
  for (int k = 0; k < 12; k++) { E -= (E - e * sin(E) - M) / (1. - e * cos(E)); }
  float xp = a * (cos(E) - e), yp = a * sqrt(1. - e * e) * sin(E);
  float cw = cos(peri), sw = sin(peri), cO = cos(node), sO = sin(node), ci = cos(inc), si = sin(inc);
  vec3 p = vec3((cw * cO - sw * sO * ci) * xp + (-sw * cO - cw * sO * ci) * yp,
                (cw * sO + sw * cO * ci) * xp + (-sw * sO + cw * cO * ci) * yp,
                sw * si * xp + cw * si * yp);
  return vec3(p.x, p.z, -p.y);
}`;

// 3D simplex noise (Ashima Arts / Stefan Gustavson, MIT), for the Sun's surface and corona.
const NOISE_GLSL = `
vec3 m289(vec3 x){ return x - floor(x * (1. / 289.)) * 289.; } vec4 m289(vec4 x){ return x - floor(x * (1. / 289.)) * 289.; }
vec4 perm(vec4 x){ return m289(((x * 34.) + 1.) * x); } vec4 tis(vec4 r){ return 1.79284291400159 - .85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1. / 6., 1. / 3.); const vec4 D = vec4(0., .5, 1., 2.);
  vec3 i = floor(v + dot(v, C.yyy)), x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz), l = 1. - g, i1 = min(g.xyz, l.zxy), i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx, x2 = x0 - i2 + C.yyy, x3 = x0 - D.yyy;
  i = m289(i);
  vec4 p = perm(perm(perm(i.z + vec4(0., i1.z, i2.z, 1.)) + i.y + vec4(0., i1.y, i2.y, 1.)) + i.x + vec4(0., i1.x, i2.x, 1.));
  vec3 ns = .142857142857 * D.wyz - D.xzx;
  vec4 j = p - 49. * floor(p * ns.z * ns.z), x_ = floor(j * ns.z), y_ = floor(j - 7. * x_);
  vec4 x = x_ * ns.x + ns.yyyy, y = y_ * ns.x + ns.yyyy, h = 1. - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy), b1 = vec4(x.zw, y.zw), s0 = floor(b0) * 2. + 1., s1 = floor(b1) * 2. + 1., sh = -step(h, vec4(0.));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy, a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x), p1 = vec3(a0.zw, h.y), p2 = vec3(a1.xy, h.z), p3 = vec3(a1.zw, h.w);
  vec4 nm = tis(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3))); p0 *= nm.x; p1 *= nm.y; p2 *= nm.z; p3 *= nm.w;
  vec4 m = max(.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.); m = m * m;
  return 42. * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}`;

// The mean colour of the photographed part of a map (black is left out), linear.
function meanColour(img: CanvasImageSource): THREE.Color {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 32;
  const x = c.getContext("2d")!;
  x.drawImage(img, 0, 0, 64, 32);
  const d = x.getImageData(0, 0, 64, 32).data;
  const sum = [0, 0, 0];
  let n = 0;
  for (let k = 0; k < d.length; k += 4) {
    if (Math.max(d[k], d[k + 1], d[k + 2]) < 12) continue;
    for (let i = 0; i < 3; i++) sum[i] += (d[k + i] / 255) ** 2.2;
    n++;
  }
  const [r, g, b] = sum.map((v) => (n ? v / n : 0.16));
  return new THREE.Color(r, g, b);
}

export class SolScene {
  readonly still: boolean;
  readonly renderer: THREE.WebGLRenderer;
  readonly px: number;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  readonly composer: EffectComposer;
  readonly bloom: UnrealBloomPass;
  /** The Sun in view space, for lighting the globes. */
  readonly uSunV = { value: new THREE.Vector3() };
  width = 0;
  height = 0;
  fly: Flight | null = null;
  starField!: THREE.Points;
  sunPoint!: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  grid?: THREE.Object3D;
  // The small bodies
  nSmall = 0;
  small?: THREE.Points;
  smallMat?: THREE.ShaderMaterial;
  private smallCol?: THREE.BufferAttribute;
  private smallSize?: THREE.BufferAttribute;
  private smallVis?: THREE.BufferAttribute;
  // Markers, black holes, orbits, trajectories, links
  markers?: THREE.Points;
  markerPos?: THREE.BufferAttribute;
  markerColor?: THREE.BufferAttribute;
  markerSize?: THREE.BufferAttribute;
  holeMarks?: THREE.Points;
  private holePos?: THREE.BufferAttribute;
  orbitGroup?: THREE.Group;
  private orbitLines?: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>[];
  private trajLines?: THREE.Line<THREE.BufferGeometry, THREE.ShaderMaterial>[];
  private selOrbit: THREE.LineLoop | null = null;
  private links?: THREE.LineSegments;
  private linkMat?: THREE.ShaderMaterial;
  private linkPos = new Float32Array(0);
  private linkT = new Float32Array(0);
  private linkDir = new Float32Array(0);
  private linkMax = 0;
  // The globes
  bodySpecs?: BodySpec[];
  bodies?: THREE.Group[];
  private sunMat?: THREE.ShaderMaterial;
  private corona?: THREE.Mesh;
  private coronaMat?: THREE.ShaderMaterial;
  private texLoader?: THREE.TextureLoader;
  private mapTick = 0;
  private bloomBase?: number;
  private flare?: { box: HTMLElement; parts: HTMLElement[] };
  // The moons' orbits round their planets
  private localLines?: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>[];
  private localColor: THREE.ColorRepresentation = 0;
  // Scratch vectors
  private readonly v = new THREE.Vector3();

  constructor(canvas: HTMLElement, { still = false }: { still?: boolean } = {}) {
    this.still = still;
    this.renderer = new THREE.WebGLRenderer({
      canvas: canvas as HTMLCanvasElement,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x02040a, 1);
    this.px = this.renderer.getPixelRatio();
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.0005, 6000);
    this.camera.position.set(0, 3.2, 4.2);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 0.01;
    this.controls.maxDistance = 900;
    this.controls.rotateSpeed = 0.5;
    this.controls.zoomSpeed = 1.1;
    this.controls.zoomToCursor = true;

    this.addStars();
    this.addSun();
    this.addEcliptic();

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.8, 0.5, 0.3);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize(): void {
    const w = this.renderer.domElement.clientWidth || window.innerWidth;
    const h = this.renderer.domElement.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.width = w;
    this.height = h;
  }

  // Background stars: decoration, not real positions (the star map is level 3).
  protected addStars(): void {
    const n = 3000;
    const pos = new Float32Array(n * 3);
    const size = new Float32Array(n);
    let seed = 11;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1;
      const a = rnd() * Math.PI * 2;
      const r = 4000;
      const s = Math.sqrt(1 - u * u);
      pos.set([r * s * Math.cos(a), r * u, r * s * Math.sin(a)], i * 3);
      size[i] = 0.4 + rnd() ** 6 * 2.2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    this.starField = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uScale: { value: this.px } },
        vertexShader: `attribute float aSize; uniform float uScale;
        void main(){ gl_PointSize = aSize * uScale; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
        fragmentShader: `void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
        gl_FragColor = vec4(pow(vec3(.55,.62,.75), vec3(2.2)), .45 * smoothstep(.5, 0., d)); }`,
      }),
    );
    this.starField.frustumCulled = false;
    this.scene.add(this.starField);
  }

  // The Sun: a glow that keeps a fixed size on screen, so it stays visible from far out.
  protected addSun(): void {
    const g = new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(3), 3),
    );
    this.sunPoint = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uScale: { value: this.px } },
        vertexShader: `uniform float uScale; void main(){ gl_PointSize = 44. * uScale; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: `void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
        float core = smoothstep(.22, .0, d), halo = pow(1. - d, 3.);
        gl_FragColor = vec4(pow(vec3(1., .82, .45), vec3(2.2)) * (core * 2.2 + halo * .9), core + halo * .8); }`,
      }),
    );
    this.scene.add(this.sunPoint);
  }

  // A faint ring grid in the ecliptic plane at 1, 2, 5, 10, 20, 50 and 100 AU.
  protected addEcliptic(): void {
    const pts: THREE.Vector3[] = [];
    for (const r of [1, 2, 5, 10, 20, 50, 100]) {
      for (let k = 0; k < 256; k++) {
        const a = (k / 256) * Math.PI * 2;
        const b = ((k + 1) / 256) * Math.PI * 2;
        pts.push(
          new THREE.Vector3(r * Math.cos(a), 0, r * Math.sin(a)),
          new THREE.Vector3(r * Math.cos(b), 0, r * Math.sin(b)),
        );
      }
    }
    this.grid = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x1b3a5c, transparent: true, opacity: 0.28 }),
    );
    this.scene.add(this.grid);
  }

  /* Small bodies. el: Float32Array(6n) with a, e, i, node, peri, mean anomaly; ep: epoch in days
     from J2000; colors (3n, linear), sizes (n). */
  setSmallBodies(
    n: number,
    el: Float32Array,
    ep: Float32Array,
    colors: Float32Array,
    sizes: Float32Array,
  ): void {
    this.nSmall = n;
    const el1 = new Float32Array(n * 3);
    const el2 = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      el1.set([el[k * 6], el[k * 6 + 1], el[k * 6 + 2]], k * 3);
      el2.set([el[k * 6 + 3], el[k * 6 + 4], el[k * 6 + 5]], k * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aEl1", new THREE.BufferAttribute(el1, 3));
    g.setAttribute("aEl2", new THREE.BufferAttribute(el2, 3));
    g.setAttribute("aEp", new THREE.BufferAttribute(ep, 1));
    this.smallCol = new THREE.BufferAttribute(colors, 3);
    this.smallSize = new THREE.BufferAttribute(sizes, 1);
    this.smallVis = new THREE.BufferAttribute(new Float32Array(n).fill(1), 1);
    g.setAttribute("aColor", this.smallCol);
    g.setAttribute("aSize", this.smallSize);
    g.setAttribute("aVis", this.smallVis);
    this.smallMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uT: { value: 0 },
        uScale: { value: this.px },
        uDim: { value: 1 },
        uRes: { value: new THREE.Vector2(1, 1) },
      },
      vertexShader: `${KEPLER_GLSL}
        attribute vec3 aEl1; attribute vec3 aEl2; attribute float aEp; attribute vec3 aColor; attribute float aSize; attribute float aVis;
        #ifdef COMETS
        attribute float aComet;
        #endif
        uniform float uT; uniform float uScale; uniform float uDim; uniform vec2 uRes; varying vec3 vC; varying float vA; varying vec3 vTail;
        void main(){
          vec3 p = keplerPos(aEl1, aEl2, uT - aEp);
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          float near = clamp(1.2 / sqrt(-mv.z), 0.75, 1.6);
          gl_PointSize = aSize * near * mix(0.6, 1., aVis) * uScale;
          vC = aColor; vA = mix(0.05, 1., aVis) * uDim; vTail = vec3(0.);
          #ifdef COMETS
          float r = length(p);
          if (aComet > .5 && r < 3. && aVis > .5) {
            // The tail: straight away from the Sun, from nothing at 3 AU to about 0.3 AU close in.
            float L = .3 * pow(clamp((3. - r) / 2.4, 0., 1.), 1.5);
            vec4 t = projectionMatrix * (modelViewMatrix * vec4(p * (1. + L / r), 1.));
            vec2 dpx = (t.xy / t.w - gl_Position.xy / gl_Position.w) * .5 * uRes;
            float len = min(length(dpx), 240.);
            if (len > 3. && t.w > 0.) {
              gl_PointSize = max(gl_PointSize, 2. * len);
              vTail = vec3(normalize(dpx) * vec2(1., -1.), gl_PointSize);
            }
          }
          #endif
        }`,
      fragmentShader: `varying vec3 vC; varying float vA; varying vec3 vTail;
        void main(){ vec2 q = gl_PointCoord - .5; float d = length(q);
          if (vTail.z > .5) {
            // Head at the middle, tail towards vTail.xy (point coordinates, y down), widening outwards.
            vec2 dir = normalize(vTail.xy + 1e-6); float along = dot(q, dir), across = abs(q.x * dir.y - q.y * dir.x);
            float w = 2.5 / vTail.z + .09 * along;
            float tail = step(0., along) * smoothstep(.5, 0., along) * smoothstep(w, 0., across);
            float head = smoothstep(4. / vTail.z, 0., d);
            float a = max(tail * .22 * (1. - along * 1.6), head * .8);
            if (a < .01) discard;
            gl_FragColor = vec4(mix(vec3(.45, .7, 1.), vec3(.9, .95, 1.), head) * .8, a * vA); return;
          }
          if (d > .5) discard;
          float core = smoothstep(.5, .0, d);
          gl_FragColor = vec4(vC * (.5 + core * .9), vA * core); }`,
    });
    this.small = new THREE.Points(g, this.smallMat);
    this.small.frustumCulled = false;
    this.scene.add(this.small);
  }
  setSmallColors(c: ArrayLike<number>): void {
    if (!this.smallCol) return;
    (this.smallCol.array as Float32Array).set(c);
    this.smallCol.needsUpdate = true;
  }
  setSmallSizes(s: ArrayLike<number>): void {
    if (!this.smallSize) return;
    (this.smallSize.array as Float32Array).set(s);
    this.smallSize.needsUpdate = true;
  }
  setSmallVisible(v: ArrayLike<number>): void {
    if (!this.smallVis) return;
    (this.smallVis.array as Float32Array).set(v);
    this.smallVis.needsUpdate = true;
  }
  setSmallDim(d: number): void {
    if (this.smallMat) this.smallMat.uniforms.uDim.value = d;
  }

  // Planets (and anything else drawn as a bright marker): positions set every frame.
  setMarkers(colors: Float32Array, sizes: Float32Array): void {
    const n = sizes.length;
    const g = new THREE.BufferGeometry();
    this.markerPos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(
      THREE.DynamicDrawUsage,
    );
    g.setAttribute("position", this.markerPos);
    this.markerColor = new THREE.BufferAttribute(colors, 3);
    g.setAttribute("aColor", this.markerColor);
    this.markerSize = new THREE.BufferAttribute(sizes, 1);
    g.setAttribute("aSize", this.markerSize);
    // Hidden markers have NaN positions; a fixed bounding sphere keeps three.js from measuring them.
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
    this.markers = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uScale: { value: this.px } },
        vertexShader: `attribute vec3 aColor; attribute float aSize; uniform float uScale; varying vec3 vC;
        void main(){ gl_PointSize = aSize * uScale; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); vC = aColor;
          if (position.x != position.x || aSize <= 0.) gl_Position = vec4(2., 2., 2., 1.); }`,
        fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
        float core = smoothstep(.55, .0, d), halo = pow(1. - d, 2.5);
        gl_FragColor = vec4(vC * (core * 1.6 + halo * .6), core + halo * .5); }`,
      }),
    );
    this.markers.frustumCulled = false;
    this.scene.add(this.markers);
  }
  setMarker(k: number, p: Point | null): void {
    const array = this.markerPos!.array as Float32Array;
    if (p) toThree(p, this.v).toArray(array, k * 3);
    else array.fill(NaN, k * 3, k * 3 + 3);
  }
  setMarkerColors(c: ArrayLike<number>): void {
    (this.markerColor!.array as Float32Array).set(c);
    this.markerColor!.needsUpdate = true;
  }
  setMarkerSizes(s: ArrayLike<number>): void {
    (this.markerSize!.array as Float32Array).set(s);
    this.markerSize!.needsUpdate = true;
  }
  /** Size of one marker, px; applied with the next frame. */
  setMarkerSize(k: number, size: number): void {
    (this.markerSize!.array as Float32Array)[k] = size;
  }

  /* Rings that mark black holes (they give no light of their own): n of them, size in px.
     The black-hole page and levels 3 and 4 use them. */
  setHoleMarkers(n: number, size = 22): void {
    const g = new THREE.BufferGeometry();
    this.holePos = new THREE.BufferAttribute(new Float32Array(n * 3).fill(NaN), 3).setUsage(
      THREE.DynamicDrawUsage,
    );
    g.setAttribute("position", this.holePos);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
    this.holeMarks = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uScale: { value: this.px }, uSize: { value: size } },
        vertexShader: `uniform float uScale; uniform float uSize; void main(){ gl_PointSize = uSize * uScale; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        if (position.x != position.x) gl_Position = vec4(2., 2., 2., 1.); }`,
        fragmentShader: `void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
        float ring = smoothstep(.12, 0., abs(d - .62)), glow = pow(max(0., 1. - d), 2.) * .35;
        gl_FragColor = vec4(vec3(1., .55, .2) * (ring * 1.4 + glow), ring + glow * .5); }`,
      }),
    );
    this.holeMarks.frustumCulled = false;
    this.scene.add(this.holeMarks);
  }
  setHoleMarker(k: number, p: Point | null): void {
    const holes = this.holePos!;
    if (p) toThree(p, this.v).toArray(holes.array as Float32Array, k * 3);
    else (holes.array as Float32Array).fill(NaN, k * 3, k * 3 + 3);
    holes.needsUpdate = true;
  }

  // Closed orbits (planets), as lines. orbits: array of Float32Array (x, y, z ecliptic, AU).
  setOrbits(orbits: Float32Array[], color: THREE.ColorRepresentation): void {
    if (this.orbitGroup) this.scene.remove(this.orbitGroup);
    const group = new THREE.Group();
    this.orbitLines = orbits.map((pts) => {
      const line = new THREE.LineLoop(
        this.lineGeometry(pts),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.32 }),
      );
      group.add(line);
      return line;
    });
    this.orbitGroup = group;
    this.scene.add(group);
  }
  /** Today's sunspots on the Sun: the SDO picture, the direction to the Earth when it was taken,
      and the Sun's north pole (ecliptic unit vectors). */
  setSunSpots(url: string, earth: Point, pole: Point): void {
    const mat = this.sunMat;
    if (!mat) return;
    const e = toThree(earth, new THREE.Vector3()).normalize();
    const n = toThree(pole, new THREE.Vector3());
    const up = n.sub(e.clone().multiplyScalar(n.dot(e))).normalize();
    // Seen from the Earth, looking along -e with north up, west is to the right.
    const right = e.clone().negate().cross(up).normalize();
    new THREE.TextureLoader().load(url, (tex) => {
      mat.uniforms.uSpots.value = tex;
      mat.uniforms.uHasSpots.value = 1;
    });
    mat.uniforms.uE.value.copy(e);
    mat.uniforms.uUp.value.copy(up);
    mat.uniforms.uRt.value.copy(right);
  }

  private windGroup?: THREE.Group;
  /** The solar wind as a Parker spiral: arms in the ecliptic that trail behind the turning Sun.
      auPerRad: how far the wind gets while the Sun turns one radian (speed / spin); turn: the
      Sun's angle now. */
  setWind(on: boolean, auPerRad = 0.78, turn = 0): void {
    if (!on) {
      if (this.windGroup) this.windGroup.visible = false;
      return;
    }
    const ARMS = 5;
    const N = 240;
    const OUT = 6;
    if (!this.windGroup) {
      this.windGroup = new THREE.Group();
      for (let k = 0; k < ARMS; k++) {
        // Bright near the Sun, fading outwards as the wind thins.
        const col = new Float32Array(N * 3);
        for (let i = 0; i < N; i++) {
          const f = 1 - (0.85 * i) / (N - 1);
          col.set([0.98 * f, 0.75 * f, 0.14 * f], i * 3);
        }
        const geo = new THREE.BufferGeometry()
          .setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3))
          .setAttribute("color", new THREE.BufferAttribute(col, 3));
        this.windGroup.add(
          new THREE.Line(
            geo,
            new THREE.LineBasicMaterial({
              vertexColors: true,
              transparent: true,
              opacity: 0.7,
              blending: THREE.AdditiveBlending,
            }),
          ),
        );
      }
      this.scene.add(this.windGroup);
    }
    this.windGroup.visible = true;
    this.windGroup.children.forEach((line, k) => {
      const attr = (line as THREE.Line).geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < N; i++) {
        const r = 0.02 + (OUT * i) / (N - 1);
        const a = turn + (k * 2 * Math.PI) / ARMS - r / auPerRad;
        // Ecliptic (x, y, 0) in three.js is (x, 0, -y).
        attr.setXYZ(i, r * Math.cos(a), 0, -r * Math.sin(a));
      }
      attr.needsUpdate = true;
    });
  }

  private visitorLines?: THREE.Group;
  /** The paths of the interstellar visitors (ecliptic triples, AU), or null to hide them. */
  setVisitors(paths: readonly Float32Array[] | null): void {
    if (!paths) {
      if (this.visitorLines) this.visitorLines.visible = false;
      return;
    }
    if (!this.visitorLines) {
      this.visitorLines = new THREE.Group();
      for (const pts of paths)
        this.visitorLines.add(
          new THREE.Line(
            this.lineGeometry(pts),
            new THREE.LineBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.75 }),
          ),
        );
      this.scene.add(this.visitorLines);
    }
    this.visitorLines.visible = true;
  }

  private sketches = new Map<string, THREE.Line>();
  /** A drawing in the ecliptic (AU) under a name: a line through the points, or with
      `pairs` a set of separate strokes, two points each, and with `onTop` drawn through
      the bodies. null takes it away. */
  setSketch(
    key: string,
    pts: ArrayLike<number> | null,
    color: THREE.ColorRepresentation = 0xffffff,
    { pairs = false, opacity = 0.8, onTop = false } = {},
  ): void {
    const old = this.sketches.get(key);
    if (old) {
      this.scene.remove(old);
      old.geometry.dispose();
      (old.material as THREE.Material).dispose();
      this.sketches.delete(key);
    }
    if (!pts || pts.length < 6) return;
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
    // On top: drawn through the bodies, for lines that run inside the Sun.
    material.depthTest = !onTop;
    const geometry = this.lineGeometry(pts);
    const line = pairs
      ? new THREE.LineSegments(geometry, material)
      : new THREE.Line(geometry, material);
    if (onTop) line.renderOrder = 10;
    this.scene.add(line);
    this.sketches.set(key, line);
  }

  private cmeMeshes: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>[] = [];
  /** The coronal mass ejections as caps of a sphere round the Sun, each in its direction (an
      ecliptic unit vector) and as wide as it is (half-width in radians). */
  setCmes(list: readonly { dir: Point; half: number }[]): void {
    for (const m of this.cmeMeshes) {
      this.scene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    }
    const yAxis = new THREE.Vector3(0, 1, 0);
    this.cmeMeshes = list.map(({ dir, half }) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(1, 40, 10, 0, Math.PI * 2, 0, half),
        // Brighter where the shell is seen edge on, so it reads as a thin front of gas, not a
        // disk that tints everything behind it.
        new THREE.ShaderMaterial({
          uniforms: { uA: { value: 0 } },
          vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
          fragmentShader: `uniform float uA; varying vec3 vN; varying vec3 vV;
            void main(){ float rim = 1. - abs(dot(normalize(vN), normalize(vV)));
              gl_FragColor = vec4(vec3(1., .54, .3), uA * (.04 + .96 * rim * rim * rim)); }`,
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      mesh.quaternion.setFromUnitVectors(yAxis, toThree(dir, new THREE.Vector3()).normalize());
      mesh.visible = false;
      this.scene.add(mesh);
      return mesh;
    });
  }
  /** How far out each ejection is now, in AU, or null when it is not on its way; `focus` is the
      one picked in the list, which stands out while the others step back. */
  placeCmes(r: readonly (number | null)[], focus = -1): void {
    this.cmeMeshes.forEach((m, k) => {
      const d = r[k];
      m.visible = d !== null && d !== undefined && d > 0.005;
      if (!m.visible || d === null || d === undefined) return;
      m.scale.setScalar(d);
      // Fades as it spreads out, and is gone well before the edge of the planets' region.
      const fade = Math.min(1, Math.max(0, (4 - d) / 2.5));
      const pick = focus < 0 ? 1 : k === focus ? 5 : 0.12;
      m.material.uniforms.uA.value = 0.4 * pick * fade * Math.min(1, 1.2 / (d + 0.4));
      m.visible = fade > 0;
    });
  }

  /** Show or hide planet k's orbit. */
  setOrbitVisible(k: number, on: boolean): void {
    const l = this.orbitLines?.[k];
    if (l) l.visible = on;
  }

  highlightOrbit(k: number): void {
    this.orbitLines?.forEach((l, j) => {
      l.material.opacity = j === k ? 0.95 : 0.32;
    });
  }

  protected lineGeometry(pts: ArrayLike<number>): THREE.BufferGeometry {
    const out = new Float32Array(pts.length);
    for (let k = 0; k < pts.length; k += 3) {
      out[k] = pts[k];
      out[k + 1] = pts[k + 2];
      out[k + 2] = -pts[k + 1];
    }
    return new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(out, 3));
  }

  /* Spacecraft trajectories: t (days from J2000 per sample) and p (ecliptic x, y, z). The part
     already flown is bright, the rest faint; nothing is drawn before launch. */
  setTrajectories(
    craft: readonly { t0: number; t: readonly number[]; p: readonly number[] }[],
    color: THREE.ColorRepresentation,
  ): void {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uColor: { value: new THREE.Color(color) }, uDim: { value: 1 } },
      vertexShader: `attribute float aT; uniform float uT; varying float vAhead;
        void main(){ vAhead = aT - uT; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uDim; varying float vAhead;
        void main(){ float a = vAhead > 0. ? 0.12 : 0.5; gl_FragColor = vec4(uColor, a * uDim); }`,
    });
    this.trajLines = craft.map((c) => {
      const g = this.lineGeometry(c.p);
      g.setAttribute(
        "aT",
        new THREE.BufferAttribute(
          Float32Array.from(c.t, (d) => d + c.t0),
          1,
        ),
      );
      const m = material.clone();
      m.uniforms.uColor.value = new THREE.Color(color);
      const line = new THREE.Line(g, m);
      line.frustumCulled = false;
      this.scene.add(line);
      return line;
    });
  }
  setTrajectoryStyle(
    k: number,
    { dim = 1, color = null }: { dim?: number; color?: THREE.ColorRepresentation | null } = {},
  ): void {
    const m = this.trajLines![k].material;
    m.uniforms.uDim.value = dim;
    if (color) m.uniforms.uColor.value.set(color);
  }

  // The orbit of a selected small body (or null).
  setSelectedOrbit(pts: Float32Array | null): void {
    if (this.selOrbit) {
      this.scene.remove(this.selOrbit);
      this.selOrbit.geometry.dispose();
      this.selOrbit = null;
    }
    if (!pts) return;
    this.selOrbit = new THREE.LineLoop(
      this.lineGeometry(pts),
      new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.85 }),
    );
    this.selOrbit.frustumCulled = false;
    this.scene.add(this.selOrbit);
  }

  /* Radio links from the Earth to spacecraft (NASA's Deep Space Network): straight lines with
     dashes that run the way the data goes. updateLinks([{ a, b, down }]) with ecliptic ends. */
  setLinks(max = 40): void {
    const geo = new THREE.BufferGeometry();
    this.linkPos = new Float32Array(max * 6);
    this.linkT = new Float32Array(max * 2);
    this.linkDir = new Float32Array(max * 2);
    geo.setAttribute("position", new THREE.BufferAttribute(this.linkPos, 3));
    geo.setAttribute("t", new THREE.BufferAttribute(this.linkT, 1));
    geo.setAttribute("dir", new THREE.BufferAttribute(this.linkDir, 1));
    geo.setDrawRange(0, 0);
    this.linkMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0x67e8f9) } },
      vertexShader: `attribute float t; attribute float dir; varying float vT; varying float vDir;
        void main(){ vT = t; vDir = dir; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform float uTime; uniform vec3 uColor; varying float vT; varying float vDir;
        void main(){ float k = fract(vT * 18. + uTime * .7 * vDir);
          float dash = smoothstep(0., .08, k) * smoothstep(.45, .3, k);
          gl_FragColor = vec4(uColor * 1.4, .3 + .7 * dash); }`,
    });
    this.links = new THREE.LineSegments(geo, this.linkMat);
    this.links.frustumCulled = false;
    this.links.renderOrder = 3;
    this.linkMax = max;
    this.scene.add(this.links);
  }
  updateLinks(list: readonly { a: Point; b: Point; down: boolean }[]): void {
    if (!this.links) return;
    const n = Math.min(list.length, this.linkMax);
    const { v } = this;
    for (let i = 0; i < n; i++) {
      const { a, b, down } = list[i];
      this.linkPos.set(toThree(a, v).toArray(), i * 6);
      this.linkPos.set(toThree(b, v).toArray(), i * 6 + 3);
      this.linkT[i * 2] = 0;
      this.linkT[i * 2 + 1] = 1;
      this.linkDir[i * 2] = this.linkDir[i * 2 + 1] = down ? 1 : -1;
    }
    const g = this.links.geometry;
    for (const k of ["position", "t", "dir"]) g.attributes[k].needsUpdate = true;
    g.setDrawRange(0, n * 2);
  }

  setTime(daysFromJ2000: number): void {
    if (this.smallMat) this.smallMat.uniforms.uT.value = daysFromJ2000;
    for (const l of this.trajLines ?? []) l.material.uniforms.uT.value = daysFromJ2000;
  }

  // Screen position of an ecliptic point, or null when behind the camera.
  screen(p: Point): { x: number; y: number } | null {
    const v = toThree(p).project(this.camera);
    if (v.z > 1 || v.z < -1) return null;
    return { x: (v.x * 0.5 + 0.5) * this.width, y: (-v.y * 0.5 + 0.5) * this.height };
  }

  private ray = new THREE.Raycaster();
  /** The point in the ecliptic plane under the screen point (x, y), or null if the plane is
      not there (looking away from it). */
  eclipticAt(x: number, y: number): Point | null {
    const ndc = new THREE.Vector2((x / this.width) * 2 - 1, -(y / this.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (!this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit))
      return null;
    return [hit.x, -hit.z, hit.y];
  }

  /* The nearest of `count` points to the screen point (x, y) within `radius` px; get(k, out)
     fills out with the ecliptic position of point k and returns false to skip it. */
  nearest(
    x: number,
    y: number,
    count: number,
    get: (k: number, out: [number, number, number]) => boolean,
    radius = 10,
  ): { k: number; d2: number } {
    const m = new THREE.Matrix4().multiplyMatrices(
      this.camera.projectionMatrix,
      this.camera.matrixWorldInverse,
    );
    const e = m.elements;
    const w2 = this.width / 2;
    const h2 = this.height / 2;
    const p: [number, number, number] = [0, 0, 0];
    let best = -1;
    let bestD = radius * radius;
    for (let k = 0; k < count; k++) {
      if (!get(k, p)) continue;
      const [px, py, pz] = [p[0], p[2], -p[1]];
      const cw = e[3] * px + e[7] * py + e[11] * pz + e[15];
      if (cw <= 0) continue;
      const sx = ((e[0] * px + e[4] * py + e[8] * pz + e[12]) / cw) * w2 + w2;
      const sy = (-(e[1] * px + e[5] * py + e[9] * pz + e[13]) / cw) * h2 + h2;
      const d = (sx - x) * (sx - x) + (sy - y) * (sy - y);
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    }
    return { k: best, d2: bestD };
  }

  /* Move the camera to look at `target` (ecliptic) from `distance` AU, from the direction `dir`
     (ecliptic) if given, else from about where it is now. It turns towards the target first and closes in on a logarithmic path, so a flight from 7 AU to a planet's
     surface does not rush past everything in the last frame. */
  /** Turns the view round the Sun's pole by `angle` (radians, the way the planets go), as if
      the camera stood on a turntable under the Sun. */
  turnView(angle: number): void {
    const up = new THREE.Vector3(0, 1, 0);
    this.camera.position.applyAxisAngle(up, angle);
    this.controls.target.applyAxisAngle(up, angle);
  }

  flyTo(target: Point, distance: number, ms = 1800, dir: Point | null = null): void {
    const t = toThree(target);
    const off = this.camera.position.clone().sub(this.controls.target);
    const d0 = Math.max(off.length(), 1e-9);
    const dir0 = off.clone().normalize();
    const dir1 = dir ? toThree(dir).normalize() : dir0.clone();
    if (!dir && dir1.y < 0.25) dir1.y = 0.25;
    dir1.normalize();
    if (this.still) {
      this.controls.target.copy(t);
      this.camera.position.copy(t.clone().add(dir1.multiplyScalar(distance)));
      return;
    }
    this.fly = {
      fromT: this.controls.target.clone(),
      toT: t,
      d0,
      d1: distance,
      dir0,
      dir1,
      start: performance.now(),
      ms,
    };
  }

  /* What the camera turns around. Following a body: zoom goes towards it, no closer than
     `minDistance` (just outside its surface). Free: zoom goes towards the cursor. */
  setPivot({
    minDistance = 1e-4,
    follow = false,
  }: { minDistance?: number; follow?: boolean } = {}): void {
    this.controls.minDistance = minDistance;
    this.controls.zoomToCursor = !follow;
  }

  // Keep the camera's target on a moving point (ecliptic), moving the camera along with it.
  track(p: Point): void {
    const t = toThree(p);
    if (this.fly) {
      this.fly.toT.copy(t);
      return;
    }
    const delta = t.sub(this.controls.target);
    this.controls.target.add(delta);
    this.camera.position.add(delta);
  }

  /* The Sun, the planets and the moons as spheres at their true size. From afar they are far
     below a pixel and the glowing markers stand in for them; up close they are real globes, lit
     from the Sun. list: [{ r: radius in AU, color, sun?, pole?: ecliptic unit vector,
     ring?: [inner, outer] AU, map?: picture of the surface (equirectangular), mapLon0?: the
     longitude in the middle of the picture (0 or 180), night?: lights on the night side,
     tint?: colour for a grey picture, gaps?: black in the picture means never photographed
     (drawn in the picture's mean colour),
     atmo?: [colour, strength] for a glow at the edge, haze?: how much of the surface shows
     through a thick haze (Titan), ringMap?: brightness and colour across the rings }].
     The pictures are only fetched when the globe is a few pixels across. */
  setBodies(list: BodySpec[]): void {
    const surface = (b: BodySpec) =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(b.color ?? "#ffffff") },
          uBands: { value: b.bands || 0 },
          uMap: { value: null },
          uNight: { value: null },
          uHas: { value: 0 },
          uHasNight: { value: 0 },
          uTint: { value: new THREE.Color(b.tint || "#ffffff") },
          uLon0: { value: (b.mapLon0 || 0) / 360 },
          uGaps: { value: b.gaps ? 1 : 0 },
          uFill: { value: new THREE.Color(0.16, 0.16, 0.16) },
          uHaze: { value: b.haze ?? 1 },
          uExp: { value: b.exposure || 1 },
          uAtmo: { value: new THREE.Color(b.atmo?.[0] || "#000000") },
          uAtmoK: { value: b.atmo?.[1] || 0 },
          uSunV: this.uSunV,
          // The rings' inner and outer radius (0, 0 without rings), for their shadow.
          uRing: { value: new THREE.Vector2(b.ring?.[0] ?? 0, b.ring?.[1] ?? 0) },
          uRingMap: { value: null },
          uRingHas: { value: 0 },
          // Up to four balls that can stand between this globe and the Sun (setCasters):
          // centre relative to the camera and radius, all AU.
          uCast: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
          uCastN: { value: 0 },
        },
        // Positions relative to the camera (modelViewMatrix is made on the CPU in double
        // precision): a moon 5 AU out is only about 1e-5 AU across, too small for float32 in AU.
        vertexShader: `varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vP; varying vec3 vC; varying vec3 vRn;
        void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vV = mv.xyz; vUv = uv; vP = normalize(position);
          vC = (modelViewMatrix * vec4(0., 0., 0., 1.)).xyz; vRn = normalize(normalMatrix * vec3(0., 1., 0.));
          gl_Position = projectionMatrix * mv; }`,
        // Lit from the Sun (the origin). Without a picture: a flat colour, with faint bands on the
        // gas giants. With one: the surface, a soft terminator, and on the Earth the city lights.
        fragmentShader: `uniform vec3 uColor; uniform float uBands; uniform sampler2D uMap; uniform sampler2D uNight; uniform float uHas; uniform float uHasNight;
        uniform vec3 uTint; uniform float uLon0; uniform float uGaps; uniform vec3 uFill; uniform float uHaze; uniform float uExp; uniform vec3 uAtmo; uniform float uAtmoK; uniform vec3 uSunV;
        uniform vec2 uRing; uniform sampler2D uRingMap; uniform float uRingHas; uniform vec4 uCast[4]; uniform float uCastN;
        varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vP; varying vec3 vC; varying vec3 vRn; ${NOISE_GLSL}
        void main(){ vec3 n = normalize(vN), l = normalize(uSunV - vV), v = normalize(-vV);
          float ndl = dot(n, l), mu = max(dot(n, v), 0.), rim = pow(1. - mu, 3.);
          vec3 c;
          if (uHas > .5) {
            vec2 uv = vec2(fract(vUv.x + uLon0), vUv.y);
            vec3 t = texture2D(uMap, uv).rgb;
            if (uGaps > .5) {
              // Never photographed: a plain surface in the mean colour, so the globe stays whole.
              float lum = max(t.r, max(t.g, t.b));
              vec3 fill = uFill * (.94 + .06 * snoise(vP * 7.));
              t = mix(fill, t, smoothstep(.002, .01, lum));
            }
            c = t * uTint * uExp;
            c = mix(uColor * .55, c, uHaze);
          } else {
            float band = 1. - uBands * (.5 + .5 * sin(vP.y * 23. + sin(vP.y * 7.) * 2.));
            c = uColor * band * .38;
          }
          float day = clamp(max(ndl, 0.) * 1.1 + smoothstep(-.05, .1, ndl) * .04, 0., 1.);
          // The rings' shadow: where the line to the Sun crosses the ring plane among the rings.
          if (uRing.y > 0.) {
            float dn = dot(l, vRn);
            float s = abs(dn) > 1e-4 ? dot(vC - vV, vRn) / dn : -1.;
            if (s > 0.) {
              float x = (length(vV + s * l - vC) - uRing.x) / (uRing.y - uRing.x);
              if (x > 0. && x < 1.) day *= 1. - .85 * (uRingHas > .5 ? texture2D(uRingMap, vec2(x, .5)).a : .6);
            }
          }
          // Eclipses: a moon's shadow on its planet, or the planet's on a moon. Umbra and
          // penumbra from the Sun's size seen from here; a ball smaller than the Sun's disc
          // only dims it by the share it covers.
          float sunR = .00465047 / max(length(uSunV - vV), 1e-9);
          for (int i = 0; i < 4; i++) {
            if (float(i) >= uCastN) break;
            vec3 C = uCast[i].xyz;
            float r = uCast[i].w;
            float t = dot(C - vV, l);
            if (t > 0.) {
              float d = length(vV + t * l - C);
              float w = max(t * sunR, 1e-12);
              float cover = min(1., (r / w) * (r / w));
              day *= 1. - cover * (1. - smoothstep(abs(r - w), r + w, d));
            }
          }
          vec3 col = c * (.012 + day);
          if (uHasNight > .5) {
            vec3 lights = texture2D(uNight, vec2(fract(vUv.x + uLon0), vUv.y)).rgb * vec3(1., .72, .42);
            col += lights * .5 * smoothstep(.05, -.15, ndl);
          }
          // The atmosphere seen edge-on, brightest on the lit side.
          col += uAtmo * uAtmoK * rim * smoothstep(-.25, .35, ndl);
          if (uHas < .5) col += c * rim * .6 * smoothstep(-.2, .3, ndl);
          gl_FragColor = vec4(col, 1.); }`,
      });
    /* The Sun up close: boiling granules (drawn with noise, not a picture), darker towards the
       edge as the real Sun is (limb darkening), and slowly changing. */
    /* On the side facing the Earth, today's sunspots from SDO (setSunSpots): the picture is the
       disk seen from the Earth, solar north up, so each point is looked up where it lies on the
       disk. The picture is already darker at the edge, so only how much darker than a smooth
       disk it is counts: that is the spots. */
    const sunMat = (this.sunMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSpots: { value: null },
        uHasSpots: { value: 0 },
        uE: { value: new THREE.Vector3(1, 0, 0) },
        uRt: { value: new THREE.Vector3(0, 0, 1) },
        uUp: { value: new THREE.Vector3(0, 1, 0) },
      },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec3 vW; void main(){ vP = normalize(position); vN = normalize(normalMatrix * normal);
        vW = normalize(mat3(modelMatrix) * position);
        vec4 mv = modelViewMatrix * vec4(position, 1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uTime; uniform sampler2D uSpots; uniform float uHasSpots; uniform vec3 uE; uniform vec3 uRt; uniform vec3 uUp;
        varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec3 vW; ${NOISE_GLSL}
        void main(){ float mu = max(dot(normalize(vN), vV), 0.);
          float t = uTime * .02;
          float gran = snoise(vP * 70. + t) * .6 + snoise(vP * 160. - t * 1.7) * .4;
          float big = snoise(vP * 6. + t * .3);
          float limb = .3 + .7 * pow(mu, .6);
          vec3 c = mix(vec3(1., .5, .16), vec3(1., .93, .72), clamp(.55 + .35 * gran + .12 * big, 0., 1.));
          vec3 w = normalize(vW);
          float face = dot(w, uE);
          if (uHasSpots > .5 && face > .05) {
            vec2 uv = .5 + .47 * vec2(dot(w, uRt), dot(w, uUp));
            float L = dot(texture2D(uSpots, uv).rgb, vec3(.3, .59, .11));
            // A spot is much darker than its surroundings, but the picture's spots are only a
            // few pixels wide and blurred, so even a little darker counts.
            float spot = .06 + .94 * smoothstep(.6, .93, L / (.7 * (.4 + .6 * face)));
            c *= mix(1., spot, smoothstep(.08, .3, face));
          }
          gl_FragColor = vec4(pow(c, vec3(2.2)) * limb * (1.05 + .3 * gran), 1.); }`,
    }));
    this.bodySpecs = list;
    this.bodies = list.map((b) => {
      const g = new THREE.Group();
      // The sphere's north pole is the group's y axis and longitude 0 its x axis (setBodyAxes).
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(b.r, 96, 48),
        b.sun ? sunMat : surface(b),
      );
      g.add(sphere);
      if (b.atmo?.[2]) {
        // A thick atmosphere (Venus, Titan) also glows a little outside the solid edge.
        const shell = new THREE.Mesh(
          new THREE.SphereGeometry(b.r * (1 + b.atmo[2]), 64, 32),
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: {
              uAtmo: { value: new THREE.Color(b.atmo[0]) },
              uK: { value: b.atmo[1] },
              uSunV: this.uSunV,
            },
            vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vV = mv.xyz;
            gl_Position = projectionMatrix * mv; }`,
            fragmentShader: `uniform vec3 uAtmo; uniform float uK; uniform vec3 uSunV; varying vec3 vN; varying vec3 vV;
            void main(){ vec3 n = normalize(vN), l = normalize(uSunV - vV), v = normalize(-vV);
              float mu = max(dot(n, v), 0.), a = pow(1. - mu, 2.5) * smoothstep(-.3, .4, dot(n, l)) * smoothstep(0., .25, mu);
              gl_FragColor = vec4(uAtmo * uK * a, a); }`,
          }),
        );
        g.add(shell);
      }
      if (b.ring) {
        const [r0, r1] = b.ring;
        const ringMat = new THREE.ShaderMaterial({
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
          uniforms: {
            uColor: { value: new THREE.Color(b.color ?? "#ffffff") },
            uR0: { value: r0 },
            uR1: { value: r1 },
            uMap: { value: null },
            uHas: { value: 0 },
            uSunV: this.uSunV,
            uRp: { value: b.r },
          },
          vertexShader: `varying vec3 vL; varying vec3 vV; varying vec3 vC; varying vec3 vRn;
            void main(){ vL = position; vec4 mv = modelViewMatrix * vec4(position, 1.); vV = mv.xyz;
              vC = (modelViewMatrix * vec4(0., 0., 0., 1.)).xyz; vRn = normalize(normalMatrix * vec3(0., 0., 1.));
              gl_Position = projectionMatrix * mv; }`,
          // Brightness across the rings: from a picture once it is here, until then the main
          // rings drawn by hand (inner C ring faint, B ring bright, the Cassini division dark, A ring medium).
          fragmentShader: `uniform vec3 uColor; uniform float uR0; uniform float uR1; uniform sampler2D uMap; uniform float uHas; uniform vec3 uSunV; uniform float uRp;
            varying vec3 vL; varying vec3 vV; varying vec3 vC; varying vec3 vRn;
            void main(){ float x = (length(vL.xy) - uR0) / (uR1 - uR0);
              if (x < 0. || x > 1.) discard;
              vec3 col; float a;
              if (uHas > .5) { vec4 t = texture2D(uMap, vec2(x, .5)); col = t.rgb * .55; a = t.a; }
              else { a = x < .23 ? .18 : x < .62 ? .85 : x < .69 ? .06 : x < .96 ? .55 : .25; a *= .85 + .15 * sin(x * 260.); col = uColor * .22; }
              // The planet's shadow across the rings, and from the side away from the Sun only
              // the light that gets through.
              vec3 l = normalize(uSunV - vV), d = vC - vV;
              float t = dot(d, l);
              float shade = t > 0. && length(d - t * l) < uRp ? .06 : 1.;
              float lit = dot(vRn, l) * dot(vRn, -vV) > 0. ? 1. : .2 + .6 * (1. - a);
              gl_FragColor = vec4(col * shade * lit, a * .9); }`,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 256, 1), ringMat);
        ring.rotation.x = -Math.PI / 2; // the ring's plane is the equator: its normal on the group's y axis
        g.add(ring);
        g.userData.ringMat = ringMat;
      }
      g.userData.r = b.r;
      g.userData.spec = b;
      if (b.sun) {
        // The corona: the Sun's outer atmosphere, faint streamers out to a few solar radii (drawn).
        const corona = new THREE.Mesh(
          new THREE.PlaneGeometry(b.r * 9, b.r * 9),
          (this.coronaMat = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: { uTime: { value: 0 } },
            vertexShader: `varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
            fragmentShader: `uniform float uTime; varying vec2 vQ; ${NOISE_GLSL}
            void main(){ float R = ${b.r.toExponential(6)}; float r = length(vQ) / R; if (r < .98) discard;
              float a = atan(vQ.y, vQ.x);
              float streak = .55 + .45 * snoise(vec3(cos(a) * 3., sin(a) * 3., uTime * .01)) + .3 * snoise(vec3(cos(a) * 9., sin(a) * 9., uTime * .02));
              float fall = pow(1. / r, 4.5) * (.6 + .8 * max(streak, 0.)) * smoothstep(4.4, 2.5, r);
              gl_FragColor = vec4(pow(vec3(1., .82, .6), vec3(2.2)) * fall * .7, fall); }`,
          })),
        );
        corona.renderOrder = 2;
        this.corona = corona;
        this.scene.add(corona);
      }
      this.scene.add(g);
      return g;
    });
    this.bodies.forEach((_, k) => this.setBodyAxes(k, null, list[k].pole ?? [0, 0, 1]));
    this.texLoader = new THREE.TextureLoader();
  }
  setBody(k: number, p: Point | null): void {
    const g = this.bodies?.[k];
    if (!g) return;
    g.visible = Boolean(p);
    if (p) toThree(p, g.position);
    if (this.corona && (g.children[0] as THREE.Mesh).material === this.sunMat)
      this.corona.position.copy(g.position);
  }
  /* Turn body k: pole (north) and x (the direction of longitude 0, at right angles to the pole),
     both ecliptic unit vectors. Without x any direction at right angles is taken. */
  setBodyAxes(k: number, x: Point | null, pole: Point): void {
    const g = this.bodies?.[k];
    if (!g) return;
    const P = toThree(pole, this.axisP).normalize();
    const X = this.axisX;
    if (x) toThree(x, X);
    else X.set(Math.abs(P.y) < 0.9 ? 0 : 1, Math.abs(P.y) < 0.9 ? 1 : 0, 0).cross(P);
    X.addScaledVector(P, -X.dot(P)).normalize();
    const Z = this.axisZ.crossVectors(X, P);
    g.quaternion.setFromRotationMatrix(this.axisM.makeBasis(X, P, Z));
  }
  private readonly axisP = new THREE.Vector3();
  private readonly axisX = new THREE.Vector3();
  private readonly axisZ = new THREE.Vector3();
  private readonly axisM = new THREE.Matrix4();
  /* A point on body k: v is a unit vector in the globe's own frame (y north, x longitude 0).
     Fills out with its ecliptic position and returns the cosine of the angle between the
     ground's upward direction and the line to the camera: above 0 the point faces us. */
  bodySurface(k: number, v: Point, out: number[]): number {
    const g = this.bodies?.[k];
    if (!g) return -1;
    const w = this.v.set(v[0], v[1], v[2]).applyQuaternion(g.quaternion);
    const r = g.userData.r as number;
    const px = g.position.x + w.x * r;
    const py = g.position.y + w.y * r;
    const pz = g.position.z + w.z * r;
    out[0] = px;
    out[1] = -pz;
    out[2] = py;
    const cx = this.camera.position.x - px;
    const cy = this.camera.position.y - py;
    const cz = this.camera.position.z - pz;
    return (w.x * cx + w.y * cy + w.z * cz) / (Math.hypot(cx, cy, cz) || 1);
  }
  // Fetch the pictures of the globes that have come close enough to need them, and a sharper
  // one (mapHi) once a globe fills much of the screen.
  private loadMaps() {
    const loader = this.texLoader;
    if (!this.bodies || !loader || ++this.mapTick % 10) return;
    const prepare = (t: THREE.Texture) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      return t;
    };
    const get = (url: string, done: (t: THREE.Texture) => void) =>
      loader.load(url, (t) => done(prepare(t)));
    this.bodies.forEach((g, k) => {
      const b = g.userData.spec as BodySpec;
      const u = uniformsOf((g.children[0] as THREE.Mesh).material as THREE.Material);
      if (
        b.mapHi &&
        g.userData.asked &&
        !g.userData.askedHi &&
        g.visible &&
        this.bodyPixels(k) > 220
      ) {
        g.userData.askedHi = true;
        loader.load(b.mapHi, (t) => {
          (u.uMap.value as THREE.Texture | null)?.dispose();
          u.uMap.value = prepare(t);
          u.uHas.value = 1;
          g.userData.hiDone = true;
        });
      }
      if (!b.map || g.userData.asked || !g.visible || this.bodyPixels(k) < 3) return;
      g.userData.asked = true;
      get(b.map, (t) => {
        if (g.userData.hiDone) {
          t.dispose();
          return;
        }
        u.uMap.value = t;
        u.uHas.value = 1;
        if (b.gaps) (u.uFill.value as THREE.Color).copy(meanColour(t.image as CanvasImageSource));
      });
      if (b.night)
        get(b.night, (t) => {
          u.uNight.value = t;
          u.uHasNight.value = 1;
        });
      const ringMat = g.userData.ringMat as THREE.ShaderMaterial | undefined;
      if (b.ringMap && ringMat)
        get(b.ringMap, (t) => {
          ringMat.uniforms.uMap.value = t;
          ringMat.uniforms.uHas.value = 1;
          u.uRingMap.value = t;
          u.uRingHas.value = 1;
        });
    });
  }

  /* A lens flare when the Sun is on screen: glowing rings along the line from the Sun through the
     middle of the picture, as a camera lens makes them. Only level 2 turns it on. */
  enableFlare(): void {
    const box = document.createElement("div");
    box.className = "flare";
    box.setAttribute("aria-hidden", "true");
    box.innerHTML = `<i class="burst"></i>${[0.35, 0.62, 0.9, 1.25, 1.6, 2.1].map((f, k) => `<i class="ghost g${k}" data-f="${f}"></i>`).join("")}`;
    document.body.appendChild(box);
    this.flare = { box, parts: [...box.children] as HTMLElement[] };
  }
  private updateFlare() {
    const f = this.flare;
    if (!f) return;
    const v = this.v.set(0, 0, 0).project(this.camera);
    const on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    const sunPx = this.pixels([0, 0, 0], 0.00465);
    // Strongest with the Sun near the edge of the picture; gone when its disc fills the screen.
    const edge = Math.min(1, Math.hypot(v.x, v.y) * 1.3);
    const a = on ? (0.25 + 0.75 * edge) * Math.max(0, Math.min(1, 1 - (sunPx - 40) / 200)) : 0;
    f.box.style.opacity = a.toFixed(3);
    if (a <= 0) return;
    const x = (v.x * 0.5 + 0.5) * this.width;
    const y = (-v.y * 0.5 + 0.5) * this.height;
    const cx = this.width / 2;
    const cy = this.height / 2;
    for (const el of f.parts) {
      const k = el.dataset.f ? Number(el.dataset.f) : 0;
      el.style.transform = `translate(${x + (cx - x) * k}px, ${y + (cy - y) * k}px) translate(-50%, -50%)`;
    }
  }

  /* Comet tails: flags (1 for a comet) for the small bodies. A comet within about 3 AU of the
     Sun gets a tail pointing straight away from it, longer the closer it is (drawn: the
     direction is right, the length only roughly; real comets also differ a lot in how active
     they are). */
  setCometFlags(flags: Float32Array): void {
    if (!this.small || !this.smallMat) return;
    this.small.geometry.setAttribute("aComet", new THREE.BufferAttribute(flags, 1));
    this.smallMat.defines = { COMETS: 1 };
    this.smallMat.needsUpdate = true;
  }
  // How many CSS pixels a length r (AU) at point p (ecliptic) spans on screen.
  pixels(p: Point, r: number): number {
    const d = toThree(p, this.v).distanceTo(this.camera.position);
    return (
      ((r / Math.max(d, 1e-12)) * (this.height / 2)) / Math.tan((this.camera.fov * Math.PI) / 360)
    );
  }

  /* Lines drawn relative to a moving point (the moons' orbits round their planets): the shape is
     kept small and the line is moved to the planet each frame, so it stays precise up close. */
  setLocalLines(n: number, color: THREE.ColorRepresentation): void {
    this.localColor = color;
    this.localLines = Array.from({ length: n }, () => {
      const l = new THREE.Line(
        new THREE.BufferGeometry(),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.4 }),
      );
      l.frustumCulled = false;
      l.visible = false;
      this.scene.add(l);
      return l;
    });
  }
  setLocalLine(k: number, pts: Float32Array): void {
    const l = this.localLines![k];
    l.geometry.dispose();
    l.geometry = this.lineGeometry(pts);
  }
  placeLocalLine(k: number, p: Point | null, visible: boolean): void {
    const l = this.localLines![k];
    l.visible = Boolean(visible && p);
    if (p) toThree(p, l.position);
  }
  // One moon's orbit drawn bright (picked in the panel's list), or back to the quiet default.
  styleLocalLine(k: number, on: boolean): void {
    const m = this.localLines?.[k]?.material;
    if (!m) return;
    m.color.set(on ? 0x67e8f9 : this.localColor);
    m.opacity = on ? 0.95 : 0.4;
  }

  /* Where to mark an ecliptic point: where it is if that is inside `box` (the part of the screen
     not under panels, { l, t, r, b } in px), else on the box's edge in its direction, with the
     angle to point an arrow that way. */
  markOnScreen(
    p: Point,
    box: ScreenBox,
  ): { x: number; y: number; inside: boolean; angle?: number } {
    const v = toThree(p, this.v).applyMatrix4(this.camera.matrixWorldInverse);
    const cx = (box.l + box.r) / 2;
    const cy = (box.t + box.b) / 2;
    let dx = v.x;
    let dy = -v.y;
    if (v.z < 0) {
      const q = v.clone().applyMatrix4(this.camera.projectionMatrix);
      const x = (q.x * 0.5 + 0.5) * this.width;
      const y = (-q.y * 0.5 + 0.5) * this.height;
      if (x >= box.l && x <= box.r && y >= box.t && y <= box.b) return { x, y, inside: true };
      dx = x - cx;
      dy = y - cy;
    }
    if (Math.hypot(dx, dy) < 1e-12) dy = 1;
    const k = Math.min(
      (box.r - cx) / Math.max(Math.abs(dx), 1e-12),
      (box.b - cy) / Math.max(Math.abs(dy), 1e-12),
    );
    return { x: cx + dx * k, y: cy + dy * k, inside: false, angle: Math.atan2(dy, dx) };
  }

  // Distance from the camera to an ecliptic point, in AU.
  cameraDistance(p: Point): number {
    return toThree(p, this.v).distanceTo(this.camera.position);
  }
  // Radius of body k on screen, in CSS pixels.
  bodyPixels(k: number): number {
    const g = this.bodies?.[k];
    if (!g?.visible) return 0;
    const d = g.position.distanceTo(this.camera.position);
    const r = g.userData.r as number;
    return d <= r
      ? Infinity
      : ((r / Math.sqrt(d * d - r ** 2)) * (this.height / 2)) /
          Math.tan((this.camera.fov * Math.PI) / 360);
  }

  private standing: {
    eye: THREE.Vector3;
    look: THREE.Vector3;
    up: THREE.Vector3;
    near: number;
  } | null = null;
  /** Stand on a world: the eye, the point looked at and the local up (ecliptic AU), with a
      near plane to suit the height above the ground. Call every frame while standing; null
      steps off, leaving the camera `back` times as far from `centre` as the eye was. */
  stand(
    v: { eye: Point; look: Point; up: Point; near: number } | null,
    centre?: Point,
    back = 4,
  ): void {
    if (!v) {
      if (!this.standing) return;
      const eye = this.standing.eye.clone();
      this.standing = null;
      this.camera.up.set(0, 1, 0);
      this.controls.enabled = true;
      if (centre) {
        const c = toThree(centre);
        this.controls.target.copy(c);
        this.camera.position.copy(c).add(eye.sub(c).multiplyScalar(back));
      }
      return;
    }
    this.fly = null;
    this.controls.enabled = false;
    this.standing = {
      eye: toThree(v.eye),
      look: toThree(v.look),
      up: toThree(v.up).normalize(),
      near: v.near,
    };
  }

  private casters = new Map<number, number[]>();
  /** The globes (by index) that can throw a shadow on globe k: at most four. */
  setCasters(k: number, list: readonly number[]): void {
    this.casters.set(k, list.slice(0, 4));
  }
  private castPos = new THREE.Vector3();
  private placeCasters(): void {
    if (!this.bodies) return;
    for (const [k, list] of this.casters) {
      const g = this.bodies[k];
      if (!g?.visible) continue;
      const u = uniformsOf((g.children[0] as THREE.Mesh).material as THREE.Material);
      let n = 0;
      for (const c of list) {
        const b = this.bodies[c];
        if (!b?.visible) continue;
        this.castPos.copy(b.position).applyMatrix4(this.camera.matrixWorldInverse);
        (u.uCast.value as THREE.Vector4[])[n++].set(
          this.castPos.x,
          this.castPos.y,
          this.castPos.z,
          b.userData.r as number,
        );
      }
      u.uCastN.value = n;
    }
  }

  frame(now: number): void {
    if (this.standing) {
      const s = this.standing;
      this.camera.position.copy(s.eye);
      this.camera.up.copy(s.up);
      this.camera.lookAt(s.look);
      this.controls.target.copy(s.look);
      if (Math.abs(s.near - this.camera.near) > s.near * 0.1) {
        this.camera.near = s.near;
        this.camera.updateProjectionMatrix();
      }
    } else if (this.fly) {
      const f = this.fly;
      const k = Math.min(1, (now - f.start) / f.ms);
      const eT = ease(Math.min(1, k * 1.5));
      const eD = ease(k);
      this.controls.target.lerpVectors(f.fromT, f.toT, eT);
      const dir = f.dir0.clone().lerp(f.dir1, eT).normalize();
      const d = Math.exp(Math.log(f.d0) + (Math.log(f.d1) - Math.log(f.d0)) * eD);
      this.camera.position.copy(this.controls.target).add(dir.multiplyScalar(d));
      if (k >= 1) this.fly = null;
    }
    // Near plane follows the distance to what we look at, so a globe a few thousand km across
    // can fill the screen without being clipped, and depth stays precise.
    const near = Math.min(
      5e-4,
      Math.max(1e-8, this.camera.position.distanceTo(this.controls.target) * 0.01),
    );
    if (!this.standing && Math.abs(near - this.camera.near) > near * 0.1) {
      this.camera.near = near;
      this.camera.updateProjectionMatrix();
    }
    if (this.markerPos) this.markerPos.needsUpdate = true;
    if (!this.standing) this.controls.update();
    this.camera.updateMatrixWorld();
    this.uSunV.value.set(0, 0, 0).applyMatrix4(this.camera.matrixWorldInverse);
    this.placeCasters();
    if (this.sunMat) this.sunMat.uniforms.uTime.value = now / 1000;
    if (this.linkMat) this.linkMat.uniforms.uTime.value = now / 1000;
    if (this.smallMat)
      this.smallMat.uniforms.uRes.value.set(this.width * this.px, this.height * this.px);
    if (this.corona && this.coronaMat) {
      this.coronaMat.uniforms.uTime.value = now / 1000;
      this.corona.quaternion.copy(this.camera.quaternion);
    }
    if (this.flare) this.updateFlare();
    this.loadMaps();
    if (this.sunMat) {
      // Close to the Sun, less glow, so its surface can be seen rather than a white blaze.
      const px = this.pixels([0, 0, 0], 0.00465);
      let big = 0;
      this.bodies?.forEach((g, j) => {
        if (!(g.userData.spec as BodySpec).sun) big = Math.max(big, this.bodyPixels(j));
      });
      const k = Math.max(0.12, Math.min(1, 1 - (px - 20) / 260));
      this.bloomBase ??= this.bloom.strength;
      this.bloom.strength = this.bloomBase * k;
      // A lit surface brighter than the threshold would glow and one darker would not, which
      // draws a hard line across a globe: up close only things brighter than any surface glow.
      this.bloom.threshold = 0.3 + 0.75 * Math.max(0, Math.min(1, (big - 8) / 30));
      this.sunPoint.material.uniforms.uScale.value = this.px * k;
    }
    this.composer.render();
  }
}
