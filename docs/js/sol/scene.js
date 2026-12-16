/* ORBIT level 2: the solar system in 3D. Units: AU. Frame: heliocentric ecliptic J2000, with
   the ecliptic as the horizontal plane (ecliptic x, y, z -> three.js x, z, -y).

   The small bodies are moved on the graphics card: each point carries its orbital elements, and
   the vertex shader solves Kepler's equation for the current time. Planets and spacecraft are
   placed from JavaScript (kepler.js). */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

export const toThree = (p, out = new THREE.Vector3()) => out.set(p[0], p[2], -p[1]);
const lin = (h) => [1, 3, 5].map((k) => Math.pow(parseInt(h.slice(k, k + 2), 16) / 255, 2.2));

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

export class SolScene {
  constructor(canvas, { still = false } = {}) {
    this.still = still;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x02040a, 1);
    this.px = this.renderer.getPixelRatio();
    this.scene = new THREE.Scene();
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

    this._stars();
    this._sun();
    this._ecliptic();

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.8, 0.5, 0.3);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.fly = null;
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
  }

  // Background stars: decoration, not real positions (the star map is level 3).
  _stars() {
    const n = 3000, pos = new Float32Array(n * 3), size = new Float32Array(n);
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = 4000, s = Math.sqrt(1 - u * u);
      pos.set([r * s * Math.cos(a), r * u, r * s * Math.sin(a)], i * 3);
      size[i] = 0.4 + Math.pow(rnd(), 6) * 2.2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    this.starField = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uScale: { value: this.px } },
      vertexShader: `attribute float aSize; uniform float uScale;
        void main(){ gl_PointSize = aSize * uScale; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
      fragmentShader: `void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
        gl_FragColor = vec4(pow(vec3(.55,.62,.75), vec3(2.2)), .45 * smoothstep(.5, 0., d)); }`,
    }));
    this.starField.frustumCulled = false;
    this.scene.add(this.starField);
  }

  // The Sun: a glow that keeps a fixed size on screen, so it stays visible from far out.
  _sun() {
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(3), 3));
    this.sunPoint = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: this.px } },
      vertexShader: `uniform float uScale; void main(){ gl_PointSize = 44. * uScale; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
        float core = smoothstep(.22, .0, d), halo = pow(1. - d, 3.);
        gl_FragColor = vec4(pow(vec3(1., .82, .45), vec3(2.2)) * (core * 2.2 + halo * .9), core + halo * .8); }`,
    }));
    this.scene.add(this.sunPoint);
  }

  // A faint ring grid in the ecliptic plane at 1, 2, 5, 10, 20, 50 and 100 AU.
  _ecliptic() {
    const pts = [];
    for (const r of [1, 2, 5, 10, 20, 50, 100]) {
      for (let k = 0; k < 256; k++) {
        const a = (k / 256) * Math.PI * 2, b = ((k + 1) / 256) * Math.PI * 2;
        pts.push(new THREE.Vector3(r * Math.cos(a), 0, r * Math.sin(a)), new THREE.Vector3(r * Math.cos(b), 0, r * Math.sin(b)));
      }
    }
    this.grid = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x1b3a5c, transparent: true, opacity: 0.28 }));
    this.scene.add(this.grid);
  }

  /* Small bodies. el: Float32Array(6n) with a, e, i, node, peri, mean anomaly; ep: epoch in days
     from J2000; colors (3n, linear), sizes (n). */
  setSmallBodies(n, el, ep, colors, sizes) {
    this.nSmall = n;
    const el1 = new Float32Array(n * 3), el2 = new Float32Array(n * 3);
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
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uScale: { value: this.px }, uDim: { value: 1 } },
      vertexShader: `${KEPLER_GLSL}
        attribute vec3 aEl1; attribute vec3 aEl2; attribute float aEp; attribute vec3 aColor; attribute float aSize; attribute float aVis;
        uniform float uT; uniform float uScale; uniform float uDim; varying vec3 vC; varying float vA;
        void main(){
          vec3 p = keplerPos(aEl1, aEl2, uT - aEp);
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          float near = clamp(1.2 / sqrt(-mv.z), 0.75, 1.6);
          gl_PointSize = aSize * near * mix(0.6, 1., aVis) * uScale;
          vC = aColor; vA = mix(0.05, 1., aVis) * uDim;
        }`,
      fragmentShader: `varying vec3 vC; varying float vA;
        void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
          float core = smoothstep(.5, .0, d);
          gl_FragColor = vec4(vC * (.5 + core * .9), vA * core); }`,
    });
    this.small = new THREE.Points(g, this.smallMat);
    this.small.frustumCulled = false;
    this.scene.add(this.small);
  }
  setSmallColors(c) {
    this.smallCol.array.set(c);
    this.smallCol.needsUpdate = true;
  }
  setSmallSizes(s) {
    this.smallSize.array.set(s);
    this.smallSize.needsUpdate = true;
  }
  setSmallVisible(v) {
    this.smallVis.array.set(v);
    this.smallVis.needsUpdate = true;
  }
  setSmallDim(d) {
    this.smallMat.uniforms.uDim.value = d;
  }

  // Planets (and anything else drawn as a bright marker): positions set every frame.
  setMarkers(colors, sizes) {
    const n = sizes.length;
    const g = new THREE.BufferGeometry();
    this.markerPos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", this.markerPos);
    this.markerColor = new THREE.BufferAttribute(colors, 3);
    g.setAttribute("aColor", this.markerColor);
    this.markerSize = new THREE.BufferAttribute(sizes, 1);
    g.setAttribute("aSize", this.markerSize);
    // Hidden markers have NaN positions; a fixed bounding sphere keeps three.js from measuring them.
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
    this.markers = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: this.px } },
      vertexShader: `attribute vec3 aColor; attribute float aSize; uniform float uScale; varying vec3 vC;
        void main(){ gl_PointSize = aSize * uScale; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); vC = aColor;
          if (position.x != position.x || aSize <= 0.) gl_Position = vec4(2., 2., 2., 1.); }`,
      fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
        float core = smoothstep(.55, .0, d), halo = pow(1. - d, 2.5);
        gl_FragColor = vec4(vC * (core * 1.6 + halo * .6), core + halo * .5); }`,
    }));
    this.markers.frustumCulled = false;
    this.scene.add(this.markers);
  }
  setMarker(k, p) {
    if (p) toThree(p, this._v || (this._v = new THREE.Vector3())).toArray(this.markerPos.array, k * 3);
    else this.markerPos.array.fill(NaN, k * 3, k * 3 + 3);
  }
  setMarkerColors(c) {
    this.markerColor.array.set(c);
    this.markerColor.needsUpdate = true;
  }
  setMarkerSizes(s) {
    this.markerSize.array.set(s);
    this.markerSize.needsUpdate = true;
  }

  /* Rings that mark black holes (they give no light of their own): n of them, size in px.
     The black-hole page and levels 3 and 4 use them. */
  setHoleMarkers(n, size = 22) {
    const g = new THREE.BufferGeometry();
    this.holePos = new THREE.BufferAttribute(new Float32Array(n * 3).fill(NaN), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", this.holePos);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
    this.holeMarks = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: this.px }, uSize: { value: size } },
      vertexShader: `uniform float uScale; uniform float uSize; void main(){ gl_PointSize = uSize * uScale; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        if (position.x != position.x) gl_Position = vec4(2., 2., 2., 1.); }`,
      fragmentShader: `void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
        float ring = smoothstep(.12, 0., abs(d - .62)), glow = pow(max(0., 1. - d), 2.) * .35;
        gl_FragColor = vec4(vec3(1., .55, .2) * (ring * 1.4 + glow), ring + glow * .5); }`,
    }));
    this.holeMarks.frustumCulled = false;
    this.scene.add(this.holeMarks);
  }
  setHoleMarker(k, p) {
    if (p) toThree(p, this._v || (this._v = new THREE.Vector3())).toArray(this.holePos.array, k * 3);
    else this.holePos.array.fill(NaN, k * 3, k * 3 + 3);
    this.holePos.needsUpdate = true;
  }

  // Closed orbits (planets), as lines. orbits: array of Float32Array (x, y, z ecliptic, AU).
  setOrbits(orbits, color) {
    if (this.orbitGroup) this.scene.remove(this.orbitGroup);
    this.orbitGroup = new THREE.Group();
    this.orbitLines = orbits.map((pts) => {
      const line = new THREE.LineLoop(this._geo(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.32 }));
      this.orbitGroup.add(line);
      return line;
    });
    this.scene.add(this.orbitGroup);
  }
  highlightOrbit(k) {
    this.orbitLines?.forEach((l, j) => (l.material.opacity = j === k ? 0.95 : 0.32));
  }

  _geo(pts) {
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
  setTrajectories(craft, color) {
    this.trajMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uColor: { value: new THREE.Color(color) }, uDim: { value: 1 } },
      vertexShader: `attribute float aT; uniform float uT; varying float vAhead;
        void main(){ vAhead = aT - uT; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uDim; varying float vAhead;
        void main(){ float a = vAhead > 0. ? 0.12 : 0.5; gl_FragColor = vec4(uColor, a * uDim); }`,
    });
    this.trajLines = craft.map((c) => {
      const g = this._geo(c.p);
      g.setAttribute("aT", new THREE.BufferAttribute(new Float32Array(c.t.map((d) => d + c.t0)), 1));
      const m = this.trajMat.clone();
      m.uniforms.uColor.value = new THREE.Color(color);
      const line = new THREE.Line(g, m);
      line.frustumCulled = false;
      this.scene.add(line);
      return line;
    });
  }
  setTrajectoryStyle(k, { dim = 1, color = null } = {}) {
    const m = this.trajLines[k].material;
    m.uniforms.uDim.value = dim;
    if (color) m.uniforms.uColor.value.set(color);
  }

  // The orbit of a selected small body (or null).
  setSelectedOrbit(pts) {
    if (this.selOrbit) {
      this.scene.remove(this.selOrbit);
      this.selOrbit.geometry.dispose();
      this.selOrbit = null;
    }
    if (!pts) return;
    this.selOrbit = new THREE.LineLoop(this._geo(pts), new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.85 }));
    this.selOrbit.frustumCulled = false;
    this.scene.add(this.selOrbit);
  }

  setTime(daysFromJ2000) {
    if (this.smallMat) this.smallMat.uniforms.uT.value = daysFromJ2000;
    for (const l of this.trajLines || []) l.material.uniforms.uT.value = daysFromJ2000;
  }

  // Screen position of an ecliptic point, or null when behind the camera.
  screen(p) {
    const v = toThree(p).project(this.camera);
    if (v.z > 1 || v.z < -1) return null;
    return { x: (v.x * 0.5 + 0.5) * this.width, y: (-v.y * 0.5 + 0.5) * this.height };
  }

  /* The nearest of `count` points to the screen point (x, y) within `radius` px; get(k, out)
     fills out with the ecliptic position of point k and returns false to skip it. */
  nearest(x, y, count, get, radius = 10) {
    const m = new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    const e = m.elements, w2 = this.width / 2, h2 = this.height / 2, p = [0, 0, 0];
    let best = -1, bestD = radius * radius;
    for (let k = 0; k < count; k++) {
      if (!get(k, p)) continue;
      const px = p[0], py = p[2], pz = -p[1];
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

  /* Move the camera to look at `target` (ecliptic) from `distance` AU. It turns towards the
     target first and closes in on a logarithmic path, so a flight from 7 AU to a planet's
     surface does not rush past everything in the last frame. */
  flyTo(target, distance, ms = 1800) {
    const t = toThree(target);
    const off = this.camera.position.clone().sub(this.controls.target);
    const d0 = Math.max(off.length(), 1e-9);
    const dir0 = off.clone().normalize(), dir1 = dir0.clone();
    if (dir1.y < 0.25) dir1.y = 0.25;
    dir1.normalize();
    if (this.still) {
      this.controls.target.copy(t);
      this.camera.position.copy(t.clone().add(dir1.multiplyScalar(distance)));
      return;
    }
    this.fly = { fromT: this.controls.target.clone(), toT: t, d0, d1: distance, dir0, dir1, start: performance.now(), ms };
  }

  /* What the camera turns around. Following a body: zoom goes towards it, no closer than
     `minDistance` (just outside its surface). Free: zoom goes towards the cursor. */
  setPivot({ minDistance = 1e-4, follow = false } = {}) {
    this.controls.minDistance = minDistance;
    this.controls.zoomToCursor = !follow;
  }

  // Keep the camera's target on a moving point (ecliptic), moving the camera along with it.
  track(p) {
    const t = toThree(p);
    if (this.fly) {
      this.fly.toT.copy(t);
      return;
    }
    const delta = t.sub(this.controls.target);
    this.controls.target.add(delta);
    this.camera.position.add(delta);
  }

  /* The Sun and the planets as spheres at their true size. From afar they are far below a
     pixel and the glowing markers stand in for them; up close they are real globes, lit from
     the Sun. list: [{ r: radius in AU, color, sun?, pole?: ecliptic unit vector, ring?: [inner, outer] AU }] */
  setBodies(list) {
    const lit = (color, bands) => new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) }, uBands: { value: bands } },
      vertexShader: `varying vec3 vN; varying vec3 vW; varying float vLat;
        void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vLat = normal.y;
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      // Lit from the Sun (the origin); gas giants get faint bands along their latitude. Kept
      // below the bloom threshold so a globe reads as a surface, not a glare.
      fragmentShader: `uniform vec3 uColor; uniform float uBands; varying vec3 vN; varying vec3 vW; varying float vLat;
        void main(){ vec3 n = normalize(vN), l = normalize(-vW), v = normalize(cameraPosition - vW);
          float day = max(dot(n, l), 0.), rim = pow(1. - max(dot(n, v), 0.), 3.);
          float band = 1. - uBands * (.5 + .5 * sin(vLat * 23. + sin(vLat * 7.) * 2.));
          vec3 c = uColor * band * .38;
          gl_FragColor = vec4(c * (0.03 + day) + c * rim * 0.6 * smoothstep(-.2, .3, dot(n, l)), 1.); }`,
    });
    const sunMat = new THREE.ShaderMaterial({
      vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.);
        vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float mu = max(dot(normalize(vN), vV), 0.);
        gl_FragColor = vec4(pow(vec3(1., .78, .42), vec3(2.2)) * (0.9 + 1.6 * pow(mu, .5)), 1.); }`,
    });
    this.bodies = list.map((b) => {
      const g = new THREE.Group();
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(b.r, 64, 32), b.sun ? sunMat : lit(b.color, b.bands || 0));
      sphere.rotation.x = -Math.PI / 2; // the sphere's poles on the group's z axis, like the ring's normal
      g.add(sphere);
      if (b.ring) {
        const [r0, r1] = b.ring;
        const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 192, 1), new THREE.ShaderMaterial({
          transparent: true, side: THREE.DoubleSide, depthWrite: false,
          uniforms: { uColor: { value: new THREE.Color(b.color) }, uR0: { value: r0 }, uR1: { value: r1 } },
          vertexShader: `varying vec3 vL; void main(){ vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
          // Brightness across the rings (inner C ring faint, B ring bright, the Cassini division dark, A ring medium).
          fragmentShader: `uniform vec3 uColor; uniform float uR0; uniform float uR1; varying vec3 vL;
            void main(){ float x = (length(vL.xy) - uR0) / (uR1 - uR0);
              float a = x < .23 ? .18 : x < .62 ? .85 : x < .69 ? .06 : x < .96 ? .55 : .25;
              a *= .85 + .15 * sin(x * 260.);
              gl_FragColor = vec4(uColor * .22, a * .8); }`,
        }));
        g.add(ring);
      }
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), toThree(b.pole || [0, 0, 1]).normalize());
      g.userData.r = b.r;
      this.scene.add(g);
      return g;
    });
  }
  setBody(k, p) {
    const g = this.bodies?.[k];
    if (!g) return;
    g.visible = !!p;
    if (p) toThree(p, g.position);
  }
  // How many CSS pixels a length r (AU) at point p (ecliptic) spans on screen.
  pixels(p, r) {
    const d = toThree(p, this._pv || (this._pv = new THREE.Vector3())).distanceTo(this.camera.position);
    return (r / Math.max(d, 1e-12)) * (this.height / 2) / Math.tan((this.camera.fov * Math.PI) / 360);
  }

  /* Lines drawn relative to a moving point (the moons' orbits round their planets): the shape is
     kept small and the line is moved to the planet each frame, so it stays precise up close. */
  setLocalLines(n, color) {
    this.localLines = Array.from({ length: n }, () => {
      const l = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.4 }));
      l.frustumCulled = false;
      l.visible = false;
      this.scene.add(l);
      return l;
    });
  }
  setLocalLine(k, pts) {
    const l = this.localLines[k];
    l.geometry.dispose();
    l.geometry = this._geo(pts);
  }
  placeLocalLine(k, p, visible) {
    const l = this.localLines[k];
    l.visible = !!(visible && p);
    if (p) toThree(p, l.position);
  }

  // Radius of body k on screen, in CSS pixels.
  bodyPixels(k) {
    const g = this.bodies?.[k];
    if (!g || !g.visible) return 0;
    const d = g.position.distanceTo(this.camera.position);
    return d <= g.userData.r ? Infinity : (g.userData.r / Math.sqrt(d * d - g.userData.r ** 2)) * (this.height / 2) / Math.tan((this.camera.fov * Math.PI) / 360);
  }

  frame(now) {
    if (this.fly) {
      const f = this.fly, k = Math.min(1, (now - f.start) / f.ms);
      const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      const eT = ease(Math.min(1, k * 1.5)), eD = ease(k);
      this.controls.target.lerpVectors(f.fromT, f.toT, eT);
      const dir = f.dir0.clone().lerp(f.dir1, eT).normalize();
      const d = Math.exp(Math.log(f.d0) + (Math.log(f.d1) - Math.log(f.d0)) * eD);
      this.camera.position.copy(this.controls.target).add(dir.multiplyScalar(d));
      if (k >= 1) this.fly = null;
    }
    // Near plane follows the distance to what we look at, so a globe a few thousand km across
    // can fill the screen without being clipped, and depth stays precise.
    const near = Math.min(5e-4, Math.max(1e-8, this.camera.position.distanceTo(this.controls.target) * 0.01));
    if (Math.abs(near - this.camera.near) > near * 0.1) {
      this.camera.near = near;
      this.camera.updateProjectionMatrix();
    }
    if (this.markerPos) this.markerPos.needsUpdate = true;
    this.controls.update();
    this.composer.render();
  }
}

export { lin };
