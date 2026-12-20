/* ORBIT level 3: the stars in 3D. Units: parsec. Frame: galactic, with the plane of the Milky
   Way as the horizontal plane (galactic x, y, z -> three.js x, z, -y): x points to the centre of
   the Milky Way, y the way the Sun moves round it.

   The camera, controls, flights, picking and markers are level 2's (SolScene); what is new is
   the star field. Each star carries its position at Gaia's epoch (2016.0) and its velocity, and
   the vertex shader moves it to the year shown and works out how bright it looks from where the
   camera is. */

import * as THREE from "three";
import { SolScene } from "../solar-system/scene.ts";

/** 1 km/s in parsecs per year. */
export const KMS_PC_YR = 1.0227121650537078e-6;

const STAR_VERTEX_SHADER = `attribute vec3 aVel; attribute float aMg; attribute vec3 aColor; attribute float aVis; attribute float aOn;
  uniform float uT; uniform float uLim; uniform float uScale; uniform float uDim; uniform float uFloor; uniform float uPow; varying vec3 vC; varying float vA;
  void main(){
    vec3 p = position + aVel * uT;
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mv;
    // How bright it looks from the camera: apparent magnitude, then the flux relative to
    // the current limit (1 at the limit, 100 five magnitudes brighter).
    float d = max(length(mv.xyz), 1e-4);
    float m = aMg + 5. * log(d) / log(10.) - 5.;
    float f = pow(10., -0.4 * (m - uLim));
    gl_PointSize = clamp(1.9 * pow(f, uPow), 1.1, 14.) * mix(0.7, 1., aVis) * uScale * aOn;
    // Every star stays visible as a faint dot, so the data can be seen; brighter ones glow.
    vA = clamp(uFloor + (1. - uFloor) * f, 0., 1.) * mix(0.05, 1., aVis) * uDim;
    vC = aColor;
  }`;
const STAR_FRAGMENT_SHADER = `varying vec3 vC; varying float vA;
  void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
    float core = smoothstep(.5, .0, d);
    gl_FragColor = vec4(vC * (.45 + core * 1.1), vA * core); }`;
