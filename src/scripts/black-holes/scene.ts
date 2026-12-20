/* ORBIT, black holes in 3D. The camera, controls, flights and markers are level 2's (SolScene).
   Frame: galactic, like levels 3 and 4 (z up, x away from the Sun), with the black hole at the
   origin. Units: AU round Sagittarius A*, km for two black holes merging.

   New here:
   - Gravitational lensing, as a pass over the finished picture: each pixel shows what lies in
     the direction its light came from before the black hole bent it (2 Rs / b for a ray passing
     at b), and the shadow, inside about 2.6 Rs, is black. This is the weak-field formula, also
     used close in, where the real bending is stronger: the picture there is right in kind, not
     in every detail.
   - Close to Sagittarius A*, the lensing is exact instead: every pixel follows its ray through
     the curved space of a Schwarzschild black hole (a table of paths worked out in physics.ts),
     including rays that wind round the hole and come back towards the camera. What lies behind
     the camera comes from a cube map of the scene. A glowing disk can be switched on, as an
     illustration: Sagittarius A* has no bright disk like it, but the disk shows what the bending
     does, with the near side lit up by the Doppler effect and the far side lifted over the top.
   - The background stars are decoration, crowded towards the plane of the Milky Way as they are
     seen from its centre, so the lensing has something to bend.
   - The ripples of gravitational waves on a grid, from the same formulas as the sound: the shape
     and the timing are the physics, the height is made enormously larger. */

import * as THREE from "three";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { SolScene, toThree } from "../solar-system/scene.ts";
import { G_S, SHADOW, PATH_EPS, PATH_LN, lightPaths } from "./physics.ts";

export { toThree };

