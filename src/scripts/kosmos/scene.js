/* ORBIT levels 5 and 6: the clusters and the observable universe in 3D. Units: megaparsec,
   galactic frame with the Sun at the origin, like level 4, whose scene this extends (camera,
   flights, picking, markers, glowing points, the light sphere).

   New here: lines that tie the clusters of a supercluster to its centre, the edge of the
   observable universe, and the cosmic microwave background as a shell at the distance its light
   comes from, painted with the WMAP map. */

import * as THREE from "three";
import { GalaxyScene } from "../galakser/scene.js";
import { toThree } from "../sol/scene.js";

export { toThree };

export class KosmosScene extends GalaxyScene {
  constructor(canvas, opts = {}) {
    super(canvas, opts);
    this.camera.far = opts.far || 2e5;
    this.camera.updateProjectionMatrix();
    this.controls.maxDistance = opts.maxDistance || 6000;
    this.lines = {};
  }

  /* Line segments, two galactic points each (pos: 6n Mpc), in one colour. */
  setLines(key, pos, color, alpha = 0.35) {
    if (this.lines[key]) this.scene.remove(this.lines[key].obj);
    const n = pos.length / 6, p3 = new Float32Array(pos.length);
    for (let i = 0; i < n * 2; i++) {
      p3[i * 3] = pos[i * 3]; p3[i * 3 + 1] = pos[i * 3 + 2]; p3[i * 3 + 2] = -pos[i * 3 + 1];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p3, 3));
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: alpha, blending: THREE.AdditiveBlending, depthWrite: false });
    const obj = new THREE.LineSegments(g, mat);
    obj.frustumCulled = false;
    this.scene.add(obj);
    this.lines[key] = { obj, mat, alpha };
  }
  setLinesAlpha(key, k) {
    const l = this.lines[key];
    if (!l) return;
    l.mat.opacity = l.alpha * k;
    l.obj.visible = k > 0;
  }

  /* A faint globe of latitude and longitude lines: the edge of the observable universe. */
  setHorizon(r) {
    const pts = [];
    const ring = (f) => {
      for (let k = 0; k < 192; k++) pts.push(f(k / 192), f((k + 1) / 192));
    };
    for (let lat = -60; lat <= 60; lat += 30) {
      const b = (lat * Math.PI) / 180;
      ring((t) => new THREE.Vector3(r * Math.cos(b) * Math.cos(t * 2 * Math.PI), r * Math.sin(b), r * Math.cos(b) * Math.sin(t * 2 * Math.PI)));
    }
    for (let lon = 0; lon < 180; lon += 30) {
      const l = (lon * Math.PI) / 180;
      ring((t) => new THREE.Vector3(r * Math.cos(t * 2 * Math.PI) * Math.cos(l), r * Math.sin(t * 2 * Math.PI), r * Math.cos(t * 2 * Math.PI) * Math.sin(l)));
    }
    this.horizon = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.horizon.frustumCulled = false;
    this.scene.add(this.horizon);
  }

  /* The microwave background: a sphere of radius r (Mpc), painted from the inside with the WMAP
     map. The map is a Mollweide projection in galactic coordinates; the shader turns each
     direction into a point on it (Newton's method for the auxiliary angle). Seen from outside,
     only the far side shows, as the sky behind everything in front of it. */
  setCmb(url, r) {
    const tex = new THREE.TextureLoader().load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.BackSide,
      uniforms: { uMap: { value: tex }, uA: { value: 1 } },
      vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uA; varying vec3 vD;
        const float PI = 3.141592653589793;
        void main(){
          // Back from three.js to galactic: x stays, galactic y is -z, galactic z is y.
          vec3 g = normalize(vec3(vD.x, -vD.z, vD.y));
          float lon = atan(g.y, g.x), lat = asin(clamp(g.z, -1., 1.));
          float th = lat;
          for (int k = 0; k < 8; k++) { float f = 2. * th + sin(2. * th) - PI * sin(lat); th -= f / max(2. + 2. * cos(2. * th), 1e-3); }
          vec2 uv = vec2(.5 - lon * cos(th) / (2. * PI) * .998, .5 + sin(th) * .5 * .998);
          vec3 c = texture2D(uMap, uv).rgb;
          gl_FragColor = vec4(c * .62, uA);
        }`,
    });
    this.cmb = new THREE.Mesh(new THREE.SphereGeometry(r, 128, 64), mat);
    this.cmb.frustumCulled = false;
    this.cmb.renderOrder = -1;
    this.scene.add(this.cmb);
    this.cmbMat = mat;
  }
  setCmbAlpha(a) {
    if (!this.cmb) return;
    this.cmbMat.uniforms.uA.value = a;
    this.cmb.visible = a > 0;
  }
}
