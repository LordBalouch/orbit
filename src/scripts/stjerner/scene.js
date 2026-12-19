/* ORBIT level 3: the stars in 3D. Units: parsec. Frame: galactic, with the plane of the Milky
   Way as the horizontal plane (galactic x, y, z -> three.js x, z, -y): x points to the centre of
   the Milky Way, y the way the Sun moves round it.

   The camera, controls, flights, picking and markers are level 2's (SolScene); what is new is
   the star field. Each star carries its position at Gaia's epoch (2016.0) and its velocity, and
   the vertex shader moves it to the year shown and works out how bright it looks from where the
   camera is. */

import * as THREE from "three";
import { SolScene, toThree } from "../sol/scene.js";

export { toThree };
export const KMS_PC_YR = 1.0227121650537077e-6; // 1 km/s in parsecs per year

export class StarScene extends SolScene {
  constructor(canvas, opts) {
    super(canvas, opts);
    this.camera.far = 3e5;
    this.camera.fov = 50;
    this.camera.updateProjectionMatrix();
    this.controls.maxDistance = 60000;
    this.bloom.strength = 0.35;
  }

  // Level 2's decorations are not wanted here: the stars are the real thing.
  _stars() {}
  _sun() {}

  // Rings in the plane of the Milky Way, at round distances in light years (radii in parsecs).
  _ecliptic() {}
  setGrid(radii) {
    if (this.grid) this.scene.remove(this.grid);
    const pts = [];
    for (const r of radii) {
      for (let k = 0; k < 256; k++) {
        const a = (k / 256) * Math.PI * 2, b = ((k + 1) / 256) * Math.PI * 2;
        pts.push(new THREE.Vector3(r * Math.cos(a), 0, r * Math.sin(a)), new THREE.Vector3(r * Math.cos(b), 0, r * Math.sin(b)));
      }
    }
    // A line towards the centre of the Milky Way.
    pts.push(new THREE.Vector3(0, 0, 0), new THREE.Vector3(radii[radii.length - 1] * 1.15, 0, 0));
    this.grid = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x1b3a5c, transparent: true, opacity: 0.32 }));
    this.scene.add(this.grid);
  }

  /* The stars. pos: 3n galactic parsecs at the epoch; vel: 3n km/s; mg: n absolute magnitudes
     (G band); colors: 3n linear RGB. */
  setStars(n, pos, vel, mg, colors) {
    const g = new THREE.BufferGeometry();
    const p3 = new Float32Array(n * 3), v3 = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p3[i * 3] = pos[i * 3]; p3[i * 3 + 1] = pos[i * 3 + 2]; p3[i * 3 + 2] = -pos[i * 3 + 1];
      v3[i * 3] = vel[i * 3] * KMS_PC_YR; v3[i * 3 + 1] = vel[i * 3 + 2] * KMS_PC_YR; v3[i * 3 + 2] = -vel[i * 3 + 1] * KMS_PC_YR;
    }
    g.setAttribute("position", new THREE.BufferAttribute(p3, 3));
    g.setAttribute("aVel", new THREE.BufferAttribute(v3, 3));
    g.setAttribute("aMg", new THREE.BufferAttribute(mg, 1));
    this.starCol = new THREE.BufferAttribute(colors, 3);
    this.starVis = new THREE.BufferAttribute(new Float32Array(n).fill(1), 1);
    this.starSize = new THREE.BufferAttribute(new Float32Array(n).fill(1), 1);
    g.setAttribute("aColor", this.starCol);
    g.setAttribute("aVis", this.starVis);
    g.setAttribute("aOn", this.starSize);
    this.starMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uLim: { value: 12 }, uScale: { value: this.px }, uDim: { value: 1 }, uFloor: { value: 0.05 }, uPow: { value: 0.2 } },
      vertexShader: `attribute vec3 aVel; attribute float aMg; attribute vec3 aColor; attribute float aVis; attribute float aOn;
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
        }`,
      fragmentShader: `varying vec3 vC; varying float vA;
        void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
          float core = smoothstep(.5, .0, d);
          gl_FragColor = vec4(vC * (.45 + core * 1.1), vA * core); }`,
    });
    this.starPoints = new THREE.Points(g, this.starMat);
    this.starPoints.frustumCulled = false;
    this.scene.add(this.starPoints);
  }
  setStarVisible(v) {
    this.starVis.array.set(v);
    this.starVis.needsUpdate = true;
  }
  // 0 hides a star's own point (the selected star is drawn as a marker instead).
  setStarOn(i, on) {
    this.starSize.array[i] = on ? 1 : 0;
    this.starSize.needsUpdate = true;
  }
  setStarsOn(list, on) {
    for (const i of list) this.starSize.array[i] = on ? 1 : 0;
    this.starSize.needsUpdate = true;
  }
  // How visible the faintest stars are: more when a filter has picked out a few.
  setStarFloor(f) {
    this.floor = f;
    this.starMat.uniforms.uFloor.value = f;
  }

  /* The sky seen from a star: the camera sits there and turns on the spot (dragging moves the
     sky with the pointer, the wheel changes the field of view), the stars are as bright as they
     look to the eye, and the constellations are lines between real stars. */
  setSky(on) {
    this.skyLim = on ? 6.5 : null;
    const c = this.controls;
    c.enableZoom = !on;
    c.enablePan = !on;
    this.fly = null;
    this.setFov(on ? 70 : 50);
    if (this.grid) this.grid.visible = !on;
    if (this.radio) this.radio.visible = !on && !!this.radioOn;
    if (this.skyLines) this.skyLines.visible = on && this.skyLinesOn !== false;
    if (!on) this.starMat.uniforms.uFloor.value = this.floor ?? 0.05;
  }
  setFov(f) {
    this.camera.fov = Math.max(10, Math.min(100, f));
    this.camera.updateProjectionMatrix();
    // Dragging the full height of the screen turns the view by the field of view.
    this.controls.rotateSpeed = this.skyLim != null ? -this.camera.fov / 360 : 0.5;
  }
  setSkyLines(count) {
    const g = new THREE.BufferGeometry();
    this.skyPos = new THREE.BufferAttribute(new Float32Array(count * 6), 3);
    this.skyPos.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", this.skyPos);
    this.skyLines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x3f6fa6, transparent: true, opacity: 0.6, depthTest: false, depthWrite: false }));
    this.skyLines.frustumCulled = false;
    this.skyLines.visible = false;
    this.scene.add(this.skyLines);
  }
  showSkyLines(on) {
    this.skyLinesOn = on;
    if (this.skyLines) this.skyLines.visible = on && this.skyLim != null;
  }
  setStarDim(d) {
    this.starMat.uniforms.uDim.value = d;
  }
  // Years since Gaia's epoch (2016.0).
  setTime(years) {
    if (this.starMat) this.starMat.uniforms.uT.value = years;
  }

  /* The radio bubble: a shell round the Sun as far as our first television has travelled, and
     the messages sent to other stars: the part of the way they have come is bright, the rest
     faint, with a point at the front. */
  setRadio(count) {
    const g = new THREE.Group();
    this.bubbleMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(0x2dd4bf) } },
      vertexShader: `varying vec3 vN; varying vec3 vV;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uColor; varying vec3 vN; varying vec3 vV;
        void main(){ float r = 1. - abs(dot(vN, vV)); gl_FragColor = vec4(uColor, .012 + pow(r, 5.) * .22); }`,
    });
    this.bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), this.bubbleMat);
    g.add(this.bubble);
    this.beamPos = new THREE.BufferAttribute(new Float32Array(count * 12), 3).setUsage(THREE.DynamicDrawUsage);
    const bc = new Float32Array(count * 12);
    const on = [0.5, 0.38, 0.12], off = [0.09, 0.07, 0.03];
    for (let k = 0; k < count; k++) bc.set([...on, ...on, ...off, ...off], k * 12);
    const bg = new THREE.BufferGeometry();
    bg.setAttribute("position", this.beamPos);
    bg.setAttribute("color", new THREE.BufferAttribute(bc, 3));
    const beams = new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    beams.frustumCulled = false;
    g.add(beams);
    this.frontPos = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const fg = new THREE.BufferGeometry();
    fg.setAttribute("position", this.frontPos);
    const fronts = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xd9b95a, size: 4 * this.px, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    fronts.frustumCulled = false;
    g.add(fronts);
    g.visible = false;
    this.radio = g;
    this.scene.add(g);
  }
  showRadio(on) {
    this.radioOn = on;
    if (this.radio) this.radio.visible = on && this.skyLim == null;
  }
  // r: the bubble's radius in parsecs; beams: for each message [front, target] (galactic), the
  // front null when it has arrived (the point then sits on the star).
  updateRadio(r, beams) {
    this.bubble.visible = r > 0;
    this.bubble.scale.setScalar(Math.max(r, 1e-6));
    const a = this.beamPos.array, f = this.frontPos.array;
    beams.forEach(([front, to], k) => {
      const m = front || to;
      a.set([0, 0, 0, m[0], m[2], -m[1], m[0], m[2], -m[1], to[0], to[2], -to[1]], k * 12);
      f.set([m[0], m[2], -m[1]], k * 3);
    });
    this.beamPos.needsUpdate = true;
    this.frontPos.needsUpdate = true;
  }

  frame(now) {
    // The faintest star that glows: like an eye that adapts, it goes deeper the farther out the
    // camera is (about magnitude 3.5 at one parsec from what you look at, 13 at 250).
    if (this.starMat && this.skyLim != null) {
      this.starMat.uniforms.uLim.value = this.skyLim;
      this.starMat.uniforms.uFloor.value = 0;
      this.starMat.uniforms.uPow.value = 0.25;
    } else if (this.starMat) {
      this.starMat.uniforms.uPow.value = 0.2;
      const d = this.camera.position.distanceTo(this.controls.target);
      this.starMat.uniforms.uLim.value = 3.5 + 4 * Math.log10(Math.max(0.3, d));
    }
    if (this.skyPos) this.skyPos.needsUpdate = true;
    super.frame(now);
  }
}