const LENS_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uRes: { value: new THREE.Vector2(1, 1) },
    uN: { value: 0 },
    uGlow: { value: 0.6 },
    uL: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uRes; uniform int uN; uniform float uGlow; uniform vec4 uL[3]; varying vec2 vUv;
    void main(){
      vec2 p = vUv * uRes, src = p;
      float dark = 0., ring = 0.;
      for (int k = 0; k < 3; k++) {
        if (k >= uN) break;
        vec2 d = p - uL[k].xy;
        float r2 = max(dot(d, d), 1e-4), r = sqrt(r2), rs = uL[k].w;
        // Deflection: the source lies theta_E^2 / theta closer in (theta in pixels here).
        src -= d * (uL[k].z / r2);
        if (r < rs) dark = 1.;
        // The photon ring: light that went round the hole, piled up at the shadow's edge.
        ring += exp(-pow((r - rs * 1.03) / (0.05 * rs + 0.7), 2.)) + 0.25 * exp(-pow((r - rs * 1.2) / (0.25 * rs + 1.5), 2.));
      }
      vec2 uv = src / uRes;
      float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
      vec3 c = texture2D(tDiffuse, clamp(uv, 0., 1.)).rgb * mix(0.15, 1., inside);
      c = mix(c, vec3(0.), dark);
      c += vec3(1., .58, .24) * ring * uGlow * (1. - dark);
      gl_FragColor = vec4(c, 1.);
    }`,
};

const EXACT_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uLut: { value: null },
    uCube: { value: null },
    uTan: { value: new THREE.Vector2(1, 1) },
    uCamWorld: { value: new THREE.Matrix4() },
    uViewProj: { value: new THREE.Matrix4() },
    uCam: { value: new THREE.Vector3() },
    uHole: { value: new THREE.Vector3() },
    uR0: { value: 20 },
    uPsiC: { value: 0.1 },
    uT0: { value: 0 },
    uT1: { value: 1 },
    uPhiMax: { value: 3 * Math.PI },
    uN: { value: new THREE.Vector2(160, 256) },
    uDisk: { value: 0 },
    uAxis: { value: new THREE.Vector3(0, 1, 0) },
    uGlow: { value: 0.6 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D uLut; uniform samplerCube uCube;
    uniform vec2 uTan; uniform mat4 uCamWorld; uniform mat4 uViewProj; uniform vec3 uCam; uniform vec3 uHole;
    uniform float uR0; uniform float uPsiC; uniform float uT0; uniform float uT1; uniform float uPhiMax; uniform vec2 uN;
    uniform float uDisk; uniform vec3 uAxis; uniform float uGlow; varying vec2 vUv;
    const float PI = 3.141592653589793;
    float row;
    vec2 lut(float phi){
      vec2 c = vec2((clamp(phi / uPhiMax, 0., 1.) * (uN.x - 1.) + .5) / uN.x, (row * (uN.y - 1.) + .5) / uN.y);
      return texture2D(uLut, c).rg;
    }
    vec3 background(vec3 d, vec3 dir){
      if (dot(d, dir) > .9999995) return texture2D(tDiffuse, vUv).rgb;
      vec4 c = uViewProj * vec4(d, 0.);
      if (c.w > 0.) {
        vec2 s = c.xy / c.w * .5 + .5;
        if (s.x > 0. && s.x < 1. && s.y > 0. && s.y < 1.) return texture2D(tDiffuse, s).rgb;
      }
      return textureCube(uCube, d).rgb;
    }
    // A blackbody-like colour for a temperature relative to the disk's hottest part.
    vec3 glow(float x){ return vec3(1., clamp(.25 + .6 * x, 0., 1.), clamp(-.15 + .75 * x * x, 0., 1.2)); }
    void main(){
      // The ray through this pixel, from the field of view (the projection's inverse is too
      // imprecise with the near plane this close).
      vec3 dir = normalize((uCamWorld * vec4((vUv * 2. - 1.) * uTan, -1., 0.)).xyz);
      vec3 n = normalize(uHole - uCam), e1 = -n;
      float psi = acos(clamp(dot(dir, n), -1., 1.));
      vec3 e2 = dir - dot(dir, e1) * e1;
      float l = length(e2);
      e2 = l > 1e-7 ? e2 / l : normalize(cross(e1, abs(e1.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.)));
      float d = psi - uPsiC;
      row = clamp(((.5 + .5 * sign(d) * log(1. + abs(d) / ${PATH_EPS.toExponential()}) / ${PATH_LN.toFixed(9)}) - uT0) / (uT1 - uT0), 0., 1.);
      float end = lut(0.).g;
      vec3 col = vec3(0.);
      bool hit = false;
      if (uDisk > 0.) {
        // Where the ray's plane cuts the disk's plane: every half turn.
        float a1 = dot(e1, uAxis), a2 = dot(e2, uAxis);
        float ph0 = atan(-a1, a2);
        if (ph0 < 0.) ph0 += PI;
        float stop = abs(end);
        for (int k = 0; k < 3; k++) {
          float ph = ph0 + float(k) * PI;
          if (ph > stop || ph > uPhiMax) break;
          float u = lut(ph).r;
          if (u > .999) break;
          float r = 1. / max(u, 1e-6);
          if (r > 3. && r < 12.) {
            // The ray's direction there: u' from the impact parameter b, (u')^2 = 1/b^2 - u^2 (1 - u),
            // its sign from whether u is still growing.
            float b = uR0 * sin(psi) / sqrt(1. - 1. / uR0);
            float du = sqrt(max(0., 1. / (b * b) - u * u * (1. - u))) * sign(lut(ph + .02).r - lut(ph - .02).r);
            vec3 radial = cos(ph) * e1 + sin(ph) * e2, side = -sin(ph) * e1 + cos(ph) * e2;
            vec3 P = radial * r, t = normalize(-du / (u * u) * radial + side / u);
            // Disk gas on circular orbits: Doppler shift and the pull of the hole.
            float beta = sqrt(1. / (2. * (r - 1.)));
            float g = sqrt(1. - beta * beta) / (1. - beta * dot(normalize(cross(uAxis, P)), -t)) * sqrt(1. - 1. / r) / sqrt(1. - 1. / uR0);
            float T = pow(r, -.75) * pow(max(1. - sqrt(3. / r), 0.), .25) / .214;
            float x = g * T, fade = smoothstep(12., 7., r) * smoothstep(3., 3.25, r);
            col = glow(x) * (1. - exp(-.6 * x * x)) * .75 * fade;
            hit = true;
            break;
          }
        }
      }
      if (!hit && end > 0.) col = background(cos(end) * e1 + sin(end) * e2, dir);
      // Without the disk, a faint glow at the shadow's edge, as on the weak-field picture: light
      // from the gas that went round the hole.
      if (uDisk < .5) col += vec3(1., .58, .24) * uGlow * .5 * exp(-pow((psi - uPsiC) / (uPsiC * .04 + .002), 2.));
      gl_FragColor = vec4(col, 1.);
    }`,
};

