/* ORBIT: the 3D scene. A dark Earth with glowing coastlines and the real day and night side, a
   thin atmosphere, and one glowing point per object. Units: one = Earth's equatorial radius.
   The scene is in the inertial frame; the Earth group turns with the sidereal angle. */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";

const DEG = Math.PI / 180;

/** Lines as flat lists of lon, lat pairs. */
type Polylines = readonly (readonly number[])[];
/** The layers of the Earth itself that can be turned off. */
export type EarthLayer = "clouds" | "lights" | "borders" | "coast" | "atmosphere" | "stars";
/** The Moon's direction, with its distance in km. */
type MoonVector = THREE.Vector3 & { km: number };

type Thick = LineSegments2;
type Flat = THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
type Plain = THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>;

/** A thick line's width (px) and opacity. */
function setLine(l: Thick, width: number, opacity: number) {
  l.material.linewidth = width;
  l.material.opacity = opacity;
}

interface Flight {
  from: THREE.Vector3;
  to: THREE.Vector3;
  fromT: THREE.Vector3;
  toT: THREE.Vector3;
  start: number;
  ms: number;
}

// Latitude and longitude (degrees) to a point on the Earth group, three.js axes.
export function lonLat(lon: number, lat: number, r = 1): THREE.Vector3 {
  const la = lat * DEG,
    lo = lon * DEG;
  const x = Math.cos(la) * Math.cos(lo),
    y = Math.cos(la) * Math.sin(lo),
    z = Math.sin(la);
  return new THREE.Vector3(x * r, z * r, -y * r);
}

