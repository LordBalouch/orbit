/* ORBIT, theme: sizes. Things on the Earth to hold the big ones up against: a blue whale, a
   football pitch, the Eiffel Tower, Galdhøpiggen, Mount Everest and mainland Norway. Each is a
   3D model one unit in radius: across for the whale, the pitch and Norway, high for the tower
   and the mountains (from the ground at -1 to the top at 1). */

import * as THREE from "three";
import { canvasTexture, metal, seeded, type Model } from "./model-kit.ts";
import { NORWAY, norwayKm } from "./norway.ts";
import type { Thing } from "./things.ts";

const NORWAY_KM = 1778;

/** A blue whale, nose to tail 2 units: a body turned on a lathe, flippers and flukes. */
function whale(): Model {
  const skin = metal("#5d7d9c", 0.05, 0.6);
  const belly = metal("#9fb4c6", 0.05, 0.6);
  // Radius along the body, from the tail (0) to the nose (1).
  const profile: [number, number][] = [
    [0, 0.02],
    [0.08, 0.035],
    [0.25, 0.08],
    [0.45, 0.12],
    [0.62, 0.135],
    [0.78, 0.13],
    [0.9, 0.105],
    [0.97, 0.07],
    [1, 0],
  ];
  const points = profile.map(([t, r]) => new THREE.Vector2(r, t * 2 - 1));
  const body = new THREE.Mesh(new THREE.LatheGeometry(points, 48), skin);
  body.rotation.z = -Math.PI / 2; // the nose points to +x
  body.scale.set(1, 1, 0.85);
  const animal = new THREE.Group();
  animal.add(body);
  // The pale underside with its grooves, from the chin back to the navel.
  const throat = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.6, 8, 24), belly);
  throat.rotation.z = Math.PI / 2;
  throat.position.set(0.55, -0.07, 0);
  throat.scale.set(1, 1, 1.5);
  animal.add(throat);
  for (const side of [-1, 1]) {
    const flipper = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), skin);
    flipper.scale.set(0.14, 0.012, 0.035);
    flipper.position.set(0.42, -0.08, side * 0.14);
    flipper.rotation.set(0, side * 0.7, side * -0.4);
    animal.add(flipper);
  }
  const fluke = new THREE.Shape();
  fluke.moveTo(0, 0);
  fluke.quadraticCurveTo(-0.05, 0.12, -0.16, 0.24);
  fluke.quadraticCurveTo(-0.08, 0.14, -0.06, 0);
  fluke.quadraticCurveTo(-0.08, -0.14, -0.16, -0.24);
  fluke.quadraticCurveTo(-0.05, -0.12, 0, 0);
  const tail = new THREE.Mesh(new THREE.ShapeGeometry(fluke, 12), skin);
  (tail.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  tail.rotation.x = Math.PI / 2;
  const tailHolder = new THREE.Group();
  tailHolder.position.x = -0.98;
  tailHolder.add(tail);
  animal.add(tailHolder);
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 12), skin);
  dorsal.position.set(-0.5, 0.075, 0);
  dorsal.rotation.z = 0.6;
  animal.add(dorsal);
  const group = new THREE.Group();
  group.add(animal);
  return {
    group,
    tick: (t) => {
      animal.rotation.set(0.35, -0.5 + Math.sin(t * 0.25) * 0.25, Math.sin(t * 0.6) * 0.03);
      tailHolder.rotation.z = Math.sin(t * 1.2) * 0.25;
    },
  };
}