/** A black hole to draw: galactic position and Schwarzschild radius, in scene units. */
export interface Hole {
  p: readonly number[];
  rs: number;
}
interface Trail {
  line: THREE.Line;
  pos: THREE.BufferAttribute;
  n: number;
  filled: number;
}

export class HoleScene extends SolScene {
  readonly lens: ShaderPass;
  readonly exact: ShaderPass;
  private exactOK = false;
  private holes: Hole[] = [];
  private readonly ndc = new THREE.Vector3();
  private readonly spare = new THREE.Vector3();
  private lut?: THREE.DataTexture;
  private lutR0 = 0;
  private cubeRT?: THREE.WebGLCubeRenderTarget;
  private cubeCam?: THREE.CubeCamera;
  private nsPos?: THREE.BufferAttribute;
  ns?: THREE.Points;
  private rings?: THREE.LineSegments;
  private trails: Trail[] = [];
  ripple?: THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>;

  constructor(canvas: HTMLElement, opts: { still?: boolean } = {}) {
    super(canvas, opts);
    this.camera.far = 1e7;
    this.camera.fov = 50;
    this.camera.updateProjectionMatrix();
    this.controls.maxDistance = 60000;
    this.bloom.strength = 0.45;
    this.bloom.threshold = 0.4;
    this.lens = new ShaderPass(LENS_SHADER);
    this.composer.insertPass(this.lens, 1);
    this.exact = new ShaderPass(EXACT_SHADER);
    this.exact.enabled = false;
    this.composer.insertPass(this.exact, 2);
  }

