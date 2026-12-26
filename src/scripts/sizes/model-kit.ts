/* ORBIT, theme: sizes. What the 3D models are built with: seeded randomness, glows, glowing
   shells, lumpy bodies and clouds of points. */

import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

export interface Model {
  group: THREE.Group;
  /** Each frame while it shows: seconds since the start, and its radius on the screen in px. */
  tick?: (time: number, radiusPx: number) => void;
  /** The first time it shows: fetch its pictures. */
  wake?: () => void;
}

/** Where the light comes from: up and to the left, in front. */
export const LIGHT = new THREE.Vector3(-0.62, 0.38, 0.68).normalize();
/** The screen's pixel ratio, for points drawn a number of pixels wide. */
export const PIXEL_RATIO = { value: 1 };

export type Random = () => number;
export function seeded(key: string): Random {
  let s = [...key].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
/** About normally distributed, mean 0 and spread 1. */
export const gauss = (random: Random) => (random() + random() + random() + random() - 2) * 1.732;
export function direction(random: Random, out = new THREE.Vector3()): THREE.Vector3 {
  const z = random() * 2 - 1;
  const a = random() * Math.PI * 2;
  const s = Math.sqrt(1 - z * z);
  return out.set(s * Math.cos(a), s * Math.sin(a), z);
}
export function inBall(random: Random, out = new THREE.Vector3()): THREE.Vector3 {
  return direction(random, out).multiplyScalar(Math.cbrt(random()));
}

export const SPHERE = new THREE.SphereGeometry(1, 96, 64);
const loader = new THREE.TextureLoader();
export function picture(url: string, done: (t: THREE.Texture) => void): void {
  loader.load(url, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    done(t);
  });
}

export function canvasTexture(
  size: number,
  paint: (g: CanvasRenderingContext2D) => void,
  h = size,
) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = h;
  paint(c.getContext("2d") as CanvasRenderingContext2D);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let glowTexture: THREE.Texture | undefined;
/** A soft glow round a bright thing, always facing us. */
export function glow(color: THREE.ColorRepresentation, size: number, opacity = 1): THREE.Sprite {
  glowTexture ??= canvasTexture(128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.18, "rgba(255,255,255,0.42)");
    r.addColorStop(0.45, "rgba(255,255,255,0.09)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color,
      opacity,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  sprite.scale.set(size, size, 1);
  return sprite;
}

/** A thin shell that glows at its edge: an atmosphere (lit from the light's side) or the edge
    of a region (lit all round). */
export function shell(color: string, strength: number, lit: boolean, scale = 1.035): THREE.Mesh {
  const mesh = new THREE.Mesh(
    SPHERE,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uK: { value: strength },
        uLight: { value: LIGHT },
        uLit: { value: lit ? 1 : 0 },
      },
      vertexShader: `uniform vec3 uLight; varying vec3 vN; varying vec3 vV; varying vec3 vL;
        void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.);
          vV = normalize(-mv.xyz); vL = normalize((viewMatrix * vec4(uLight, 0.)).xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uK; uniform float uLit; varying vec3 vN; varying vec3 vV; varying vec3 vL;
        void main(){ float rim = pow(1. - max(dot(normalize(vN), normalize(vV)), 0.), 2.6);
          float lit = mix(1., smoothstep(-.35, .45, dot(normalize(vN), vL)), uLit);
          gl_FragColor = vec4(uColor * uK * rim * lit, 1.); }`,
    }),
  );
  mesh.scale.setScalar(scale);
  return mesh;
}

export interface RockShape {
  /** Round lumps the shape is the outside of: centre and radius. */
  lobes?: readonly (readonly [number, number, number, number])[];
  stretch?: readonly [number, number, number];
  /** A ridge round the equator, as on Bennu. */
  ridge?: number;
}

let roundRock: THREE.BufferGeometry | undefined;
/** A lumpy body one unit in radius, with `craters` craters, coloured per vertex: the same
    shape every time for the same key. */
