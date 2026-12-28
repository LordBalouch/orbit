/* ORBIT, theme: sizes. The things as 3D models, each one unit in radius (half its size) and
   centred, so the scene only has to place and scale it. Planets and moons wear their photographed
   maps where we have them; rocks are lumpy shapes with craters, the same every visit; stars boil
   (drawn with noise); black holes have a glowing disc; galaxies are clouds of points in spiral
   arms; the regions are drawn with what they hold. */

import * as THREE from "three";
import { NOISE_GLSL } from "../shared/noise-glsl.ts";
import {
  canvasTexture,
  direction,
  gauss,
  glow,
  inBall,
  lumpy,
  metal,
  picture,
  pointCloud,
  seeded,
  shell,
  SPHERE,
  type Model,
  type Random,
  type RockShape,
} from "./model-kit.ts";
import { MICRO } from "./micro.ts";
import { EARTHLY } from "./earthly.ts";
import type { Thing } from "./things.ts";

// ---------- planets and moons ----------
const MAPS: Readonly<Record<string, string>> = {
  moon: "img/globes/moon.jpg",
  mercury: "img/globes/mercury.jpg",
  mars: "img/globes/mars.jpg",
  earth: "img/earth/day.jpg",
  neptune: "img/globes/neptune.jpg",
  jupiter: "img/globes/jupiter.jpg",
  pluto: "img/globes/pluto.jpg",
};
/** The tilt of the axis, in degrees. */
const TILTS: Readonly<Record<string, number>> = {
  ceres: 4,
  pluto: 57.5,
  moon: 6.7,
  mars: 25.2,
  earth: 23.4,
  neptune: 28.3,
  jupiter: 3.1,
};
const AIR: Readonly<Record<string, readonly [string, number]>> = {
  earth: ["#5aa2ff", 1.3],
  neptune: ["#6d9bff", 0.9],
  jupiter: ["#f3dcb0", 0.45],
  mars: ["#f0a070", 0.35],
  pluto: ["#9db8ff", 0.25],
};

/** A cratered surface for a world we have no picture of. */
function craterMap(thing: Thing): THREE.Texture {
  const random = seeded(thing.key);
  return canvasTexture(
    1024,
    (g) => {
      g.fillStyle = thing.color;
      g.fillRect(0, 0, 1024, 512);
      for (let k = 0; k < 500; k++) {
        g.fillStyle = random() < 0.5 ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.06)";
        g.beginPath();
        g.arc(random() * 1024, random() * 512, 4 + random() * 40, 0, Math.PI * 2);
        g.fill();
      }
      for (let k = 0; k < 260; k++) {
        const x = random() * 1024;
        const y = 40 + random() * 432;
        const r = 2 + random() ** 3 * 30;
        g.fillStyle = "rgba(0,0,0,0.22)";
        g.beginPath();
        g.ellipse(x, y, r, r, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = "rgba(255,255,255,0.18)";
        g.lineWidth = Math.max(1, r * 0.25);
        g.beginPath();
        g.arc(x, y, r, Math.PI * 0.6, Math.PI * 1.7);
        g.stroke();
      }
    },
    512,
  );
}

function planet(thing: Thing): Model {
  const material = new THREE.MeshStandardMaterial({ color: thing.color, roughness: 1 });
  const globe = new THREE.Mesh(SPHERE, material);
  const tilted = new THREE.Group();
  tilted.rotation.z = -((TILTS[thing.key] ?? 0) * Math.PI) / 180;
  tilted.add(globe);
  const group = new THREE.Group();
  group.add(tilted);
  const air = AIR[thing.key];
  if (air) group.add(shell(air[0], air[1], true));
  const url = MAPS[thing.key];
  if (!url) {
    material.map = craterMap(thing);
    material.color.set("#ffffff");
  }
  const model: Model = {
    group,
    tick: (t) => {
      globe.rotation.y = t * 0.12;
    },
  };
  if (url)
    model.wake = () =>
      picture(url, (map) => {
        material.map = map;
        material.color.set("#ffffff");
        material.needsUpdate = true;
      });
  return model;
}

