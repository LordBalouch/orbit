/* ORBIT level 4: the galaxies in 3D. Units: megaparsec. Frame: galactic, like level 3 (the
   Milky Way's plane is horizontal, x towards its centre), with the Sun at the origin.

   The camera, controls, flights, picking and markers are level 2's (SolScene). New here: the
   galaxies as glowing discs of their real size (where it is known), a sketch of the Milky Way,
   and the sphere that shows how far light has travelled in the time chosen. */

import * as THREE from "three";
import { SolScene, toThree } from "../solar-system/scene.ts";

interface Cloud {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
  visible: THREE.BufferAttribute;
}

const GALAXY_VERTEX_SHADER = `attribute float aR; attribute vec3 aColor; attribute float aMin; attribute float aAge; attribute float aVis;
  uniform float uScale; uniform float uFocal; uniform float uDim; uniform float uAge; varying vec3 vC; varying float vA; varying float vSoft;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.);
    gl_Position = projectionMatrix * mv;
    float d = max(length(mv.xyz), 1e-6);
    // Real size when it is known and big enough to see, otherwise a small dot.
    float px = max(aMin, 2. * aR / d * uFocal);
    gl_PointSize = min(px, 600.) * uScale;
    // A big disc spreads its light: fainter per pixel, so near galaxies do not white out.
    float spread = clamp(aMin / px, 0.08, 1.);
    // Light that set out longer ago than the time chosen has not reached the sphere's inside
    // yet: those galaxies are shown faint.
    float lit = aAge <= uAge ? 1. : 0.12;
    vA = mix(0.05, 1., aVis) * uDim * lit * (0.35 + 0.65 * spread);
    vSoft = px > aMin * 1.5 ? 1. : 0.;
    vC = aColor;
  }`;
const GALAXY_FRAGMENT_SHADER = `varying vec3 vC; varying float vA; varying float vSoft;
  void main(){ vec2 q = gl_PointCoord - .5; float d = length(q) * 2.; if (d > 1.) discard;
    float core = vSoft > .5 ? exp(-d * d * 5.) : smoothstep(1., 0., d);
    gl_FragColor = vec4(vC * (.5 + core), vA * core); }`;

const MILKY_WAY_FRAGMENT_SHADER = `uniform float uA; varying vec2 vP;
  void main(){ float r = length(vP); if (r > 1.) discard; float a = atan(vP.y, vP.x);
    // Two main arms on a logarithmic spiral, a bar and a bulge.
    float arm = pow(.5 + .5 * cos(2. * (a - log(r + .03) / .22)), 6.);
    float bar = exp(-pow(vP.x * cos(.5) + vP.y * sin(.5), 2.) / .02 - pow(-vP.x * sin(.5) + vP.y * cos(.5), 2.) / .002);
    float disc = exp(-r * 3.2);
    float glow = disc * (.25 + arm * .9) + bar * .9 + exp(-r * r / .004) * 1.6;
    vec3 c = mix(vec3(1., .82, .6), vec3(.62, .75, 1.), smoothstep(.1, .7, r));
    gl_FragColor = vec4(pow(c, vec3(2.2)) * glow, glow * uA * smoothstep(1., .85, r)); }`;

const COLLISION_VERTEX_SHADER = `attribute float aKind; uniform float uScale; uniform float uA; varying vec3 vC; varying float vA;
  void main(){
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    bool sun = aKind > 1.5;
    gl_PointSize = (sun ? 7. : 2.2) * uScale;
    vC = sun ? vec3(1., .85, .3) : aKind > .5 ? vec3(1., .62, .3) : vec3(.45, .65, 1.);
    vA = sun ? 1. : uA;
  }`;

export class GalaxyScene extends SolScene {
  private readonly clouds: Record<string, Cloud> = {};
  private milkyWay?: THREE.ShaderMaterial;
  private light?: THREE.Mesh;
  private arrows?: THREE.LineSegments;
  private collision?: {
    points: THREE.Points;
    position: THREE.BufferAttribute;
    material: THREE.ShaderMaterial;
  };

