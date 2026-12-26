/* ORBIT, theme: sizes. The things drawn in 3D with three.js. One world unit is one pixel on the
   plane through the middle of the row, so a thing's place and size come straight from the zoom
   as before: nothing is ever more than a few thousand units away, however many powers of ten
   apart the things are. Behind the row lies graph paper, squares of a power of ten metres to
   measure by, and behind that the stars, turning a little as the zoom changes. */

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { NOISE_GLSL } from "../shared/noise-glsl.ts";
import { buildModel } from "./models.ts";
import { LIGHT, PIXEL_RATIO, type Model } from "./model-kit.ts";
import type { GridStep, Thing } from "./things.ts";

const FOV = 24; // degrees: narrow, so the things look nearly as they would side by side

interface View {
  zoom: number;
  pxPerMetre: number;
  /** Px from the left edge of the screen to where the row starts. */
  anchor: number;
  /** Px from the top of the screen to the middle of the row. */
  rowY: number;
  width: number;
  height: number;
  grid: GridStep;
}

interface Item {
  thing: Thing;
  model: Model;
  holder: THREE.Group;
  awake: boolean;
}

function sky(): THREE.Group {
  const group = new THREE.Group();
  const positions: number[] = [];
  const colors: number[] = [];
  const sizes: number[] = [];
  const c = new THREE.Color();
  let s = 12345;
  const random = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const tints = ["#ffffff", "#cfe0ff", "#ffe8c8", "#ffd0a8", "#bcd0ff"];
  for (let k = 0; k < 3000; k++) {
    const z = random() * 2 - 1;
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(1 - z * z) * 0.95;
    positions.push(r * Math.cos(a), r * Math.sin(a), z * 0.95);
    c.set(tints[k % tints.length]).multiplyScalar(0.25 + random() ** 3 * 0.9);
    colors.push(c.r, c.g, c.b);
    sizes.push(0.8 + random() ** 4 * 2.2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aColor", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1));
  const stars = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      blending: THREE.AdditiveBlending,
      uniforms: { uDpr: PIXEL_RATIO },
      vertexShader: `attribute vec3 aColor; attribute float aSize; uniform float uDpr; varying vec3 vC;
        void main(){ vC = aColor; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = aSize * uDpr; }`,
      fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vC * smoothstep(.5, .1, d), 1.); }`,
    }),
  );
  stars.renderOrder = -2;
  // A faint band of glowing gas and dust across the sky.
  const haze = new THREE.Mesh(
    new THREE.SphereGeometry(1, 64, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec3 vD; ${NOISE_GLSL}
        void main(){ vec3 d = normalize(vD); float b = dot(d, normalize(vec3(.35, 1., .25)));
          float band = exp(-b * b / .03);
          float n = .5 + .3 * snoise(d * 3.) + .2 * snoise(d * 7.) + .1 * snoise(d * 15.);
          vec3 col = mix(vec3(.05, .03, .11), vec3(.03, .07, .13), smoothstep(.2, .8, n));
          gl_FragColor = vec4(col * (.25 + 1.1 * band) * n * .5, 1.); }`,
    }),
  );
  haze.renderOrder = -3;
  group.add(haze, stars);
  return group;
}

function graphPaper(): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const paper = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uOrigin: { value: new THREE.Vector2() },
        uHalf: { value: new THREE.Vector2(1, 1) },
        uCell: { value: 100 },
        uMinor: { value: 1 },
      },
      vertexShader: `varying vec2 vQ; void main(){ vQ = (modelMatrix * vec4(position, 1.)).xy; gl_Position = projectionMatrix * viewMatrix * vec4(vQ, 0., 1.); }`,
      fragmentShader: `uniform vec2 uOrigin; uniform vec2 uHalf; uniform float uCell; uniform float uMinor; varying vec2 vQ;
        float lines(vec2 q, float cell){ vec2 f = abs(fract(q / cell + .5) - .5) * cell; vec2 w = fwidth(q) * 1.2;
          vec2 l = 1. - smoothstep(vec2(0.), w, f); return max(l.x, l.y); }
        void main(){ vec2 q = vQ - uOrigin;
          float minor = lines(q, uCell) * uMinor; float major = lines(q, uCell * 10.);
          float fade = 1. - smoothstep(.45, 1.05, length(vQ / uHalf) * .75);
          float a = max(minor * .07, major * .15) * fade;
          gl_FragColor = vec4(vec3(.5, .72, 1.) * a, 1.); }`,
    }),
  );
  paper.renderOrder = -1;
  return paper;
}

export class SizesScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 1, 1e5);
  private readonly composer: EffectComposer;
  private readonly bloom: UnrealBloomPass;
  private readonly sky = sky();
  private readonly paper = graphPaper();
  private readonly items: Item[];
  private yaw = 0;
  private pitch = 0;

  constructor(canvas: HTMLCanvasElement, things: readonly Thing[]) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setClearColor(0x02040a, 1);
    const sun = new THREE.DirectionalLight(0xffffff, 2.4);
    sun.position.copy(LIGHT);
    this.scene.add(sun, new THREE.AmbientLight(0xbfd4ff, 0.22), this.sky, this.paper);
    this.items = things.map((thing) => {
      const model = buildModel(thing);
      const holder = new THREE.Group();
      holder.add(model.group);
      holder.visible = false;
      this.scene.add(holder);
      return { thing, model, holder, awake: false };
    });
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.5, 0.92);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
  }

  resize(width: number, height: number, pixelRatio: number): void {
    PIXEL_RATIO.value = pixelRatio;
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
    const distance = height / 2 / Math.tan((FOV * Math.PI) / 360);
    this.camera.aspect = width / height;
    this.camera.position.set(0, 0, distance);
    this.camera.near = distance * 0.02;
    this.camera.far = distance * 4;
    this.camera.updateProjectionMatrix();
    this.sky.position.copy(this.camera.position);
    this.sky.scale.setScalar(distance * 3);
    this.paper.scale.set(width * 2.4, height * 2.4, 1);
    this.paper.material.uniforms.uHalf.value.set(width / 2, height / 2);
  }

  /** Turn the things by dragging: px across and down. */
  turn(dx: number, dy: number): void {
    this.yaw += dx * 0.008;
    this.pitch = Math.max(-0.9, Math.min(0.9, this.pitch + dy * 0.006));
  }

  render(time: number, view: View): void {
    const s = view.pxPerMetre;
    const y = view.height / 2 - view.rowY;
    for (const item of this.items) {
      const r = (item.thing.size / 2) * s;
      const left = view.anchor + item.thing.left * s;
      const show = r >= 0.35 && left < view.width + 60 && left + 2 * r > -60;
      item.holder.visible = show;
      if (!show) continue;
      if (!item.awake && r > 2) {
        item.awake = true;
        item.model.wake?.();
      }
      item.holder.position.set(left + r - view.width / 2, y, 0);
      item.holder.scale.setScalar(r);
      item.holder.rotation.set(this.pitch, this.yaw, 0);
      item.model.tick?.(time, r);
    }
    const uniforms = this.paper.material.uniforms;
    uniforms.uOrigin.value.set(view.anchor - view.width / 2, y);
    uniforms.uCell.value = view.grid.minorPx;
    uniforms.uMinor.value = view.grid.minorAlpha;
    this.sky.rotation.set(view.zoom * 0.025, view.zoom * 0.11, 0);
    this.composer.render();
  }
}