/** A football pitch, 105 by 68 m as at Ullevaal, with its lines and two goals. */
function pitch(): Model {
  const W = 105;
  const H = 68;
  const px = 10; // pixels per metre
  const texture = canvasTexture(
    W * px,
    (g) => {
      for (let i = 0; i < 14; i++) {
        g.fillStyle = i % 2 ? "#3f8a3a" : "#46963f";
        g.fillRect((i * W * px) / 14, 0, (W * px) / 14 + 1, H * px);
      }
      g.strokeStyle = "#f4f7f2";
      g.lineWidth = 0.12 * px;
      const m = (v: number) => v * px;
      g.strokeRect(m(0.5), m(0.5), m(W - 1), m(H - 1));
      g.beginPath();
      g.moveTo(m(W / 2), m(0.5));
      g.lineTo(m(W / 2), m(H - 0.5));
      g.stroke();
      g.beginPath();
      g.arc(m(W / 2), m(H / 2), m(9.15), 0, Math.PI * 2);
      g.stroke();
      for (const end of [0, 1]) {
        const x = (w: number) => (end ? m(W - 0.5 - w) : m(0.5));
        g.strokeRect(x(16.5), m(H / 2 - 20.16), m(16.5), m(40.32));
        g.strokeRect(x(5.5), m(H / 2 - 9.16), m(5.5), m(18.32));
        const spot = end ? W - 11 : 11;
        g.beginPath();
        g.arc(m(spot), m(H / 2), m(0.3), 0, Math.PI * 2);
        g.fillStyle = "#f4f7f2";
        g.fill();
        g.beginPath();
        g.arc(
          m(spot),
          m(H / 2),
          m(9.15),
          end ? Math.PI - 0.93 : -0.93,
          end ? Math.PI + 0.93 : 0.93,
        );
        g.stroke();
      }
    },
    H * px,
  );
  texture.anisotropy = 8;
  const field = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 }),
  );
  field.rotation.x = -Math.PI / 2;
  const ground = new THREE.Group();
  ground.add(field);
  const white = metal("#f8fafc", 0.1, 0.5);
  for (const side of [-1, 1]) {
    const goal = new THREE.Group();
    const post = new THREE.CylinderGeometry(0.06, 0.06, 2.44, 8);
    for (const z of [-3.66, 3.66]) {
      const mesh = new THREE.Mesh(post, white);
      mesh.position.set(0, 1.22, z);
      goal.add(mesh);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.32, 8), white);
    bar.rotation.x = Math.PI / 2;
    bar.position.y = 2.44;
    goal.add(bar);
    goal.position.x = side * (W / 2 - 0.5);
    ground.add(goal);
  }
  ground.scale.setScalar(2 / W);
  const group = new THREE.Group();
  group.add(ground);
  return {
    group,
    tick: (t) => {
      ground.rotation.set(0.75, Math.sin(t * 0.15) * 0.3, 0);
    },
  };
}

/** The Eiffel Tower, 330 m with its antennas: four lattice faces curving in, three platforms. */
function eiffel(): Model {
  const H = 330;
  // Half the width of the tower at each height, in metres.
  const half: [number, number][] = [
    [0, 62],
    [30, 46],
    [57, 34],
    [90, 24],
    [116, 18],
    [160, 12],
    [210, 8],
    [250, 5.5],
    [276, 4],
    [300, 2.5],
    [312, 0.8],
  ];
  const lattice = canvasTexture(
    128,
    (g) => {
      g.clearRect(0, 0, 128, 1024);
      g.strokeStyle = "#fff";
      g.lineWidth = 7;
      g.strokeRect(0, 0, 128, 1024);
      g.lineWidth = 3;
      for (let y = 0; y < 1024; y += 32) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(128, y + 32);
        g.moveTo(128, y);
        g.lineTo(0, y + 32);
        g.stroke();
      }
      // The great arch between the legs, near the ground.
      g.globalCompositeOperation = "destination-out";
      g.beginPath();
      g.ellipse(64, 1024, 48, 150, 0, Math.PI, 0);
      g.fill();
    },
    1024,
  );
  lattice.wrapS = THREE.RepeatWrapping;
  lattice.repeat.set(4, 1);
  const iron = new THREE.MeshStandardMaterial({
    color: "#8a6a4c",
    metalness: 0.4,
    roughness: 0.55,
    alphaMap: lattice,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
  });
  const profile = half.map(([y, w]) => new THREE.Vector2(w * Math.SQRT2, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 4), iron);
  body.rotation.y = Math.PI / 4;
  const tower = new THREE.Group();
  tower.add(body);
  const deck = metal("#7a5c40", 0.4, 0.6);
  for (const [y, w] of [
    [57, 36],
    [116, 19],
    [276, 4.5],
  ]) {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(w * 2, 4, w * 2), deck);
    floor.position.y = y;
    tower.add(floor);
  }
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, H - 312, 8), deck);
  antenna.position.y = (H + 312) / 2;
  tower.add(antenna);
  tower.position.y = -H / 2;
  const holder = new THREE.Group();
  holder.add(tower);
  holder.scale.setScalar(2 / H);
  const group = new THREE.Group();
  group.add(holder);
  return {
    group,
    tick: (t) => {
      holder.rotation.y = t * 0.1;
    },
  };
}