  addSun(): void {}
  addEcliptic(): void {}
  // Decoration: many faint stars, crowded towards the Milky Way's plane (y = 0 here), slightly
  // reddened like the dusty view from the centre.
  addStars(): void {
    const n = 14000,
      pos = new Float32Array(n * 3),
      size = new Float32Array(n),
      col = new Float32Array(n * 3);
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      // Half of them within a few degrees of the plane.
      const u = i % 2 ? rnd() * 2 - 1 : Math.sin((rnd() + rnd() + rnd() - 1.5) * 0.18);
      const s = Math.sqrt(1 - u * u),
        r = 4000;
      pos.set([r * s * Math.cos(a), r * u, r * s * Math.sin(a)], i * 3);
      size[i] = 0.5 + Math.pow(rnd(), 7) * 3;
      const warm = rnd();
      col.set([0.75 + 0.25 * warm, 0.62 + 0.2 * warm, 0.55 + 0.1 * (1 - warm)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
    this.starField = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uScale: { value: this.px } },
        vertexShader: `attribute float aSize; attribute vec3 aCol; uniform float uScale; varying vec3 vC;
        void main(){ gl_PointSize = aSize * uScale; vC = aCol; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
        fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
        gl_FragColor = vec4(pow(vC, vec3(2.2)), .55 * smoothstep(.5, 0., d)); }`,
      }),
    );
    this.starField.frustumCulled = false;
    this.scene.add(this.starField);
  }

  /* The black holes to draw: [{ p: galactic position, rs: Schwarzschild radius }] in scene
     units. Up to three. */
  setHoles(list: readonly Hole[]): void {
    this.holes = list.slice(0, 3);
  }
  // The exact lensing (one hole, close in) and the illustrative disk round it.
  setExact(ok: boolean): void {
    this.exactOK = ok;
  }
  setDisk(on: boolean): void {
    this.exact.uniforms.uDisk.value = on ? 1 : 0;
  }
  private exactPaths(r0: number): void {
    const T = lightPaths(r0, 512, 160);
    const data = new Uint16Array(T.nPsi * T.nPhi * 2);
    for (let i = 0; i < T.nPsi; i++) {
      for (let j = 0; j < T.nPhi; j++) {
        const k = (i * T.nPhi + j) * 2;
        data[k] = THREE.DataUtils.toHalfFloat(T.u[i * T.nPhi + j]);
        data[k + 1] = THREE.DataUtils.toHalfFloat(T.end[i]);
      }
    }
    const u = this.exact.uniforms;
    if (!this.lut) {
      this.lut = new THREE.DataTexture(data, T.nPhi, T.nPsi, THREE.RGFormat, THREE.HalfFloatType);
      this.lut.minFilter = this.lut.magFilter = THREE.LinearFilter;
      u.uLut.value = this.lut;
    } else (this.lut.image as { data: Uint16Array }).data = data;
    this.lut.needsUpdate = true;
    u.uR0.value = r0;
    u.uPsiC.value = T.psiC;
    u.uT0.value = T.t0;
    u.uT1.value = T.t1;
    u.uN.value.set(T.nPhi, T.nPsi);
    this.lutR0 = r0;
  }
  private exactFrame(): boolean {
    const h = this.holes.length === 1 && this.exactOK ? this.holes[0] : null;
    const hole = h && toThree(h.p, new THREE.Vector3());
    const r0 = h && hole ? hole.distanceTo(this.camera.position) / h.rs : 0;
    const on = h !== null && r0 > 2.5 && r0 < 4000 && this.pixels(h.p, SHADOW * h.rs) > 4;
    this.exact.enabled = on;
    if (!on || !hole) return false;
    if (!this.lutR0 || Math.abs(r0 / this.lutR0 - 1) > 0.004) this.exactPaths(r0);
    if (!this.cubeCam) {
      this.cubeRT = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType });
      this.cubeCam = new THREE.CubeCamera(1e-6, 1e9, this.cubeRT);
      this.exact.uniforms.uCube.value = this.cubeRT.texture;
    }
    if (!this.cubeCam) return false;
    this.cubeCam.position.copy(this.camera.position);
    this.cubeCam.update(this.renderer, this.scene);
    const u = this.exact.uniforms;
    const ty = Math.tan((this.camera.fov * Math.PI) / 360);
    u.uTan.value.set(ty * this.camera.aspect, ty);
    u.uCamWorld.value.copy(this.camera.matrixWorld);
    u.uViewProj.value.multiplyMatrices(
      this.camera.projectionMatrix,
      this.camera.matrixWorldInverse,
    );
    u.uCam.value.copy(this.camera.position);
    u.uHole.value.copy(hole);
    return true;
  }
  setGlow(g: number): void {
    this.lens.uniforms.uGlow.value = g;
    this.exact.uniforms.uGlow.value = g;
  }

  // Neutron stars in a merger: small, glowing balls (they are not black holes).
  setNeutronStars(n: number): void {
    const g = new THREE.BufferGeometry();
    this.nsPos = new THREE.BufferAttribute(new Float32Array(n * 3).fill(NaN), 3).setUsage(
      THREE.DynamicDrawUsage,
    );
    g.setAttribute("position", this.nsPos);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
    this.ns = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uScale: { value: this.px } },
        vertexShader: `uniform float uScale; void main(){ gl_PointSize = 26. * uScale; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        if (position.x != position.x) gl_Position = vec4(2., 2., 2., 1.); }`,
        fragmentShader: `void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
        float core = smoothstep(.35, 0., d), halo = pow(1. - d, 2.5);
        gl_FragColor = vec4(vec3(.65, .85, 1.) * (core * 2.5 + halo * .8), core + halo * .6); }`,
      }),
    );
    this.ns.frustumCulled = false;
    this.scene.add(this.ns);
  }
  placeNeutronStar(k: number, p: readonly number[] | null): void {
    if (!this.nsPos) return;
    const array = this.nsPos.array as Float32Array;
    if (p) toThree(p, this.spare).toArray(array, k * 3);
    else array.fill(Number.NaN, k * 3, k * 3 + 3);
    this.nsPos.needsUpdate = true;
  }

  // Rings in the plane round the hole: radii in scene units, colour, opacity.
  setRings(radii: readonly number[], color = 0x1b3a5c, opacity = 0.3): void {
    if (this.rings) this.scene.remove(this.rings);
    const pts: THREE.Vector3[] = [];
    for (const r of radii) {
      for (let k = 0; k < 256; k++) {
        const a = (k / 256) * Math.PI * 2,
          b = ((k + 1) / 256) * Math.PI * 2;
        pts.push(
          new THREE.Vector3(r * Math.cos(a), 0, r * Math.sin(a)),
          new THREE.Vector3(r * Math.cos(b), 0, r * Math.sin(b)),
        );
      }
    }
    this.rings = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
    );
    this.scene.add(this.rings);
  }
  showRings(v: boolean): void {
    if (this.rings) this.rings.visible = v;
  }
  showOrbits(v: boolean): void {
    if (this.orbitGroup) this.orbitGroup.visible = v;
  }

  // Trails behind the two merging black holes (n points each), in km.
  setTrails(n: number, colors: readonly string[]): void {
    this.trails = colors.map((c) => {
      const g = new THREE.BufferGeometry();
      const pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(
        THREE.DynamicDrawUsage,
      );
      const a = new Float32Array(n);
      for (let k = 0; k < n; k++) a[k] = k / (n - 1);
      g.setAttribute("position", pos);
      g.setAttribute("aA", new THREE.BufferAttribute(a, 1));
      const line = new THREE.Line(
        g,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: { uC: { value: new THREE.Color(c) } },
          vertexShader: `attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
          fragmentShader: `uniform vec3 uC; varying float vA; void main(){ gl_FragColor = vec4(uC, vA * vA * .9); }`,
        }),
      );
      line.frustumCulled = false;
      this.scene.add(line);
      return { line, pos, n, filled: 0 };
    });
  }
  // Add the current positions (galactic km) to the trails; reset clears them.
  pushTrails(ps: readonly (readonly number[] | null)[], reset = false): void {
    for (let j = 0; j < this.trails.length; j++) {
      const t = this.trails[j];
      const a = t.pos.array as Float32Array;
      const p = ps[j];
      if (reset || !p) {
        t.filled = 0;
        a.fill(0);
      }
      if (!p) continue;
      a.copyWithin(0, 3);
      a[(t.n - 1) * 3] = p[0];
      a[(t.n - 1) * 3 + 1] = p[2];
      a[(t.n - 1) * 3 + 2] = -p[1];
      t.filled = Math.min(t.n, t.filled + 1);
      // Points not filled yet sit on the first real one, so no line runs from the origin.
      for (let k = 0; k < t.n - t.filled; k++)
        a.copyWithin(k * 3, (t.n - t.filled) * 3, (t.n - t.filled) * 3 + 3);
      t.pos.needsUpdate = true;
    }
  }
  showTrails(v: boolean): void {
    for (const t of this.trails) t.line.visible = v;
  }

  /* Space as a grid in the orbital plane, with the waves running out through it. radius (km).
     The shader works out the wave at each point from the time left to the merger when the wave
     set out from the middle (light speed), so it is the same chirp as the sound. */
  setRipples(radius: number): void {
    if (this.ripple) {
      this.scene.remove(this.ripple);
      this.ripple.geometry.dispose();
    }
    // Grid lines (not a triangle mesh, whose diagonals would clutter it), finely divided so they
    // can bend with the waves.
    const lines = 72,
      seg = 360,
      pts = new Float32Array(lines * 2 * seg * 2 * 3);
    let o = 0;
    for (let i = 0; i < lines; i++) {
      const c = -radius + (2 * radius * i) / (lines - 1);
      for (let j = 0; j < seg; j++) {
        const a = -radius + (2 * radius * j) / seg,
          b = -radius + (2 * radius * (j + 1)) / seg;
        pts.set([a, 0, c, b, 0, c, c, 0, a, c, 0, b], o);
        o += 12;
      }
    }
    const g = new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.BufferAttribute(pts, 3),
    );
    this.ripple = new THREE.LineSegments(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTau: { value: 1 },
          uMc: { value: 30 },
          uTisco: { value: 0.01 },
          uFring: { value: 250 },
          uTring: { value: 0.004 },
          uHeight: { value: 1 },
          uR: { value: radius },
          uM1: { value: 30 },
          uM2: { value: 30 },
          uP1: { value: new THREE.Vector3() },
          uP2: { value: new THREE.Vector3() },
          uPhiRef: { value: 0 },
          uWell: { value: 1 },
        },
        vertexShader: `uniform float uTau; uniform float uMc; uniform float uTisco; uniform float uFring; uniform float uTring; uniform float uHeight;
        uniform float uR; uniform float uM1; uniform float uM2; uniform vec3 uP1; uniform vec3 uP2; uniform float uPhiRef; uniform float uWell; varying float vA;
        const float GS = ${G_S.toExponential(8)}; const float C = 299792.458; const float PI = 3.14159265;
        // Orbital phase tau seconds before the merger (Newtonian chirp), relative to now.
        float phase(float tau){ return -pow(max(tau, 1e-9) / (5. * GS * uMc), 0.625); }
        float freq(float tau){ return pow(5. / 256. / max(tau, 1e-9), .375) * pow(uMc * GS, -.625) / PI; }
        void main(){
          vec3 p = position;
          float r = length(p.xz), az = atan(-p.z, p.x);
          // The wave passing here left the middle r / c seconds ago.
          float tau = uTau + r / C, now = max(uTau, uTisco);
          float h;
          if (tau > uTisco) {
            float f = freq(tau), fi = freq(uTisco);
            h = pow(f / fi, .6667) * cos(2. * (phase(tau) - phase(now) + uPhiRef - az));
          } else {
            // After the merger: the ringing, dying away.
            float s = uTisco - tau;
            h = exp(-s / uTring) * cos(2. * (phase(uTisco) - phase(now) + uPhiRef - az) - 2. * PI * uFring * s);
          }
          h *= uHeight / (1. + r / (0.06 * uR));
          // The dents of the masses themselves (an illustration of curved space, not to scale).
          float w = -uWell * (uM1 / (length(p - vec3(uP1.x, 0., uP1.z)) + 0.06 * uR) + uM2 / (length(p - vec3(uP2.x, 0., uP2.z)) + 0.06 * uR));
          p.y += h + w;
          vA = (1. - smoothstep(.25, .95, r / uR)) * (.09 + .5 * abs(h) / max(uHeight, 1e-6));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        }`,
        fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(vec3(.2, .55, 1.), vA); }`,
      }),
    );
    this.ripple.frustumCulled = false;
    this.scene.add(this.ripple);
  }
  showRipples(v: boolean): void {
    if (this.ripple) this.ripple.visible = v;
  }

  frame(now: number): void {
    // Where each black hole is on screen (device pixels), how strongly it bends light there
    // (the Einstein angle squared, in pixels squared) and how big its shadow is.
    const size = this.composer.renderTarget1
      ? new THREE.Vector2(this.composer.renderTarget1.width, this.composer.renderTarget1.height)
      : new THREE.Vector2((this.width ?? 0) * this.px, (this.height ?? 0) * this.px);
    const u = this.lens.uniforms;
    u.uRes.value.copy(size);
    const f = size.y / 2 / Math.tan((this.camera.fov * Math.PI) / 360);
    let n = 0;
    this.camera.updateMatrixWorld();
    for (const h of this.holes) {
      const w = toThree(h.p, this.ndc);
      const D = w.distanceTo(this.camera.position);
      w.project(this.camera);
      if (w.z > 1 || D <= h.rs * 1.5) continue;
      const shadow = Math.tan(Math.asin(Math.min(0.999, (SHADOW * h.rs) / D))) * f;
      if (shadow < 0.15) continue;
      u.uL.value[n].set(
        (w.x * 0.5 + 0.5) * size.x,
        (w.y * 0.5 + 0.5) * size.y,
        ((2 * h.rs) / D) * f * f,
        shadow,
      );
      n++;
    }
    u.uN.value = n;
    // Close in, the exact paths take over from the formula.
    if (this.exactFrame()) u.uN.value = 0;
    super.frame(now);
  }
}