  constructor(canvas: HTMLElement, options: { still?: boolean } = {}) {
    super(canvas, options);
    this.camera.far = 5e4;
    this.camera.fov = 50;
    this.camera.updateProjectionMatrix();
    this.controls.maxDistance = 6000;
    this.bloom.strength = 0.25;
  }

  // No stars, Sun or ecliptic from level 2 out here.
  addStars(): void {}
  addSun(): void {}
  addEcliptic(): void {}

  /** Rings in the plane of the Milky Way (radii in Mpc). */
  setGrid(radii: readonly number[]): void {
    if (this.grid) this.scene.remove(this.grid);
    const points: THREE.Vector3[] = [];
    for (const r of radii) {
      for (let k = 0; k < 256; k++) {
        const a = (k / 256) * Math.PI * 2;
        const b = ((k + 1) / 256) * Math.PI * 2;
        points.push(
          new THREE.Vector3(r * Math.cos(a), 0, r * Math.sin(a)),
          new THREE.Vector3(r * Math.cos(b), 0, r * Math.sin(b)),
        );
      }
    }
    const material = new THREE.LineBasicMaterial({
      color: 0x1b3a5c,
      transparent: true,
      opacity: 0.3,
    });
    this.grid = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), material);
    this.scene.add(this.grid);
  }

  /** A set of galaxies. positions: 3n galactic Mpc; radius: n (Mpc, half the diameter; 0 when
      not known); colors: 3n linear RGB; minPx: n (smallest size on screen); age: n (how long
      their light has travelled, Myr). */
  setGalaxies(
    key: string,
    n: number,
    positions: Float32Array,
    radius: Float32Array,
    colors: Float32Array,
    minPx: Float32Array,
    age: Float32Array,
  ): void {
    const geometry = new THREE.BufferGeometry();
    const three = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      three[i * 3] = positions[i * 3];
      three[i * 3 + 1] = positions[i * 3 + 2];
      three[i * 3 + 2] = -positions[i * 3 + 1];
    }
    geometry.setAttribute("position", new THREE.BufferAttribute(three, 3));
    geometry.setAttribute("aR", new THREE.BufferAttribute(radius, 1));
    geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute("aMin", new THREE.BufferAttribute(minPx, 1));
    geometry.setAttribute("aAge", new THREE.BufferAttribute(age, 1));
    const visible = new THREE.BufferAttribute(new Float32Array(n).fill(1), 1);
    geometry.setAttribute("aVis", visible);
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uScale: { value: this.px },
        uFocal: { value: 500 },
        uDim: { value: 1 },
        uAge: { value: 1e9 },
      },
      vertexShader: GALAXY_VERTEX_SHADER,
      fragmentShader: GALAXY_FRAGMENT_SHADER,
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    this.scene.add(points);
    this.clouds[key] = { points, material, visible };
  }

  setGalaxyVisible(key: string, visible: Float32Array): void {
    const cloud = this.clouds[key];
    (cloud.visible.array as Float32Array).set(visible);
    cloud.visible.needsUpdate = true;
  }

  /** New colours for a set of galaxies (3n linear RGB). */
  setGalaxyColors(key: string, colors: Float32Array): void {
    const attribute = this.clouds[key]?.points.geometry.getAttribute("aColor");
    if (!attribute) return;
    (attribute.array as Float32Array).set(colors);
    attribute.needsUpdate = true;
  }

  setGalaxyDim(key: string, dim: number): void {
    const cloud = this.clouds[key];
    cloud.material.uniforms.uDim.value = dim;
    cloud.points.visible = dim > 0;
  }

  /** Draw a set of galaxies together towards a centre (galactic Mpc) by the scale factor a, the
      galaxies keeping their size («Spol utvidelsen»). */
  setExpansion(key: string, a: number, centre: readonly [number, number, number]): void {
    const points = this.clouds[key]?.points;
    if (!points) return;
    points.scale.setScalar(a);
    toThree(centre, points.position).multiplyScalar(1 - a);
  }

  /** The time chosen (Myr): galaxies whose light is older are dimmed. */
  setAge(myr: number): void {
    for (const cloud of Object.values(this.clouds)) cloud.material.uniforms.uAge.value = myr;
  }

  /** A sketch of the Milky Way seen from outside (not data: arms, bar and bulge are drawn to
      look like a barred spiral of the right size). centre: galactic Mpc; radius: Mpc. */
  setMilkyWay(centre: readonly [number, number, number], radius: number): void {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { uA: { value: 1 } },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: MILKY_WAY_FRAGMENT_SHADER,
    });
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(2 * radius, 2 * radius), material);
    disc.rotation.x = -Math.PI / 2;
    toThree(centre, disc.position);
    // Turned so that the Sun (at the origin) lies between two arms, roughly as it does.
    disc.rotation.z = 0.3;
    this.scene.add(disc);
    this.milkyWay = material;
  }

  setMilkyWayAlpha(alpha: number): void {
    if (this.milkyWay) this.milkyWay.uniforms.uA.value = alpha;
  }

  /** The sphere light has filled in the time chosen (radius in Mpc, 0 to hide). */
  setLightSphere(r: number): void {
    if (!this.light) {
      const material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.);
          vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1. - abs(dot(normalize(vN), vV)), 3.);
          gl_FragColor = vec4(vec3(.98, .85, .45) * f * .6, f * .22); }`,
      });
      this.light = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), material);
      this.light.frustumCulled = false;
      this.scene.add(this.light);
    }
    this.light.visible = r > 0;
    this.light.scale.setScalar(Math.max(r, 1e-9));
  }

  /** Straight lines, two points each: positions 6n galactic Mpc, colours 6n linear RGB. */
  setArrows(positions: Float32Array, colors: Float32Array): void {
    if (this.arrows) {
      this.scene.remove(this.arrows);
      this.arrows.geometry.dispose();
    }
    const three = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i += 3) {
      three[i] = positions[i];
      three[i + 1] = positions[i + 2];
      three[i + 2] = -positions[i + 1];
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(three, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const material = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.arrows = new THREE.LineSegments(geometry, material);
    this.arrows.frustumCulled = false;
    this.arrows.visible = false;
    this.scene.add(this.arrows);
  }

  showArrows(on: boolean): void {
    if (this.arrows) this.arrows.visible = on;
  }

  get hasCollision(): boolean {
    return Boolean(this.collision);
  }

  /** The Milky Way and Andromeda colliding (collision.ts): n stars, who[i] 0 for the Milky Way,
      1 for Andromeda; star 0 is the Sun. */
  setCollision(n: number, who: Uint8Array): void {
    if (this.collision) {
      this.scene.remove(this.collision.points);
      this.collision.points.geometry.dispose();
    }
    const geometry = new THREE.BufferGeometry();
    const position = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    position.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("position", position);
    const kind = new Float32Array(n);
    for (let i = 0; i < n; i++) kind[i] = i === 0 ? 2 : who[i];
    geometry.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: this.px }, uA: { value: 0.5 } },
      vertexShader: COLLISION_VERTEX_SHADER,
      fragmentShader: `varying vec3 vC; varying float vA;
        void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
          gl_FragColor = vec4(vC, vA * smoothstep(1., .2, d)); }`,
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    points.visible = false;
    this.scene.add(points);
    this.collision = { points, position, material };
  }

  /** Star positions in galactic kpc. */
  updateCollision(p: Float32Array): void {
    if (!this.collision) return;
    const a = this.collision.position.array as Float32Array;
    for (let i = 0; i < a.length; i += 3) {
      a[i] = p[i] / 1000;
      a[i + 1] = p[i + 2] / 1000;
      a[i + 2] = -p[i + 1] / 1000;
    }
    this.collision.position.needsUpdate = true;
  }

  showCollision(on: boolean): void {
    if (this.collision) this.collision.points.visible = on;
  }

  frame(now: number): void {
    const focal = (this.height ?? 0) / 2 / Math.tan((this.camera.fov * Math.PI) / 360);
    // Seen from afar, thousands of stars fall on a few pixels: each is fainter then.
    if (this.collision?.points.visible) {
      this.collision.material.uniforms.uA.value = Math.min(
        0.5,
        0.05 / this.camera.position.distanceTo(this.controls.target),
      );
    }
    for (const cloud of Object.values(this.clouds)) cloud.material.uniforms.uFocal.value = focal;
    super.frame(now);
  }
}
