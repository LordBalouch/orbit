/* ORBIT levels 5 and 6: the clusters and the observable universe in 3D. Units: megaparsec,
   galactic frame with the Sun at the origin, like level 4, whose scene this extends (camera,
   flights, picking, markers, glowing points, the light sphere).

   New here: lines that tie the clusters of a supercluster to its centre, the edge of the
   observable universe, and the cosmic microwave background as a shell at the distance its light
   comes from, painted with the WMAP map. */

import * as THREE from "three";
import { GalaxyScene } from "../galaxies/scene.ts";

interface Lines {
  object: THREE.LineSegments;
  material: THREE.LineBasicMaterial;
  alpha: number;
}

/** From galactic (x towards the centre, z up) to three.js (y up). */
function toThreeArray(galactic: ArrayLike<number>): Float32Array {
  const out = new Float32Array(galactic.length);
  for (let i = 0; i < galactic.length; i += 3) {
    out[i] = galactic[i];
    out[i + 1] = galactic[i + 2];
    out[i + 2] = -galactic[i + 1];
  }
  return out;
}

const CMB_FRAGMENT_SHADER = `uniform sampler2D uMap; uniform float uA; varying vec3 vD;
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
  }`;

/** A share of a full turn, in radians. */
const turn = (t: number) => t * 2 * Math.PI;

export class CosmosScene extends GalaxyScene {
  private readonly lines = new Map<string, Lines>();
  private horizon?: THREE.LineSegments;
  private cmb?: THREE.Mesh;
  private cmbMaterial?: THREE.ShaderMaterial;

  constructor(
    canvas: HTMLElement,
    options: { still?: boolean; far?: number; maxDistance?: number } = {},
  ) {
    super(canvas, options);
    this.camera.far = options.far ?? 2e5;
    this.camera.updateProjectionMatrix();
    this.controls.maxDistance = options.maxDistance ?? 6000;
  }

  /** Line segments, two galactic points each (6 numbers per segment, Mpc), in one colour. */
  setLines(key: string, galactic: ArrayLike<number>, color: string, alpha = 0.35): void {
    const old = this.lines.get(key);
    if (old) this.scene.remove(old.object);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(toThreeArray(galactic), 3));
    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: alpha,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const object = new THREE.LineSegments(geometry, material);
    object.frustumCulled = false;
    this.scene.add(object);
    this.lines.set(key, { object, material, alpha });
  }

  /** Grow a set of lines about the origin. */
  setLinesScale(key: string, k: number): void {
    this.lines.get(key)?.object.scale.setScalar(k);
  }

  setLinesAlpha(key: string, k: number): void {
    const lines = this.lines.get(key);
    if (!lines) return;
    lines.material.opacity = lines.alpha * k;
    lines.object.visible = k > 0;
  }

  /** A faint globe of latitude and longitude lines: the edge of the observable universe. */
  setHorizon(r: number): void {
    const points: THREE.Vector3[] = [];
    const ring = (at: (t: number) => THREE.Vector3) => {
      for (let k = 0; k < 192; k++) points.push(at(k / 192), at((k + 1) / 192));
    };
    for (let lat = -60; lat <= 60; lat += 30) {
      const b = (lat * Math.PI) / 180;
      ring(
        (t) =>
          new THREE.Vector3(
            r * Math.cos(b) * Math.cos(turn(t)),
            r * Math.sin(b),
            r * Math.cos(b) * Math.sin(turn(t)),
          ),
      );
    }
    for (let lon = 0; lon < 180; lon += 30) {
      const l = (lon * Math.PI) / 180;
      ring(
        (t) =>
          new THREE.Vector3(
            r * Math.cos(turn(t)) * Math.cos(l),
            r * Math.sin(turn(t)),
            r * Math.cos(turn(t)) * Math.sin(l),
          ),
      );
    }
    const material = new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.horizon = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(points),
      material,
    );
    this.horizon.frustumCulled = false;
    this.scene.add(this.horizon);
  }

  /** The microwave background: a sphere of radius r (Mpc), painted from the inside with the WMAP
      map. The map is a Mollweide projection in galactic coordinates; the shader turns each
      direction into a point on it (Newton's method for the auxiliary angle). Seen from outside,
      only the far side shows, as the sky behind everything in front of it. */
  setCmb(url: string, r: number): void {
    const texture = new THREE.TextureLoader().load(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    this.cmbMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      uniforms: { uMap: { value: texture }, uA: { value: 1 } },
      vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: CMB_FRAGMENT_SHADER,
    });
    this.cmb = new THREE.Mesh(new THREE.SphereGeometry(r, 128, 64), this.cmbMaterial);
    this.cmb.frustumCulled = false;
    this.cmb.renderOrder = -1;
    this.scene.add(this.cmb);
  }

  setCmbAlpha(alpha: number): void {
    if (!this.cmb || !this.cmbMaterial) return;
    this.cmbMaterial.uniforms.uA.value = alpha;
    this.cmb.visible = alpha > 0;
  }
}
