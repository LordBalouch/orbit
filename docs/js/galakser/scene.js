/* ORBIT level 4: the galaxies in 3D. Units: megaparsec. Frame: galactic, like level 3 (the
   Milky Way's plane is horizontal, x towards its centre), with the Sun at the origin.

   The camera, controls, flights, picking and markers are level 2's (SolScene). New here: the
   galaxies as glowing discs of their real size (where it is known), a sketch of the Milky Way,
   and the sphere that shows how far light has travelled in the time chosen. */

import * as THREE from "three";
import { SolScene, toThree } from "../sol/scene.js";

export { toThree };

export class GalaxyScene extends SolScene {
  constructor(canvas, opts) {
    super(canvas, opts);
    this.camera.far = 5e4;
    this.camera.fov = 50;
    this.camera.updateProjectionMatrix();
    this.controls.maxDistance = 6000;
    this.bloom.strength = 0.25;
    this.clouds = {};
  }

  _stars() {}
  _sun() {}
  _ecliptic() {}

  // Rings in the plane of the Milky Way (radii in Mpc), and a line towards its centre.
  setGrid(radii) {
    if (this.grid) this.scene.remove(this.grid);
    const pts = [];
    for (const r of radii) {
      for (let k = 0; k < 256; k++) {
        const a = (k / 256) * Math.PI * 2, b = ((k + 1) / 256) * Math.PI * 2;
        pts.push(new THREE.Vector3(r * Math.cos(a), 0, r * Math.sin(a)), new THREE.Vector3(r * Math.cos(b), 0, r * Math.sin(b)));
      }
    }
    this.grid = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x1b3a5c, transparent: true, opacity: 0.3 }));
    this.scene.add(this.grid);
  }

  /* A set of galaxies. pos: 3n galactic Mpc; radius: n (Mpc, half the diameter; 0 when not
     known); colors: 3n linear RGB; minPx: n (smallest size on screen); age: n (how long their
     light has travelled, Myr). */
  setGalaxies(key, n, pos, radius, colors, minPx, age) {
    const g = new THREE.BufferGeometry();
    const p3 = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p3[i * 3] = pos[i * 3]; p3[i * 3 + 1] = pos[i * 3 + 2]; p3[i * 3 + 2] = -pos[i * 3 + 1];
    }
    g.setAttribute("position", new THREE.BufferAttribute(p3, 3));
    g.setAttribute("aR", new THREE.BufferAttribute(radius, 1));
    g.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    g.setAttribute("aMin", new THREE.BufferAttribute(minPx, 1));
    g.setAttribute("aAge", new THREE.BufferAttribute(age, 1));
    const vis = new THREE.BufferAttribute(new Float32Array(n).fill(1), 1);
    g.setAttribute("aVis", vis);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: this.px }, uFocal: { value: 500 }, uDim: { value: 1 }, uAge: { value: 1e9 } },
      vertexShader: `attribute float aR; attribute vec3 aColor; attribute float aMin; attribute float aAge; attribute float aVis;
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
          // Light that set out longer ago than the time chosen has not reached the sphere's
          // inside yet: those galaxies are shown faint.
          float lit = aAge <= uAge ? 1. : 0.12;
          vA = mix(0.05, 1., aVis) * uDim * lit * (0.35 + 0.65 * spread);
          vSoft = px > aMin * 1.5 ? 1. : 0.;
          vC = aColor;
        }`,
      fragmentShader: `varying vec3 vC; varying float vA; varying float vSoft;
        void main(){ vec2 q = gl_PointCoord - .5; float d = length(q) * 2.; if (d > 1.) discard;
          float core = vSoft > .5 ? exp(-d * d * 5.) : smoothstep(1., 0., d);
          gl_FragColor = vec4(vC * (.5 + core), vA * core); }`,
    });
    const pts = new THREE.Points(g, mat);
    pts.frustumCulled = false;
    this.scene.add(pts);
    this.clouds[key] = { pts, mat, vis };
  }
  setGalaxyVisible(key, v) {
    const c = this.clouds[key];
    c.vis.array.set(v);
    c.vis.needsUpdate = true;
  }
  setGalaxyDim(key, d) {
    const c = this.clouds[key];
    c.mat.uniforms.uDim.value = d;
    c.pts.visible = d > 0;
  }
  // The time chosen (Myr): galaxies whose light is older are dimmed.
  setAge(myr) {
    for (const c of Object.values(this.clouds)) c.mat.uniforms.uAge.value = myr;
  }

  /* A sketch of the Milky Way seen from outside (not data: arms, bar and bulge are drawn to
     look like a barred spiral of the right size). centre: galactic Mpc; radius: Mpc. */
  setMilkyWay(centre, radius) {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uA: { value: 1 } },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform float uA; varying vec2 vP;
        void main(){ float r = length(vP); if (r > 1.) discard; float a = atan(vP.y, vP.x);
          // Two main arms on a logarithmic spiral, a bar and a bulge.
          float arm = pow(.5 + .5 * cos(2. * (a - log(r + .03) / .22)), 6.);
          float bar = exp(-pow(vP.x * cos(.5) + vP.y * sin(.5), 2.) / .02 - pow(-vP.x * sin(.5) + vP.y * cos(.5), 2.) / .002);
          float disc = exp(-r * 3.2);
          float glow = disc * (.25 + arm * .9) + bar * .9 + exp(-r * r / .004) * 1.6;
          vec3 c = mix(vec3(1., .82, .6), vec3(.62, .75, 1.), smoothstep(.1, .7, r));
          gl_FragColor = vec4(pow(c, vec3(2.2)) * glow, glow * uA * smoothstep(1., .85, r)); }`,
    });
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(2 * radius, 2 * radius), mat);
    disc.geometry.scale(1, 1, 1);
    disc.rotation.x = -Math.PI / 2;
    toThree(centre, disc.position);
    // Turned so that the Sun (at the origin) lies between two arms, roughly as it does.
    disc.rotation.z = 0.3;
    this.scene.add(disc);
    this.milkyWay = { disc, mat };
  }
  setMilkyWayAlpha(a) {
    if (this.milkyWay) this.milkyWay.mat.uniforms.uA.value = a;
  }

  // The sphere light has filled in the time chosen (radius in Mpc, 0 to hide).
  setLightSphere(r) {
    if (!this.light) {
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.);
          vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1. - abs(dot(normalize(vN), vV)), 3.);
          gl_FragColor = vec4(vec3(.98, .85, .45) * f * .6, f * .22); }`,
      });
      this.light = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), mat);
      this.light.frustumCulled = false;
      this.scene.add(this.light);
    }
    this.light.visible = r > 0;
    this.light.scale.setScalar(Math.max(r, 1e-9));
  }

  /* The Milky Way and Andromeda colliding (kollisjon.js): n stars, who[i] 0 for the Milky Way,
     1 for Andromeda; star 0 is the Sun. */
  setCollision(n, who) {
    if (this.collision) {
      this.scene.remove(this.collision.pts);
      this.collision.pts.geometry.dispose();
    }
    const g = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    pos.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", pos);
    const kind = new Float32Array(n);
    for (let i = 0; i < n; i++) kind[i] = i === 0 ? 2 : who[i];
    g.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: this.px }, uA: { value: 0.5 } },
      vertexShader: `attribute float aKind; uniform float uScale; uniform float uA; varying vec3 vC; varying float vA;
        void main(){
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          bool sun = aKind > 1.5;
          gl_PointSize = (sun ? 7. : 2.2) * uScale;
          vC = sun ? vec3(1., .85, .3) : aKind > .5 ? vec3(1., .62, .3) : vec3(.45, .65, 1.);
          vA = sun ? 1. : uA;
        }`,
      fragmentShader: `varying vec3 vC; varying float vA;
        void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
          gl_FragColor = vec4(vC, vA * smoothstep(1., .2, d)); }`,
    });
    const pts = new THREE.Points(g, mat);
    pts.frustumCulled = false;
    pts.visible = false;
    this.scene.add(pts);
    this.collision = { pts, pos, mat };
  }
  // Star positions in galactic kpc.
  updateCollision(p) {
    const a = this.collision.pos.array;
    for (let i = 0; i < a.length; i += 3) {
      a[i] = p[i] / 1000;
      a[i + 1] = p[i + 2] / 1000;
      a[i + 2] = -p[i + 1] / 1000;
    }
    this.collision.pos.needsUpdate = true;
  }
  showCollision(on) {
    if (this.collision) this.collision.pts.visible = on;
  }

  frame(now) {
    const f = (this.height / 2) / Math.tan((this.camera.fov * Math.PI) / 360);
    // Seen from afar, thousands of stars fall on a few pixels: each is fainter then.
    if (this.collision?.pts.visible) this.collision.mat.uniforms.uA.value = Math.min(0.5, 0.05 / this.camera.position.distanceTo(this.controls.target));
    for (const c of Object.values(this.clouds)) c.mat.uniforms.uFocal.value = f;
    super.frame(now);
  }
}