const BUBBLE_VERTEX_SHADER = `varying vec3 vN; varying vec3 vV;
  void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const BUBBLE_FRAGMENT_SHADER = `uniform vec3 uColor; varying vec3 vN; varying vec3 vV;
  void main(){ float r = 1. - abs(dot(vN, vV)); gl_FragColor = vec4(uColor, .012 + pow(r, 5.) * .22); }`;

/** Galactic to three.js. */
const three = (p: ArrayLike<number>) => [p[0], p[2], -p[1]];

interface Radio {
  group: THREE.Group;
  bubble: THREE.Mesh;
  beams: THREE.BufferAttribute;
  fronts: THREE.BufferAttribute;
}

export class StarScene extends SolScene {
  private stars?: {
    material: THREE.ShaderMaterial;
    visible: THREE.BufferAttribute;
    on: THREE.BufferAttribute;
  };
  private floor = 0.05;
  /** The faintest magnitude shown in the sky seen from a star, or null when not in it. */
  private skyLimit: number | null = null;
  private skyLines?: THREE.LineSegments;
  /** The constellation lines, two points per line, galactic, to be filled in each frame. */
  skyPositions?: THREE.BufferAttribute;
  private skyLinesOn = true;
  private radio?: Radio;
  private radioOn = false;

  constructor(canvas: HTMLElement, options: { still?: boolean } = {}) {
    super(canvas, options);
    this.camera.far = 3e5;
    this.camera.fov = 50;
    this.camera.updateProjectionMatrix();
    this.controls.maxDistance = 60000;
    this.bloom.strength = 0.35;
  }

  // Level 2's decorations are not wanted here: the stars are the real thing.
  addStars(): void {}
  addSun(): void {}
  addEcliptic(): void {}

  /** Rings in the plane of the Milky Way (radii in parsecs), and a line towards its centre. */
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
    points.push(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3((radii[radii.length - 1] ?? 0) * 1.15, 0, 0),
    );
    this.grid = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: 0x1b3a5c, transparent: true, opacity: 0.32 }),
    );
    this.scene.add(this.grid);
  }

  /** The stars. positions: 3n galactic parsecs at the epoch; velocities: 3n km/s; magnitudes:
      n absolute magnitudes (G band); colors: 3n linear RGB. */
  setStars(
    n: number,
    positions: Float32Array,
    velocities: Float32Array,
    magnitudes: Float32Array,
    colors: Float32Array,
  ): void {
    const geometry = new THREE.BufferGeometry();
    const p3 = new Float32Array(n * 3);
    const v3 = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p3.set(three(positions.subarray(i * 3, i * 3 + 3)), i * 3);
      v3.set(
        three(velocities.subarray(i * 3, i * 3 + 3)).map((v) => v * KMS_PC_YR),
        i * 3,
      );
    }
    const visible = new THREE.BufferAttribute(new Float32Array(n).fill(1), 1);
    const on = new THREE.BufferAttribute(new Float32Array(n).fill(1), 1);
    geometry.setAttribute("position", new THREE.BufferAttribute(p3, 3));
    geometry.setAttribute("aVel", new THREE.BufferAttribute(v3, 3));
    geometry.setAttribute("aMg", new THREE.BufferAttribute(magnitudes, 1));
    geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute("aVis", visible);
    geometry.setAttribute("aOn", on);
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uT: { value: 0 },
        uLim: { value: 12 },
        uScale: { value: this.px },
        uDim: { value: 1 },
        uFloor: { value: 0.05 },
        uPow: { value: 0.2 },
      },
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    this.scene.add(points);
    this.stars = { material, visible, on };
  }

  /** Which stars pass the filters (1) or not (0): those that do not are faint. */
  setStarVisible(visible: Float32Array): void {
    if (!this.stars) return;
    this.stars.visible.array.set(visible);
    this.stars.visible.needsUpdate = true;
  }

  /** Off hides a star's own point (the selected star is drawn as a marker instead). */
  setStarOn(i: number, on: boolean): void {
    this.setStarsOn([i], on);
  }

  setStarsOn(list: Iterable<number>, on: boolean): void {
    if (!this.stars) return;
    for (const i of list) this.stars.on.array[i] = on ? 1 : 0;
    this.stars.on.needsUpdate = true;
  }

  /** How visible the faintest stars are: more when a filter has picked out a few. */
  setStarFloor(floor: number): void {
    this.floor = floor;
    if (this.stars) this.stars.material.uniforms.uFloor.value = floor;
  }

  setStarDim(dim: number): void {
    if (this.stars) this.stars.material.uniforms.uDim.value = dim;
  }

  /** Years since Gaia's epoch (2016.0). */
  setTime(years: number): void {
    if (this.stars) this.stars.material.uniforms.uT.value = years;
  }

  get inSky(): boolean {
    return this.skyLimit !== null;
  }

  /* The sky seen from a star: the camera sits there and turns on the spot (dragging moves the
     sky with the pointer, the wheel changes the field of view), the stars are as bright as they
     look to the eye, and the constellations are lines between real stars. */
  setSky(on: boolean): void {
    this.skyLimit = on ? 6.5 : null;
    this.controls.enableZoom = !on;
    this.controls.enablePan = !on;
    this.fly = null;
    this.setFov(on ? 70 : 50);
    if (this.grid) this.grid.visible = !on;
    if (this.radio) this.radio.group.visible = !on && this.radioOn;
    if (this.skyLines) this.skyLines.visible = on && this.skyLinesOn;
    if (!on && this.stars) this.stars.material.uniforms.uFloor.value = this.floor;
  }

  setFov(fov: number): void {
    this.camera.fov = Math.max(10, Math.min(100, fov));
    this.camera.updateProjectionMatrix();
    // Dragging the full height of the screen turns the view by the field of view.
    this.controls.rotateSpeed = this.inSky ? -this.camera.fov / 360 : 0.5;
  }

  setSkyLines(count: number): void {
    const geometry = new THREE.BufferGeometry();
    this.skyPositions = new THREE.BufferAttribute(new Float32Array(count * 6), 3);
    this.skyPositions.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("position", this.skyPositions);
    this.skyLines = new THREE.LineSegments(
      geometry,
      new THREE.LineBasicMaterial({
        color: 0x3f6fa6,
        transparent: true,
        opacity: 0.6,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.skyLines.frustumCulled = false;
    this.skyLines.visible = false;
    this.scene.add(this.skyLines);
  }

  showSkyLines(on: boolean): void {
    this.skyLinesOn = on;
    if (this.skyLines) this.skyLines.visible = on && this.inSky;
  }

  /** Line k of the constellations, from a to b (galactic). */
  setSkyLine(k: number, a: readonly number[], b: readonly number[]): void {
    this.skyPositions?.array.set([...three(a), ...three(b)], k * 6);
  }

  /* The radio bubble: a shell round the Sun as far as our first television has travelled, and
     the messages sent to other stars: the part of the way they have come is bright, the rest
     faint, with a point at the front. */
  setRadio(count: number): void {
    const group = new THREE.Group();
    const bubble = new THREE.Mesh(
      new THREE.SphereGeometry(1, 96, 48),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uColor: { value: new THREE.Color(0x2dd4bf) } },
        vertexShader: BUBBLE_VERTEX_SHADER,
        fragmentShader: BUBBLE_FRAGMENT_SHADER,
      }),
    );
    group.add(bubble);
    const beams = new THREE.BufferAttribute(new Float32Array(count * 12), 3).setUsage(
      THREE.DynamicDrawUsage,
    );
    const colors = new Float32Array(count * 12);
    const lit = [0.5, 0.38, 0.12];
    const dark = [0.09, 0.07, 0.03];
    for (let k = 0; k < count; k++) colors.set([...lit, ...lit, ...dark, ...dark], k * 12);
    const beamGeometry = new THREE.BufferGeometry();
    beamGeometry.setAttribute("position", beams);
    beamGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const beamLines = new THREE.LineSegments(
      beamGeometry,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    beamLines.frustumCulled = false;
    group.add(beamLines);
    const fronts = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(
      THREE.DynamicDrawUsage,
    );
    const frontGeometry = new THREE.BufferGeometry();
    frontGeometry.setAttribute("position", fronts);
    const frontPoints = new THREE.Points(
      frontGeometry,
      new THREE.PointsMaterial({
        color: 0xd9b95a,
        size: 4 * this.px,
        sizeAttenuation: false,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    frontPoints.frustumCulled = false;
    group.add(frontPoints);
    group.visible = false;
    this.radio = { group, bubble, beams, fronts };
    this.scene.add(group);
  }

  showRadio(on: boolean): void {
    this.radioOn = on;
    if (this.radio) this.radio.group.visible = on && !this.inSky;
  }

  /** radius: the bubble's radius in parsecs; beams: for each message [front, target]
      (galactic), the front null when it has arrived (the point then sits on the star). */
  updateRadio(radius: number, beams: readonly (readonly [number[] | null, number[]])[]): void {
    if (!this.radio) return;
    const { bubble, beams: lines, fronts } = this.radio;
    bubble.visible = radius > 0;
    bubble.scale.setScalar(Math.max(radius, 1e-6));
    beams.forEach(([front, to], k) => {
      const m = three(front ?? to);
      lines.array.set([0, 0, 0, ...m, ...m, ...three(to)], k * 12);
      fronts.array.set(m, k * 3);
    });
    lines.needsUpdate = true;
    fronts.needsUpdate = true;
  }

  frame(now: number): void {
    // The faintest star that glows: like an eye that adapts, it goes deeper the farther out the
    // camera is (about magnitude 3.5 at one parsec from what you look at, 13 at 250).
    if (this.stars) {
      const uniforms = this.stars.material.uniforms;
      if (this.skyLimit !== null) {
        uniforms.uLim.value = this.skyLimit;
        uniforms.uFloor.value = 0;
        uniforms.uPow.value = 0.25;
      } else {
        uniforms.uPow.value = 0.2;
        const d = this.camera.position.distanceTo(this.controls.target);
        uniforms.uLim.value = 3.5 + 4 * Math.log10(Math.max(0.3, d));
      }
    }
    if (this.skyPositions) this.skyPositions.needsUpdate = true;
    super.frame(now);
  }
}