// ---------- rocks ----------
const ROCKS: Readonly<Record<string, RockShape>> = {
  debris: { stretch: [1.5, 0.55, 0.9] },
  chelyabinsk: { stretch: [1.3, 0.8, 0.9] },
  apophis: { stretch: [1.4, 0.9, 0.85] },
  bennu: { ridge: 0.13 },
  "67p": {
    lobes: [
      [-0.36, -0.05, 0, 0.62],
      [0.44, 0.12, 0.05, 0.46],
    ],
  },
  chicxulub: { stretch: [1.15, 0.95, 0.9] },
  phobos: { stretch: [1.2, 0.85, 0.95] },
  sand: { stretch: [1.3, 0.85, 0.95] },
  arrokoth: {
    lobes: [
      [-0.4, 0, 0, 0.6],
      [0.52, 0, 0, 0.46],
    ],
    stretch: [1, 1, 0.55],
  },
};

function rock(thing: Thing): Model {
  const mesh = new THREE.Mesh(
    lumpy(thing.key, thing.color, ROCKS[thing.key], thing.key === "sand" ? 0 : 46),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
  );
  const group = new THREE.Group();
  group.add(mesh);
  const phase = seeded(thing.key)() * 6;
  return {
    group,
    tick: (t) => {
      mesh.rotation.set(0.35, phase + t * 0.1, 0.15);
    },
  };
}

// ---------- stars ----------
/** How fine the boiling of the surface is: giants have a few huge cells, dwarfs are smooth. */
const CELLS: Readonly<Record<string, number>> = {
  sun: 30,
  proxima: 12,
  rigel: 22,
  betelgeuse: 2.6,
  "sirius-b": 40,
  "neutron-star": 30,
};

function starMaterial(thing: Thing): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(thing.color) },
      uCells: { value: CELLS[thing.key] ?? 16 },
      uGlow: { value: thing.key === "sirius-b" ? 0.8 : 1.05 },
    },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vN = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(position, 1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uColor; uniform float uCells; uniform float uGlow; varying vec3 vN; varying vec3 vV; varying vec3 vP; ${NOISE_GLSL}
      void main(){ float mu = max(dot(normalize(vN), normalize(vV)), 0.);
        float t = uTime * .04;
        float g = snoise(vP * uCells + t) * .6 + snoise(vP * uCells * 2.3 - t * 1.4) * .4;
        float big = snoise(vP * 2.2 + t * .3);
        float limb = .3 + .7 * pow(mu, .55);
        vec3 c = mix(uColor * uColor * .7, mix(uColor, vec3(1.), .3), clamp(.55 + .4 * g + .18 * big, 0., 1.));
        gl_FragColor = vec4(c * limb * uGlow * (1. + .25 * g), 1.); }`,
  });
}

function star(thing: Thing): Model {
  const material = starMaterial(thing);
  const ball = new THREE.Mesh(SPHERE, material);
  const group = new THREE.Group();
  const white = thing.key === "sirius-b" || thing.key === "neutron-star";
  group.add(
    ball,
    glow(thing.color, thing.key === "betelgeuse" ? 3.4 : white ? 3.2 : 4.5, white ? 0.4 : 0.8),
  );
  return {
    group,
    tick: (t) => {
      material.uniforms.uTime.value = t;
      ball.rotation.y = t * 0.03;
    },
  };
}

/** A neutron star: a pulsar, sweeping two beams round as it spins. */
function neutronStar(thing: Thing): Model {
  const model = star(thing);
  const beamMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color("#93c5fd") } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 uColor; varying vec2 vUv; void main(){ float a = pow(vUv.y, 2.5) * .5; gl_FragColor = vec4(uColor * a, 1.); }`,
  });
  const cone = new THREE.ConeGeometry(0.4, 4, 40, 1, true);
  cone.translate(0, -2, 0);
  const beams = new THREE.Group();
  const down = new THREE.Mesh(cone, beamMaterial);
  const up = new THREE.Mesh(cone, beamMaterial);
  up.rotation.z = Math.PI;
  beams.add(down, up);
  beams.rotation.z = 0.45;
  const spin = new THREE.Group();
  spin.add(beams);
  model.group.add(spin);
  const tick = model.tick;
  model.tick = (t, px) => {
    tick?.(t, px);
    spin.rotation.y = t * 2.2;
  };
  return model;
}