export function lumpy(
  key: string,
  color: string,
  shape: RockShape = {},
  craterCount = 46,
): THREE.BufferGeometry {
  if (!roundRock) {
    const ico = new THREE.IcosahedronGeometry(1, 40);
    ico.deleteAttribute("normal");
    ico.deleteAttribute("uv");
    roundRock = mergeVertices(ico);
  }
  const random = seeded(key);
  const lobes = shape.lobes ?? [[0, 0, 0, 1]];
  const [sx, sy, sz] = shape.stretch ?? [1, 1, 1];
  const bumps = Array.from({ length: 16 }, () => ({
    d: direction(random),
    w: 0.25 + random() * 0.55,
    a: (random() - 0.5) * 0.24,
  }));
  const craters = Array.from({ length: craterCount }, () => ({
    d: direction(random),
    w: 0.05 + random() ** 2 * 0.32,
  }));
  const g = roundRock.clone();
  const p = g.getAttribute("position") as THREE.BufferAttribute;
  const colors = new Float32Array(p.count * 3);
  const base = new THREE.Color(color);
  const d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    let r = 0;
    for (const [cx, cy, cz, R] of lobes) {
      const b = d.x * cx + d.y * cy + d.z * cz;
      const disc = b * b - (cx * cx + cy * cy + cz * cz) + R * R;
      if (disc >= 0) r = Math.max(r, b + Math.sqrt(disc));
    }
    let f = 1;
    let dark = 0;
    for (const bump of bumps) {
      const a = Math.acos(Math.max(-1, Math.min(1, d.dot(bump.d))));
      f += bump.a * Math.exp(-((a / bump.w) ** 2));
    }
    for (const crater of craters) {
      const x = Math.acos(Math.max(-1, Math.min(1, d.dot(crater.d)))) / crater.w;
      if (x > 1.6) continue;
      const bowl = x < 1 ? -(1 - x * x) : 0;
      f += 0.32 * crater.w * (bowl + 0.3 * Math.exp(-(((x - 1) / 0.22) ** 2)));
      if (x < 1) dark += 0.22 * (1 - x);
    }
    if (shape.ridge) f += shape.ridge * Math.exp(-((d.y / 0.2) ** 2));
    r *= f;
    p.setXYZ(i, d.x * r * sx, d.y * r * sy, d.z * r * sz);
    const shade = (1 - Math.min(dark, 0.4)) * (0.92 + random() * 0.16);
    colors[i * 3] = base.r * shade;
    colors[i * 3 + 1] = base.g * shade;
    colors[i * 3 + 2] = base.b * shade;
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.computeBoundingBox();
  const box = g.boundingBox as THREE.Box3;
  const centre = box.getCenter(new THREE.Vector3());
  const half = box.getSize(new THREE.Vector3()).x / 2;
  g.translate(-centre.x, -centre.y, -centre.z);
  g.scale(1 / half, 1 / half, 1 / half);
  g.computeVertexNormals();
  return g;
}

export function pointCloud(
  positions: readonly number[],
  colors: readonly number[],
  sizes: readonly number[],
  brightness = 0.6,
): { points: THREE.Points; show: (px: number) => void } {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aColor", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uPx: { value: 100 }, uDpr: PIXEL_RATIO, uK: { value: brightness } },
    vertexShader: `attribute vec3 aColor; attribute float aSize; uniform float uPx; uniform float uDpr; varying vec3 vC;
      void main(){ vC = aColor; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        gl_PointSize = aSize * clamp(uPx * .005, .9, 3.2) * uDpr; }`,
    fragmentShader: `uniform float uK; varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5);
      gl_FragColor = vec4(vC * uK * smoothstep(.5, .05, d), 1.); }`,
  });
  // Many points on a few pixels would add up to a white blot: the smaller the cloud is on the
  // screen, the fainter each point.
  const show = (px: number) => {
    material.uniforms.uPx.value = px;
    material.uniforms.uK.value = brightness * Math.min(1, Math.max(0.003, (px / 220) ** 1.5));
  };
  return { points: new THREE.Points(geometry, material), show };
}

export function metal(color: string, metalness = 0.3, roughness = 0.5) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness });
}