// The Sun's direction in the inertial frame (low precision, good to a fraction of a degree).
export function sunDirection(ms: number): THREE.Vector3 {
  const n = ms / 86400000 + 2440587.5 - 2451545;
  const L = (280.46 + 0.9856474 * n) * DEG;
  const g = (357.528 + 0.9856003 * n) * DEG;
  const lam = L + (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG;
  const eps = (23.439 - 0.0000004 * n) * DEG;
  const X = Math.cos(lam),
    Y = Math.cos(eps) * Math.sin(lam),
    Z = Math.sin(eps) * Math.sin(lam);
  return new THREE.Vector3(X, Z, -Y).normalize();
}

// The Moon's direction in the same frame (low precision: the biggest terms, good to about
// half a degree), and its distance in kilometres.
export function moonDirection(ms: number): MoonVector {
  const d = ms / 86400000 + 2440587.5 - 2451545;
  const L = 218.316 + 13.176396 * d,
    M = (134.963 + 13.064993 * d) * DEG,
    F = (93.272 + 13.22935 * d) * DEG;
  const D = (297.85 + 12.190749 * d) * DEG,
    Ms = (357.529 + 0.98560028 * d) * DEG;
  const lam =
    (L +
      6.289 * Math.sin(M) +
      1.274 * Math.sin(2 * D - M) +
      0.658 * Math.sin(2 * D) +
      0.214 * Math.sin(2 * M) -
      0.186 * Math.sin(Ms) -
      0.114 * Math.sin(2 * F) +
      0.059 * Math.sin(2 * D - 2 * M) +
      0.057 * Math.sin(2 * D - M - Ms)) *
    DEG;
  const bet =
    (5.128 * Math.sin(F) +
      0.281 * Math.sin(M + F) -
      0.278 * Math.sin(F - M) +
      0.173 * Math.sin(2 * D - F)) *
    DEG;
  const eps = (23.439 - 0.0000004 * d) * DEG;
  const X = Math.cos(bet) * Math.cos(lam),
    Yc = Math.cos(bet) * Math.sin(lam),
    Zc = Math.sin(bet);
  const Y = Yc * Math.cos(eps) - Zc * Math.sin(eps),
    Z = Yc * Math.sin(eps) + Zc * Math.cos(eps);
  const v = new THREE.Vector3(X, Z, -Y).normalize();
  return Object.assign(v, {
    km: 385001 - 20905 * Math.cos(M) - 3699 * Math.cos(2 * D - M) - 2956 * Math.cos(2 * D),
  });
}

export class OrbitScene {
  still: boolean;
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, 1, 0.001, 200);
  controls: OrbitControls;
  earth = new THREE.Group();
  sun = new THREE.Vector3(1, 0, 0);
  composer: EffectComposer;
  bloom: UnrealBloomPass;
  width = 1;
  height = 1;
  fly: Flight | null = null;
  followIndex = -1;
  rideIndex = -1;
  rideLook: "ahead" | "down" = "ahead";
  selected = -1;
  /** The velocities, filled by the page each frame (km/s, three per object). */
  vel: Float32Array | null = null;
  mapMode = false;
  weatherLines = false;
  layerState: Partial<Record<EarthLayer, boolean>> = {};
  /** False while the Earth of long ago covers the globe: today's coasts, borders and city
      names are hidden. */
  today = true;

  stars!: THREE.Points;
  earthMat!: THREE.ShaderMaterial;
  globe!: THREE.Mesh;
  atmo!: THREE.Mesh;
  coast: Thick | null = null;
  borders: Thick | null = null;
  borderEdge: Thick | null = null;
  norway: Flat | null = null;

  n = 0;
  pos = new Float32Array(0);
  vis = new Float32Array(0);
  posAttr!: THREE.BufferAttribute;
  colAttr!: THREE.BufferAttribute;
  sizeAttr!: THREE.BufferAttribute;
  visAttr!: THREE.BufferAttribute;
  pointMat!: THREE.ShaderMaterial;
  points!: THREE.Points;
  selPoint!: THREE.Points;
  orbitLine!: Plain;
  dropLine!: Plain;
  marker!: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  histMat: THREE.ShaderMaterial | null = null;
  hist: THREE.Points | null = null;

  constructor(canvas: HTMLCanvasElement, { still = false } = {}) {
    this.still = still;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x02040a, 1);
    this.camera.position.set(0.9, 1.4, 4.2);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 1.08;
    this.controls.maxDistance = 30;
    this.controls.rotateSpeed = 0.5;
    this.controls.zoomSpeed = 0.8;

    this.scene.add(this.earth);
    this.addStars();
    this.addGlobe();
    this.addAtmosphere();

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    // Only bright things glow (points, coastlines, the rim), not the dark surface.
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.75, 0.45, 0.32);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const w = this.renderer.domElement.clientWidth || window.innerWidth;
    const h = this.renderer.domElement.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.width = w;
    this.height = h;
    for (const l of [this.coast, this.borders, this.borderEdge]) l?.material.resolution.set(w, h);
  }

  // Background stars: decoration only, not real positions (the star map is a later level).
  private addStars() {
    const n = 2500,
      pos = new Float32Array(n * 3),
      size = new Float32Array(n);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1,
        a = rnd() * Math.PI * 2,
        r = 90;
      const s = Math.sqrt(1 - u * u);
      pos.set([r * s * Math.cos(a), r * u, r * s * Math.sin(a)], i * 3);
      size[i] = 0.4 + Math.pow(rnd(), 6) * 2.2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uScale: { value: this.renderer.getPixelRatio() } },
      vertexShader: `attribute float aSize; uniform float uScale;
        void main(){ gl_PointSize = aSize * uScale; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
        gl_FragColor = vec4(pow(vec3(.55,.62,.75), vec3(2.2)), .5 * smoothstep(.5, 0., d)); }`,
    });
    this.stars = new THREE.Points(g, m);
    this.scene.add(this.stars);
  }

  /* The globe: the Earth as the satellites saw it yesterday (VIIRS, from NASA GIBS) on the day
     side, NASA's Blue Marble where that picture has no data (the polar night), and the lights of
     cities (Black Marble) on the night side, dimmed under the clouds. Sun glint on the sea, an
     orange band at dusk and a blue rim. Until the pictures have loaded, the dark globe. */
  private addGlobe() {
    const load = (url: string) => {
      const t = new THREE.TextureLoader().load(
        url,
        () => (this.earthMat.uniforms.uReady.value += 1),
      );
      t.minFilter = THREE.LinearFilter;
      t.generateMipmaps = false;
      return t;
    };
    this.earthMat = new THREE.ShaderMaterial({
      uniforms: {
        uSun: { value: this.sun },
        uDay: { value: load("img/earth/day.jpg") },
        uMonthA: { value: null },
        uMonthB: { value: null },
        uMonthMix: { value: 0 },
        uSeason: { value: 0 },
        uSat: { value: load("img/earth/yesterday.jpg") },
        uNight: { value: load("img/earth/night.jpg") },
        uReady: { value: 0 },
        uMap: { value: 0 },
        uClouds: { value: 1 },
        uLights: { value: 1 },
      },
      vertexShader: `varying vec3 vN; varying vec3 vW; varying vec3 vO;
        void main(){ vO = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uSun; uniform sampler2D uDay; uniform sampler2D uSat; uniform sampler2D uNight; uniform float uReady; uniform float uMap;
        uniform sampler2D uMonthA; uniform sampler2D uMonthB; uniform float uMonthMix; uniform float uSeason; uniform float uClouds; uniform float uLights;
        varying vec3 vN; varying vec3 vW; varying vec3 vO;
        void main(){
          vec3 n = normalize(vN), o = normalize(vO), v = normalize(cameraPosition - vW);
          float d = dot(n, uSun);
          // Map mode: lit evenly all round, so the whole globe can be read.
          float day = mix(smoothstep(-0.1, 0.2, d), 1., uMap);
          float rim = pow(1. - max(dot(n, v), 0.), 3.);
          if (uReady < 2.5) {
            // the dark globe, while the pictures load
            vec3 c = mix(vec3(0.025, 0.045, 0.09), vec3(0.06, 0.13, 0.24), day) + vec3(0.1, 0.32, 0.55) * rim * (0.3 + 0.7 * day);
            gl_FragColor = vec4(pow(c, vec3(2.2)), 1.);
            return;
          }
          // Longitude and latitude from the point on the sphere (same axes as lonLat()).
          vec2 uv = vec2(atan(-o.z, o.x) / 6.2831853 + .5, asin(clamp(o.y, -1., 1.)) / 3.1415927 + .5);
          vec3 ground = pow(texture2D(uDay, uv).rgb, vec3(2.2));
          // The seasons: the Blue Marble of the two months either side of the date, blended.
          if (uSeason > .5) ground = pow(mix(texture2D(uMonthA, uv).rgb, texture2D(uMonthB, uv).rgb, uMonthMix), vec3(2.2));
          vec3 sat = pow(texture2D(uSat, uv).rgb, vec3(2.2));
          float bright = dot(sat, vec3(.3, .5, .2));
          float has = smoothstep(0.002, 0.012, bright) * (1. - uMap) * uClouds * (1. - uSeason);
          vec3 surf = mix(ground, sat, has);
          float cloud = has * smoothstep(0.18, 0.6, bright);
          float sea = smoothstep(0.02, 0.0, ground.r + ground.g * .5 - ground.b * .6) * (1. - cloud);
          vec3 h = normalize(uSun + v);
          float glint = pow(max(dot(n, h), 0.), 400.) * sea * day * (1. - uMap);
          // The sea a little bluer and the land a little brighter, so the two are easy to tell apart.
          surf = mix(surf * 1.12, surf * vec3(.7, .88, 1.3) + vec3(.002, .006, .018), sea);
          vec3 lit = surf * mix((0.04 + 0.95 * max(d, 0.)) * 0.66, 0.36 + 0.08 * max(d, 0.), uMap);
          vec3 lights = pow(texture2D(uNight, uv).rgb, vec3(2.2)) * vec3(1., .7, .38) * 1.6 * (1. - cloud * .85) * uLights;
          vec3 c = lit * day + lights * (1. - day) + vec3(1., .85, .6) * glint * .22;
          c += vec3(.9, .32, .08) * .035 * (1. - smoothstep(0., .14, abs(d))) * (1. - uMap);
          c += vec3(.22, .5, 1.) * rim * (.08 + .5 * day) * .55;
          gl_FragColor = vec4(c, 1.);
        }`,
    });
    this.globe = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), this.earthMat);
    this.earth.add(this.globe);

    // Latitude and longitude lines every 30 degrees.
    const grid: THREE.Vector3[] = [];
    for (let lat = -60; lat <= 60; lat += 30) {
      for (let lon = -180; lon < 180; lon += 3)
        grid.push(lonLat(lon, lat, 1.001), lonLat(lon + 3, lat, 1.001));
    }
    for (let lon = -180; lon < 180; lon += 30) {
      for (let lat = -87; lat < 87; lat += 3)
        grid.push(lonLat(lon, lat, 1.001), lonLat(lon, lat + 3, 1.001));
    }
    const gg = new THREE.BufferGeometry().setFromPoints(grid);
    this.earth.add(
      new THREE.LineSegments(
        gg,
        new THREE.LineBasicMaterial({ color: 0x1b3a5c, transparent: true, opacity: 0.1 }),
      ),
    );
  }

  /* Coastlines (cyan) and the borders between countries (white on a dark edge), as real thick
     lines, above the weather layer (r 1.003) and drawn after everything else that is see-through,
     so they show on the day side, the night side and over the weather. Stronger in map mode and
     in the weather view. */
  setCoast(lines: Polylines, norway: Polylines, borders: Polylines = []) {
    const flat = (polys: Polylines, r: number) => {
      const pts: number[] = [];
      for (const p of polys) {
        for (let k = 0; k + 3 < p.length; k += 2) {
          const a = lonLat(p[k], p[k + 1], r),
            b = lonLat(p[k + 2], p[k + 3], r);
          pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
        }
      }
      return pts;
    };
    const thick = (polys: Polylines, r: number, color: number, order: number) => {
      const g = new LineSegmentsGeometry().setPositions(flat(polys, r));
      const m = new LineMaterial({ color, transparent: true, depthWrite: false, linewidth: 1 });
      m.resolution.set(this.width || 1, this.height || 1);
      const l = new LineSegments2(g, m);
      l.renderOrder = order;
      this.earth.add(l);
      return l;
    };
    this.borderEdge = thick(borders, 1.0048, 0x020617, 10);
    this.borders = thick(borders, 1.005, 0xf1f5f9, 11);
    this.coast = thick(lines, 1.0052, 0x38bdf8, 12);
    const seg = (polys: Polylines, r: number) => {
      const f = flat(polys, r),
        pts: THREE.Vector3[] = [];
      for (let k = 0; k < f.length; k += 3) pts.push(new THREE.Vector3(f[k], f[k + 1], f[k + 2]));
      return new THREE.BufferGeometry().setFromPoints(pts);
    };
    this.norway = new THREE.LineSegments(
      seg(norway, 1.0055),
      new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.0 }),
    );
    this.norway.renderOrder = 13;
    this.earth.add(this.norway);
    this.updateLines();
    // Lines made after the layers menu was read keep its choice.
    for (const k of ["borders", "coast"] as const)
      if (this.layerState[k] === false) this.setLayer(k, false);
  }

  /* The layers menu: what of the Earth itself is drawn. Satellites are the page's business (the
     modes show and hide them too). */
  setLayer(name: EarthLayer, on: boolean) {
    this.layerState[name] = on;
    const u = this.earthMat.uniforms;
    if (name === "clouds") u.uClouds.value = on ? 1 : 0;
    else if (name === "lights") u.uLights.value = on ? 1 : 0;
    else if (name === "borders") {
      if (this.borders) this.borders.visible = on && this.today;
      if (this.borderEdge) this.borderEdge.visible = on && this.today;
    } else if (name === "coast") {
      if (this.coast) this.coast.visible = on && this.today;
    } else if (name === "atmosphere") this.atmo.visible = on;
    else if (name === "stars") this.stars.visible = on;
  }

  setToday(on: boolean) {
    this.today = on;
    for (const k of ["borders", "coast"] as const) this.setLayer(k, this.layerState[k] !== false);
  }

  /* The seasons: the ground from two monthly Blue Marble pictures, blended (mix 0 is a, 1 is b),
     without yesterday's satellite picture, which belongs to one day only. Null puts back the
     usual ground. */
  setGround(a: THREE.Texture | null, b: THREE.Texture | null = a, mix = 0) {
    const u = this.earthMat.uniforms;
    u.uSeason.value = a && b ? 1 : 0;
    u.uMonthA.value = a;
    u.uMonthB.value = b;
    u.uMonthMix.value = mix;
  }

  /* «Kart»: the Blue Marble without yesterday's clouds, evenly lit, with stronger lines. */
  setMapMode(on: boolean) {
    this.mapMode = on;
    this.earthMat.uniforms.uMap.value = on ? 1 : 0;
    this.updateLines();
  }

  // The weather view also gets the strong lines, so the countries show through the colours.
  setWeatherLines(on: boolean) {
    this.weatherLines = on;
    this.updateLines();
  }

  private updateLines() {
    if (!this.coast || !this.borders || !this.borderEdge) return;
    const strong = this.mapMode || this.weatherLines;
    setLine(this.coast, strong ? 2.2 : 1.3, strong ? 0.95 : 0.55);
    setLine(this.borders, strong ? 1.8 : 1.1, strong ? 0.9 : 0.4);
    setLine(this.borderEdge, strong ? 4.5 : 2.6, strong ? 0.75 : 0.3);
    // The glow would smear thick bright lines into neon, so it only takes the brightest things here.
    this.bloom.threshold = strong ? 0.75 : 0.32;
    this.bloom.strength = strong ? 0.5 : 0.75;
  }

  private addAtmosphere() {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uSun: { value: this.sun } },
      vertexShader: `varying vec3 vN; varying vec3 vW;
        void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uSun; varying vec3 vN; varying vec3 vW;
        void main(){ vec3 v = normalize(cameraPosition - vW);
          float i = pow(max(0., 0.72 + dot(vN, v)), 3.2);
          float day = 0.35 + 0.65 * smoothstep(-0.3, 0.4, dot(normalize(vW), uSun));
          gl_FragColor = vec4(pow(vec3(0.12, 0.45, 0.9), vec3(2.2)) * i * day * 1.6, i * 0.9); }`,
    });
    this.atmo = new THREE.Mesh(new THREE.SphereGeometry(1.06, 96, 64), m);
    this.scene.add(this.atmo);
  }

  // One point per object. colors: Float32Array(3n), sizes: Float32Array(n).
  setObjects(n: number, colors: Float32Array, sizes: Float32Array) {
    this.n = n;
    this.pos = new Float32Array(n * 3);
    this.vis = new Float32Array(n).fill(1);
    const g = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.colAttr = new THREE.BufferAttribute(colors, 3);
    this.sizeAttr = new THREE.BufferAttribute(sizes, 1);
    this.visAttr = new THREE.BufferAttribute(this.vis, 1);
    g.setAttribute("position", this.posAttr);
    g.setAttribute("aColor", this.colAttr);
    g.setAttribute("aSize", this.sizeAttr);
    g.setAttribute("aVis", this.visAttr);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50);
    this.pointMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: this.renderer.getPixelRatio() }, uSel: { value: -1 } },
      vertexShader: `attribute vec3 aColor; attribute float aSize; attribute float aVis; uniform float uScale;
        varying vec3 vC; varying float vA;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          float near = clamp(3.2 / -mv.z, 0.6, 1.35);
          gl_PointSize = aSize * near * mix(0.55, 1., aVis) * uScale;
          gl_Position = projectionMatrix * mv;
          vC = aColor; vA = mix(0.07, 1., aVis);
          if (position.x != position.x) { gl_Position = vec4(2., 2., 2., 1.); }
        }`,
      fragmentShader: `varying vec3 vC; varying float vA;
        void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
          float core = smoothstep(.5, .0, d);
          gl_FragColor = vec4(vC * (0.55 + core * 0.9), vA * core); }`,
    });
    this.points = new THREE.Points(g, this.pointMat);
    this.points.frustumCulled = false;
    this.scene.add(this.points);

    // The locked object: a brighter point, its orbit, and a line down to the ground.
    this.selPoint = new THREE.Points(
      new THREE.BufferGeometry().setAttribute(
        "position",
        new THREE.BufferAttribute(new Float32Array(3), 3),
      ),
      new THREE.PointsMaterial({
        color: 0xffffff,
        size: 9 * this.renderer.getPixelRatio(),
        sizeAttenuation: false,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.selPoint.visible = false;
    this.scene.add(this.selPoint);
    this.orbitLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.75 }),
    );
    this.orbitLine.visible = false;
    this.orbitLine.frustumCulled = false;
    this.scene.add(this.orbitLine);
    this.dropLine = new THREE.Line(
      new THREE.BufferGeometry().setAttribute(
        "position",
        new THREE.BufferAttribute(new Float32Array(6), 3),
      ),
      new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.35 }),
    );
    this.dropLine.visible = false;
    this.dropLine.frustumCulled = false;
    this.scene.add(this.dropLine);

    // Marker for a launch pad or the observer: a ring on the ground.
    this.marker = new THREE.Mesh(
      new THREE.RingGeometry(0.012, 0.018, 48),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.marker.visible = false;
    this.earth.add(this.marker);
  }

  /* The time machine: everything that has been in orbit, moved on the graphics card. Each point
     carries its orbit (a in Earth radii, e, inclination, mean motion in rad/s), three angles
     the catalogue does not give (node, perigee and where it was on the orbit, so they are
     spread at random), when it went up and came down (years from 1957), and its type. Only
     those up in the year chosen are drawn; with a comparison year, those up then but not now
     are drawn faint. */
  setHistory(
    n: number,
    orb: Float32Array,
    ang: Float32Array,
    life: Float32Array,
    type: Float32Array,
    colors: number[][],
  ) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aOrb", new THREE.BufferAttribute(orb, 4));
    g.setAttribute("aAng", new THREE.BufferAttribute(ang, 3));
    g.setAttribute("aLife", new THREE.BufferAttribute(life, 2));
    g.setAttribute("aType", new THREE.BufferAttribute(type, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
    this.histMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uT: { value: 0 },
        uYear: { value: 69 },
        uYearB: { value: 0 },
        uGhost: { value: 0 },
        uScale: { value: this.renderer.getPixelRatio() },
        uCol: { value: colors.map((c) => new THREE.Vector3(c[0], c[1], c[2])) },
      },
      vertexShader: `attribute vec4 aOrb; attribute vec3 aAng; attribute vec2 aLife; attribute float aType;
        uniform float uT; uniform float uYear; uniform float uYearB; uniform float uGhost; uniform float uScale; uniform vec3 uCol[4];
        varying vec3 vC; varying float vA;
        void main(){
          float up = step(aLife.x, uYear) * step(uYear, aLife.y);
          float upB = uGhost * step(aLife.x, uYearB) * step(uYearB, aLife.y) * (1. - up);
          if (up + upB < .5) { gl_Position = vec4(2., 2., 2., 1.); return; }
          float a = aOrb.x, e = aOrb.y, inc = aOrb.z;
          float M = mod(aAng.z + aOrb.w * uT, 6.2831853);
          float E = M + e * sin(M);
          for (int k = 0; k < 8; k++) E -= (E - e * sin(E) - M) / (1. - e * cos(E));
          float xp = a * (cos(E) - e), yp = a * sqrt(1. - e * e) * sin(E);
          float cw = cos(aAng.y), sw = sin(aAng.y), cO = cos(aAng.x), sO = sin(aAng.x), ci = cos(inc), si = sin(inc);
          vec3 p = vec3((cw * cO - sw * sO * ci) * xp + (-sw * cO - cw * sO * ci) * yp,
                        (cw * sO + sw * cO * ci) * xp + (-sw * sO + cw * cO * ci) * yp,
                        sw * si * xp + cw * si * yp);
          vec4 mv = modelViewMatrix * vec4(p.x, p.z, -p.y, 1.);
          gl_Position = projectionMatrix * mv;
          // Just launched: a short flash.
          float fresh = up * (1. - smoothstep(0., .35, uYear - aLife.x));
          int t = int(aType + .5);
          vec3 c = t == 0 ? uCol[0] : t == 1 ? uCol[1] : t == 2 ? uCol[2] : uCol[3];
          float near = clamp(3.2 / -mv.z, .6, 1.35);
          gl_PointSize = (up > .5 ? (t == 2 ? 2.2 : 2.9) + fresh * 5. : 1.6) * near * uScale;
          vC = up > .5 ? mix(c, vec3(1.), fresh * .7) : vec3(.42, .48, .58);
          vA = up > .5 ? .95 : .22;
        }`,
      fragmentShader: `varying vec3 vC; varying float vA;
        void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
          float core = smoothstep(.5, .0, d);
          gl_FragColor = vec4(vC * (.55 + core * .9), vA * core); }`,
    });
    this.hist = new THREE.Points(g, this.histMat);
    this.hist.frustumCulled = false;
    this.hist.visible = false;
    this.scene.add(this.hist);
  }
  // Year chosen and comparison year (years from 1957; null for none), and the time for motion (s).
  setHistoryTime(year: number, compare: number | null, seconds: number) {
    if (!this.histMat) return;
    const u = this.histMat.uniforms;
    u.uYear.value = year;
    u.uGhost.value = compare == null ? 0 : 1;
    u.uYearB.value = compare ?? 0;
    u.uT.value = seconds;
  }

  setColors(colors: ArrayLike<number>) {
    (this.colAttr.array as Float32Array).set(colors);
    this.colAttr.needsUpdate = true;
  }

  setSizes(sizes: ArrayLike<number>) {
    (this.sizeAttr.array as Float32Array).set(sizes);
    this.sizeAttr.needsUpdate = true;
  }

  setVisible(vis: ArrayLike<number>) {
    this.vis.set(vis);
    this.visAttr.needsUpdate = true;
  }

  setOrbit(pts: Float32Array | null) {
    if (!pts) {
      this.orbitLine.visible = false;
      return;
    }
    this.orbitLine.geometry.dispose();
    this.orbitLine.geometry = new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.BufferAttribute(pts, 3),
    );
    this.orbitLine.visible = true;
  }

  setMarker(lon: number | null, lat = 0, color: THREE.ColorRepresentation = 0xfbbf24) {
    if (lon == null) {
      this.marker.visible = false;
      return;
    }
    const p = lonLat(lon, lat, 1.003);
    this.marker.position.copy(p);
    this.marker.lookAt(p.clone().multiplyScalar(2));
    this.marker.material.color.set(color);
    this.marker.visible = true;
  }

  showNorway(on: boolean) {
    if (this.norway) this.norway.material.opacity = on ? 0.95 : 0;
  }

  setTime(ms: number, gmst: number) {
    this.earth.rotation.y = gmst;
    this.sun.copy(sunDirection(ms));
  }

  point(i: number, out = new THREE.Vector3()) {
    return out.set(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]);
  }

  // Screen position of object i, or null when it is behind the Earth or off screen.
  screen(i: number): { x: number; y: number } | null {
    const p = this.point(i);
    if (!Number.isFinite(p.x) || this.hidden(p)) return null;
    const v = p.clone().project(this.camera);
    if (v.z > 1) return null;
    return { x: (v.x * 0.5 + 0.5) * this.width, y: (-v.y * 0.5 + 0.5) * this.height };
  }

  // Is the point behind the Earth, seen from the camera?
  private hidden(p: THREE.Vector3) {
    const c = this.camera.position;
    const d = p.clone().sub(c);
    const len = d.length();
    d.divideScalar(len);
    const b = c.dot(d),
      cc = c.lengthSq() - 1;
    const disc = b * b - cc;
    if (disc < 0) return false;
    const t = -b - Math.sqrt(disc);
    return t > 0 && t < len;
  }

  // The visible object nearest the screen point (x, y), within `radius` pixels.
  pick(x: number, y: number, radius = 10) {
    const m = new THREE.Matrix4().multiplyMatrices(
      this.camera.projectionMatrix,
      this.camera.matrixWorldInverse,
    );
    const e = m.elements;
    let best = -1,
      bestD = radius * radius;
    const w2 = this.width / 2,
      h2 = this.height / 2;
    for (let i = 0; i < this.n; i++) {
      if (this.vis[i] < 0.5) continue;
      const px = this.pos[i * 3],
        py = this.pos[i * 3 + 1],
        pz = this.pos[i * 3 + 2];
      if (Number.isNaN(px)) continue;
      const cw = e[3] * px + e[7] * py + e[11] * pz + e[15];
      if (cw <= 0) continue;
      const sx = ((e[0] * px + e[4] * py + e[8] * pz + e[12]) / cw) * w2 + w2;
      const sy = (-(e[1] * px + e[5] * py + e[9] * pz + e[13]) / cw) * h2 + h2;
      const d = (sx - x) * (sx - x) + (sy - y) * (sy - y);
      if (d < bestD && !this.hidden(new THREE.Vector3(px, py, pz))) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  // Move the camera to look at `target` from `distance`, over `ms` milliseconds.
  flyTo(target: THREE.Vector3, distance: number, ms = 1400) {
    const from = this.camera.position.clone();
    const fromT = this.controls.target.clone();
    const dir =
      target.lengthSq() > 0 ? target.clone().normalize() : this.camera.position.clone().normalize();
    const to = dir.multiplyScalar(Math.max(target.length(), 0) + distance);
    const toT = new THREE.Vector3();
    if (this.still) {
      this.camera.position.copy(to);
      this.controls.target.copy(toT);
      return;
    }
    this.fly = { from, to, fromT, toT, start: performance.now(), ms };
  }

  follow(i: number) {
    this.followIndex = i;
    if (i >= 0) {
      const p = this.point(i);
      this.controls.target.copy(p);
      const out = p.clone().normalize().multiplyScalar(0.35);
      const side = new THREE.Vector3(0, 1, 0).cross(p).normalize().multiplyScalar(0.25);
      this.camera.position.copy(p.clone().add(out).add(side));
      this.controls.minDistance = 0.02;
    } else {
      this.controls.target.set(0, 0, 0);
      this.controls.minDistance = 1.08;
    }
  }

  /* Riding along on object i: the camera sits just behind it, level with the horizon, looking
     ahead ("ahead") or straight down at the ground ("down"); -1 to get off. `this.vel` is the
     velocity array the page fills each frame. */
  ride(i: number, look: "ahead" | "down" = "ahead") {
    this.rideIndex = i;
    this.rideLook = look;
    this.controls.enabled = i < 0;
    if (i < 0) {
      this.camera.up.set(0, 1, 0);
      this.controls.target.set(0, 0, 0);
      this.controls.minDistance = 1.08;
      this.camera.position.set(0.9, 1.4, 4.2);
      this.orbitLine.visible = this.dropLine.visible = this.selected >= 0;
    }
  }
  private rideFrame() {
    const i = this.rideIndex,
      p = this.point(i);
    // The orbit line and the line down to the ground would run through the camera: stripes.
    this.orbitLine.visible = this.dropLine.visible = false;
    if (!Number.isFinite(p.x) || !this.vel) return;
    const up = p.clone().normalize();
    const v = new THREE.Vector3(this.vel[i * 3], this.vel[i * 3 + 1], this.vel[i * 3 + 2]);
    const fwd = v.sub(up.clone().multiplyScalar(v.dot(up))).normalize();
    if (this.rideLook === "down") {
      this.camera.position.copy(p).addScaledVector(up, 0.002);
      this.camera.up.copy(fwd);
      this.controls.target.copy(up);
    } else {
      this.camera.position.copy(p).addScaledVector(fwd, -0.004).addScaledVector(up, 0.0012);
      this.camera.up.copy(up);
      this.controls.target.copy(p).addScaledVector(fwd, 0.12).addScaledVector(up, -0.06);
    }
    this.camera.lookAt(this.controls.target);
  }

  setSelected(i: number) {
    this.selected = i;
    this.selPoint.visible = i >= 0;
    this.dropLine.visible = i >= 0;
    if (i < 0) this.orbitLine.visible = false;
  }

  frame(now: number) {
    if (this.fly) {
      const k = Math.min(1, (now - this.fly.start) / this.fly.ms);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      this.camera.position.lerpVectors(this.fly.from, this.fly.to, e);
      this.controls.target.lerpVectors(this.fly.fromT, this.fly.toT, e);
      if (k >= 1) this.fly = null;
    }
    if (this.followIndex >= 0) {
      const p = this.point(this.followIndex);
      if (Number.isFinite(p.x)) {
        const delta = p.clone().sub(this.controls.target);
        this.controls.target.add(delta);
        this.camera.position.add(delta);
      }
    }
    if (this.selected >= 0) {
      const p = this.point(this.selected);
      const sel = this.selPoint.geometry.attributes.position as THREE.BufferAttribute;
      (sel.array as Float32Array).set([p.x, p.y, p.z]);
      sel.needsUpdate = true;
      const g = p.clone().normalize();
      const drop = this.dropLine.geometry.attributes.position as THREE.BufferAttribute;
      (drop.array as Float32Array).set([p.x, p.y, p.z, g.x, g.y, g.z]);
      drop.needsUpdate = true;
    }
    this.posAttr.needsUpdate = true;
    if (this.rideIndex >= 0) {
      this.rideFrame();
      this.composer.render();
      return;
    }
    // Close to the ground a turn of the mouse moves the globe less, so the view stays where it is:
    // about the same ground speed under the cursor at any height.
    if (this.controls.target.lengthSq() < 0.01) {
      const h = this.camera.position.length() - 1;
      this.controls.rotateSpeed = 0.5 * Math.min(1, Math.max(0.01, h / 3.8));
    } else this.controls.rotateSpeed = 0.5;
    this.controls.update();
    this.composer.render();
  }
}