// ---------- black holes ----------
let lensTexture: THREE.Texture | undefined;
function blackHole(): Model {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(SPHERE, new THREE.MeshBasicMaterial({ color: 0x000000 })));
  const diskMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uTime; varying vec2 vQ; ${NOISE_GLSL}
      void main(){ float r = length(vQ); float t = (r - 1.5) / 2.7;
        float a = uTime * 1.2 / pow(r, 1.5);
        vec2 p = mat2(cos(a), -sin(a), sin(a), cos(a)) * vQ;
        float n = .62 + .38 * snoise(vec3(p * 1.4, r * .7)) + .22 * snoise(vec3(p * 4.5, 1.));
        float heat = pow(1. - t, 2.2);
        vec3 col = mix(vec3(1., .3, .06), vec3(1., .86, .62), heat);
        float doppler = 1. + .6 * vQ.x / r;
        float k = heat * n * doppler * smoothstep(0., .06, t) * smoothstep(1., .8, t);
        gl_FragColor = vec4(col * k * 1.15, 1.); }`,
  });
  const disk = new THREE.Mesh(new THREE.RingGeometry(1.5, 4.2, 160, 8), diskMaterial);
  disk.rotation.x = -Math.PI / 2 + 0.2;
  group.add(disk);
  // The far side of the disc, bent by gravity over the top and under the bottom of the hole.
  lensTexture ??= canvasTexture(256, (g) => {
    g.filter = "blur(3px)";
    const arc = (from: number, to: number, width: number, alpha: number) => {
      g.strokeStyle = `rgba(255,200,140,${alpha})`;
      g.lineWidth = width;
      g.beginPath();
      g.arc(128, 128, 84, from, to);
      g.stroke();
    };
    arc(Math.PI * 1.03, Math.PI * 1.97, 16, 0.75);
    arc(Math.PI * 0.1, Math.PI * 0.9, 5, 0.45);
    arc(0, Math.PI * 2, 3, 0.5);
  });
  const lens = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: lensTexture,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  lens.scale.set(3.4, 3.4, 1);
  group.add(lens);
  return {
    group,
    tick: (t) => {
      diskMaterial.uniforms.uTime.value = t;
    },
  };
}

// ---------- clouds of points: galaxies and what regions hold ----------
interface GalaxyShape {
  arms: number;
  /** Half the length of the bar, in radii. */
  bar: number;
  /** How far the disc is tipped from face-on, in radians. */
  tilt: number;
  count: number;
  /** How loosely the stars follow the arms. */
  spread: number;
}
const GALAXIES: Readonly<Record<string, GalaxyShape>> = {
  lmc: { arms: 1, bar: 0.38, tilt: 0.75, count: 9000, spread: 0.9 },
  "milky-way": { arms: 4, bar: 0.27, tilt: 1.0, count: 30000, spread: 0.26 },
  andromeda: { arms: 2, bar: 0, tilt: 1.32, count: 30000, spread: 0.3 },
};

/** Stars in a disc one unit in radius, in the x-z plane. */
function galaxyStars(shape: GalaxyShape, random: Random, tint: string) {
  const positions: number[] = [];
  const colors: number[] = [];
  const sizes: number[] = [];
  const core = new THREE.Color("#ffd9a0");
  const arm = new THREE.Color("#c9d6ff").lerp(new THREE.Color(tint), 0.35);
  const young = new THREE.Color("#ff7aa8");
  const c = new THREE.Color();
  const v = new THREE.Vector3();
  for (let k = 0; k < shape.count; k++) {
    const u = random();
    let size = 0.6 + random();
    if (u < 0.15) {
      direction(random, v).multiplyScalar(Math.abs(gauss(random)) * 0.09);
      v.y *= 0.6;
      c.copy(core);
    } else if (u < 0.15 + shape.bar * 0.35) {
      v.set((random() * 2 - 1) * shape.bar, gauss(random) * 0.015, gauss(random) * 0.035);
      c.copy(core);
    } else {
      let r = shape.bar * 0.8 - Math.log(1 - random() * 0.96) * 0.24;
      if (r > 1) r = shape.bar + random() * (1 - shape.bar);
      const loose = random() < 0.3;
      const along = Math.floor(random() * shape.arms);
      const angle = loose
        ? random() * Math.PI * 2
        : (along * Math.PI * 2) / shape.arms +
          Math.log(r / 0.12 + 1) * 2.4 +
          gauss(random) * shape.spread;
      v.set(r * Math.cos(angle), gauss(random) * 0.014, r * Math.sin(angle));
      c.copy(arm).lerp(core, loose ? 0.45 : Math.max(0, 0.4 - r));
      if (!loose && random() < 0.05) {
        c.copy(young);
        size *= 1.6;
      } else if (random() < 0.03) {
        c.set("#ffffff");
        size *= 2;
      }
    }
    positions.push(v.x, v.y, v.z);
    colors.push(c.r, c.g, c.b);
    sizes.push(size);
  }
  return { positions, colors, sizes };
}

function galaxy(thing: Thing): Model {
  const shape = GALAXIES[thing.key] ?? GALAXIES.andromeda;
  const stars = galaxyStars(shape, seeded(thing.key), thing.color);
  const { points, show } = pointCloud(stars.positions, stars.colors, stars.sizes, 0.5);
  const disc = new THREE.Group();
  disc.add(points);
  disc.rotation.set(shape.tilt, 0, -0.3);
  const group = new THREE.Group();
  const core = glow("#ffe2b8", shape.bar > 0.3 ? 0.9 : 0.6, 0.7);
  group.add(disc, core);
  return {
    group,
    tick: (t, px) => {
      points.rotation.y = -t * 0.02;
      show(px);
      core.material.opacity = 0.7 * Math.min(1, Math.max(0.15, px / 220));
    },
  };
}

function orbitLine(radius: number, color: string, opacity: number): THREE.LineLoop {
  const points = Array.from({ length: 257 }, (_, k) => {
    const a = (k / 256) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius);
  });
  return new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
  );
}

/** Orbits round a sun in the middle, with a dot going round each: periods as Kepler's law
    has them, the Earth's year lasting `year` seconds. */
function orbits(thing: Thing, radii: readonly number[], colors: readonly string[], year: number) {
  const plane = new THREE.Group();
  plane.rotation.set(1.18, 0, 0.12);
  const dots = radii.map((r, k) => {
    plane.add(orbitLine(r, thing.color, 0.55));
    const dot = glow(colors[k], 0.035 + 0.02 * Math.sqrt(r));
    plane.add(dot);
    return dot;
  });
  plane.add(glow("#fde68a", radii.length > 1 ? 0.07 : 0.14));
  const group = new THREE.Group();
  group.add(plane);
  const au = radii[radii.length > 1 ? 2 : 0];
  return {
    group,
    tick: (t: number) => {
      dots.forEach((dot, k) => {
        const a = (t / year) * (au / radii[k]) ** 1.5 * Math.PI * 2 + k * 1.7;
        dot.position.set(Math.cos(a) * radii[k], 0, -Math.sin(a) * radii[k]);
      });
    },
  };
}

/** The Local Group: the Milky Way and Andromeda 2.5 million light years apart (small glows, as
    they are only a few pixels across here), and the dwarf galaxies round them. */
function localGroup(thing: Thing): Model {
  const random = seeded(thing.key);
  const mw = new THREE.Vector3(-0.25, -0.02, 0);
  const m31 = new THREE.Vector3(0.25, 0.04, 0.03);
  const positions: number[] = [];
  const v = new THREE.Vector3();
  for (let k = 0; k < 90; k++) {
    const home = k % 3 === 0 ? m31 : k % 3 === 1 ? mw : undefined;
    if (home) v.set(gauss(random), gauss(random), gauss(random)).multiplyScalar(0.05).add(home);
    else inBall(random, v).multiplyScalar(0.85);
    positions.push(v.x, v.y, v.z);
  }
  const dwarfs = pointCloud(
    positions,
    positions.map(() => 0.85),
    positions.filter((_, k) => k % 3 === 0).map(() => 2.2),
    0.9,
  );
  const group = new THREE.Group();
  const mwGlow = glow("#ffe9c8", 0.045, 0.8);
  mwGlow.position.copy(mw);
  const m31Glow = glow("#ffe9c8", 0.065, 0.8);
  m31Glow.position.copy(m31);
  group.add(dwarfs.points, mwGlow, m31Glow, shell(thing.color, 0.35, false, 1));
  return {
    group,
    tick: (t, px) => {
      dwarfs.show(px);
      group.rotation.y = t * 0.02;
    },
  };
}

/** Threads of galaxies, all streaming towards one place. */
function filaments(
  random: Random,
  count: number,
  perThread: number,
  towards: THREE.Vector3,
  tint: string,
) {
  const positions: number[] = [];
  const colors: number[] = [];
  const sizes: number[] = [];
  const white = new THREE.Color("#ffffff");
  const c = new THREE.Color();
  const start = new THREE.Vector3();
  const bend = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (let f = 0; f < count; f++) {
    inBall(random, start).multiplyScalar(0.95);
    if (start.length() < 0.4) start.setLength(0.4 + random() * 0.5);
    bend.addVectors(start, towards).multiplyScalar(0.5);
    bend.add(direction(random, p).multiplyScalar(0.25));
    for (let k = 0; k < perThread; k++) {
      const s = random() ** 0.8;
      const q = 1 - s;
      p.set(
        q * q * start.x + 2 * q * s * bend.x + s * s * towards.x,
        q * q * start.y + 2 * q * s * bend.y + s * s * towards.y,
        q * q * start.z + 2 * q * s * bend.z + s * s * towards.z,
      );
      const spread = 0.012 + 0.025 * q;
      positions.push(
        p.x + gauss(random) * spread,
        p.y + gauss(random) * spread,
        p.z + gauss(random) * spread,
      );
      c.set(tint).lerp(white, 0.3 + 0.5 * s);
      colors.push(c.r, c.g, c.b);
      sizes.push(0.6 + random() * 0.9);
    }
  }
  return pointCloud(positions, colors, sizes, 0.55);
}

function laniakea(thing: Thing): Model {
  const cloud = filaments(seeded(thing.key), 60, 140, new THREE.Vector3(0.1, 0.02, 0), thing.color);
  const group = new THREE.Group();
  group.add(cloud.points, glow("#f5e8ff", 0.12, 0.35), shell(thing.color, 0.3, false, 1));
  return {
    group,
    tick: (t, px) => {
      cloud.show(px);
      group.rotation.y = t * 0.02;
    },
  };
}

/** The observable universe: the cosmic web inside, the glow left from the Big Bang (Planck's
    map of it) as the ball's skin. */
function universe(thing: Thing): Model {
  const random = seeded(thing.key);
  const nodes = Array.from({ length: 40 }, () => inBall(random).multiplyScalar(0.92));
  const web = new THREE.Group();
  const clouds = nodes.map((node) => filaments(random, 3, 70, node, "#c4b5fd"));
  for (const cloud of clouds) {
    cloud.points.renderOrder = 1;
    web.add(cloud.points);
  }
  const skin = new THREE.MeshBasicMaterial({
    color: thing.color,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const ball = new THREE.Mesh(SPHERE, skin);
  ball.renderOrder = 2;
  const group = new THREE.Group();
  group.add(web, ball, shell("#f9a8d4", 0.7, false, 1.01));
  return {
    group,
    tick: (t, px) => {
      for (const cloud of clouds) cloud.show(px);
      group.rotation.y = t * 0.02;
    },
    wake: () =>
      picture("img/cosmos/cmb.jpg", (map) => {
        skin.map = map;
        skin.color.set("#ffffff");
        skin.needsUpdate = true;
      }),
  };
}

function region(thing: Thing): Model {
  if (thing.key === "earth-orbit") return orbits(thing, [1], ["#60a5fa"], 8);
  if (thing.key === "solar-system")
    return orbits(
      thing,
      [0.387, 0.723, 1, 1.524, 5.203, 9.537, 19.19, 30.07].map((a) => a / 30.07),
      ["#a8a29e", "#fde68a", "#60a5fa", "#f87171", "#fdba74", "#fde68a", "#99f6e4", "#93c5fd"],
      6,
    );
  if (thing.key === "local-group") return localGroup(thing);
  if (thing.key === "laniakea") return laniakea(thing);
  return universe(thing);
}

// ---------- made by people ----------
/** A person, 1.75 m tall: a plain figure, like an artist's mannequin. */
function person(): Model {
  const skin = metal("#aab6c4", 0.05, 0.55);
  const figure = new THREE.Group();
  const part = (geometry: THREE.BufferGeometry, x: number, y: number, z = 0) => {
    const mesh = new THREE.Mesh(geometry, skin);
    mesh.position.set(x, y, 0);
    mesh.rotation.z = z;
    figure.add(mesh);
    return mesh;
  };
  part(new THREE.SphereGeometry(0.11, 32, 24), 0, 1.63);
  part(new THREE.CapsuleGeometry(0.05, 0.06, 8, 16), 0, 1.48);
  part(new THREE.CapsuleGeometry(0.15, 0.4, 8, 24), 0, 1.22).scale.set(1.1, 1, 0.72);
  part(new THREE.SphereGeometry(0.15, 32, 16), 0, 0.95).scale.set(1.15, 0.8, 0.8);
  for (const side of [-1, 1]) {
    part(new THREE.CapsuleGeometry(0.068, 0.78, 8, 16), side * 0.095, 0.49, side * 0.02);
    const foot = part(new THREE.CapsuleGeometry(0.045, 0.12, 8, 16), side * 0.1, 0.045);
    foot.rotation.x = Math.PI / 2;
    foot.position.z = 0.06;
    part(new THREE.CapsuleGeometry(0.05, 0.6, 8, 16), side * 0.25, 1.1, side * 0.09);
  }
  figure.position.y = -1;
  figure.scale.setScalar(2 / 1.75);
  const group = new THREE.Group();
  group.add(figure);
  return {
    group,
    tick: (t) => {
      figure.rotation.y = Math.sin(t * 0.4) * 0.6;
    },
  };
}

/** Your own thing: a ring of its size and a faint disc, since its shape is not known. */
function ownRing(thing: Thing): Model {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.97, 1, 128),
    new THREE.MeshBasicMaterial({ color: thing.color, side: THREE.DoubleSide }),
  );
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.97, 128),
    new THREE.MeshBasicMaterial({
      color: thing.color,
      transparent: true,
      opacity: 0.05,
      side: THREE.DoubleSide,
    }),
  );
  const group = new THREE.Group();
  group.add(disc, ring);
  return { group };
}

/** The International Space Station, 109 m across: the truss, eight pairs of solar wings,
    radiators and the modules. */
function spaceStation(): Model {
  const station = new THREE.Group();
  const box = (w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    station.add(mesh);
  };
  box(100, 2.6, 2.6, metal("#9aa3ad", 0.6, 0.45));
  const wing = metal("#b0802f", 0.5, 0.35);
  wing.emissive.set("#2a1a05");
  for (const x of [-46, -34, 34, 46])
    for (const z of [-19.5, 19.5]) box(11.5, 0.2, 34, wing, x, 0, z);
  const white = metal("#e5e7eb", 0.1, 0.6);
  for (const x of [-14, 14]) box(13, 0.25, 3.2, white, x, -5, 0);
  const tube = (length: number, r: number, x: number, z: number, along: "x" | "z") => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, length, 24), white);
    mesh.position.set(x, -3.2, z);
    if (along === "z") mesh.rotation.x = Math.PI / 2;
    else mesh.rotation.z = Math.PI / 2;
    station.add(mesh);
  };
  tube(52, 2.1, 0, 0, "z");
  tube(14, 2.1, 0, -14, "x");
  tube(10, 2.1, 0, 12, "x");
  station.scale.setScalar(2 / 109);
  const group = new THREE.Group();
  group.add(station);
  return {
    group,
    tick: (t) => {
      station.rotation.set(0.55, t * 0.08, 0.1);
    },
  };
}

/** Starship on its booster, 121 m tall and 9 m wide: steel, with black heat tiles on one side. */
function rocket(): Model {
  const steel = metal("#cfd4da", 0.65, 0.32);
  const ship = new THREE.Group();
  const profile = [
    [0, 0],
    [4.5, 0],
    [4.5, 112],
    [4.2, 114.5],
    [3.5, 117],
    [2.5, 119],
    [1.3, 120.5],
    [0, 121],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  ship.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 48), steel));
  const tiles = new THREE.Mesh(
    new THREE.CylinderGeometry(4.56, 4.56, 40, 48, 1, true, -Math.PI / 2, Math.PI),
    metal("#1f2329", 0.1, 0.8),
  );
  tiles.position.y = 92;
  ship.add(tiles);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 1.6, 48), metal("#3b3f46"));
  band.position.y = 71;
  ship.add(band);
  const flap = (y: number, h: number, w: number, angle: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), metal("#2a2e34", 0.2, 0.7));
    mesh.position.set(Math.cos(angle) * (4.5 + w / 2), y, Math.sin(angle) * (4.5 + w / 2));
    mesh.rotation.y = -angle;
    ship.add(mesh);
  };
  for (const angle of [0, Math.PI]) {
    flap(110, 7, 2.5, angle);
    flap(78, 11, 3.5, angle);
  }
  for (const angle of [0.78, 2.36, 3.93, 5.5]) flap(67, 3.5, 2.6, angle);
  ship.position.y = -60.5;
  const scaled = new THREE.Group();
  scaled.add(ship);
  scaled.scale.setScalar(2 / 121);
  const group = new THREE.Group();
  group.add(scaled);
  return {
    group,
    tick: (t) => {
      scaled.rotation.y = t * 0.15;
    },
  };
}

export function buildModel(thing: Thing): Model {
  const micro = MICRO[thing.key] ?? EARTHLY[thing.key];
  if (micro) return micro(thing);
  switch (thing.kind) {
    case "planet":
      return planet(thing);
    case "rock":
    case "small":
      return rock(thing);
    case "star":
      return star(thing);
    case "neutron":
      return neutronStar(thing);
    case "bh":
      return blackHole();
    case "galaxy":
      return galaxy(thing);
    case "region":
      return region(thing);
    case "human":
      return person();
    case "iss":
      return spaceStation();
    case "own":
      return ownRing(thing);
    default:
      return rocket();
  }
}