/** A mountain from the sea to its top: ridges, rock and snow above the snow line (0 to 1 of the
    way up). */
function mountain(key: string, snowLine: number, rock: string): Model {
  const random = seeded(key);
  const ridges = Array.from({ length: 5 }, () => ({
    angle: random() * Math.PI * 2,
    width: 0.25 + random() * 0.3,
    height: 0.12 + random() * 0.12,
  }));
  const geometry = new THREE.CylinderGeometry(0.02, 1, 2, 160, 60, true);
  const p = geometry.getAttribute("position") as THREE.BufferAttribute;
  const colors = new Float32Array(p.count * 3);
  const stone = new THREE.Color(rock);
  const snow = new THREE.Color("#f1f5f9");
  const grass = new THREE.Color("#4b6b3a");
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const up = (p.getY(i) + 1) / 2;
    const angle = Math.atan2(z, x);
    let r = Math.hypot(x, z);
    // Concave sides, ridges running down, and some roughness.
    let f = 1 - 0.35 * Math.sin(up * Math.PI) ** 1.5;
    for (const ridge of ridges) {
      const d = Math.atan2(Math.sin(angle - ridge.angle), Math.cos(angle - ridge.angle));
      f += ridge.height * Math.exp(-((d / ridge.width) ** 2)) * (1 - up);
    }
    // Roughness from the position alone, so the seam of the cylinder stays closed.
    f *= 1 + 0.04 * Math.sin(angle * 23 + up * 31) * Math.sin(angle * 11 - up * 17);
    r *= f;
    p.setXYZ(i, Math.cos(angle) * r, p.getY(i), Math.sin(angle) * r);
    const line = snowLine + (random() - 0.5) * 0.08 + Math.sin(angle * 7) * 0.03;
    if (up > line) c.copy(snow);
    else if (up < 0.12) c.copy(grass).lerp(stone, up / 0.12);
    else c.copy(stone).multiplyScalar(0.85 + random() * 0.3);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const peak = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }),
  );
  const holder = new THREE.Group();
  holder.add(peak);
  const group = new THREE.Group();
  group.add(holder);
  return {
    group,
    tick: (t) => {
      holder.rotation.set(0.15, t * 0.06, 0);
    },
  };
}

/** Mainland Norway as a flat slab, with its coast drawn in light. */
function norway(): Model {
  const scale = 2 / NORWAY_KM;
  const land = metal("#4d7a54", 0.05, 0.85);
  const coast = new THREE.LineBasicMaterial({ color: "#a7f3d0", transparent: true, opacity: 0.8 });
  const map = new THREE.Group();
  for (const ring of NORWAY) {
    const points: THREE.Vector2[] = [];
    for (let i = 0; i < ring.length; i += 2) {
      const [x, y] = norwayKm(ring[i], ring[i + 1]);
      points.push(new THREE.Vector2(x * scale, y * scale));
    }
    const shape = new THREE.Shape(points);
    const slab = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false });
    map.add(new THREE.Mesh(slab, land));
    const outline = new THREE.BufferGeometry().setFromPoints(
      points.map((q) => new THREE.Vector3(q.x, q.y, 0.021)),
    );
    map.add(new THREE.LineLoop(outline, coast));
  }
  const holder = new THREE.Group();
  holder.add(map);
  const group = new THREE.Group();
  group.add(holder);
  return {
    group,
    tick: (t) => {
      holder.rotation.set(-0.35 + Math.sin(t * 0.2) * 0.08, Math.sin(t * 0.13) * 0.25, 0);
    },
  };
}

/** The models of the things on the Earth, by key. */
export const EARTHLY: Readonly<Record<string, (thing: Thing) => Model>> = {
  whale,
  pitch,
  eiffel,
  galdhopiggen: (thing) => mountain(thing.key, 0.55, "#6b6660"),
  everest: (thing) => mountain(thing.key, 0.62, "#7a6a5c"),
  norway,
};
