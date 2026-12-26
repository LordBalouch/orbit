/* ORBIT, theme: sizes. The small things, from the Planck length up to a sugar cube, as 3D
   models one unit in radius. The quantum things are drawn as ideas, not pictures: nobody has
   seen space foam or a string, and an electron or a quark has no size anyone has measured. */

import * as THREE from "three";
import { NOISE_GLSL } from "../shared/noise-glsl.ts";
import {
  canvasTexture,
  direction,
  glow,
  lumpy,
  metal,
  pointCloud,
  seeded,
  shell,
  SPHERE,
  type Model,
  type Random,
} from "./model-kit.ts";
import type { Thing } from "./things.ts";

const Y = new THREE.Vector3(0, 1, 0);

/** The whole of a group scaled and moved so it is centred and one unit in radius across x. */
function fit(object: THREE.Object3D): THREE.Group {
  const box = new THREE.Box3().setFromObject(object);
  const centre = box.getCenter(new THREE.Vector3());
  const half = box.getSize(new THREE.Vector3()).x / 2;
  object.position.sub(centre);
  const outer = new THREE.Group();
  outer.add(object);
  outer.scale.setScalar(1 / half);
  return outer;
}

/** A capsule from one point to another. */
function limb(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  material: THREE.Material,
): THREE.Mesh {
  const along = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, along.length(), 6, 12), material);
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(Y, along.normalize());
  return mesh;
}

/** Points spread evenly over a sphere (a Fibonacci spiral). */
function evenly(count: number): THREE.Vector3[] {
  return Array.from({ length: count }, (_, k) => {
    const y = 1 - (2 * (k + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    const a = k * Math.PI * (3 - Math.sqrt(5));
    return new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a));
  });
}

/** Turning slowly round its own axis, tipped towards us. */
const spinning =
  (inner: THREE.Object3D, speed = 0.15, tilt = 0.3): Model["tick"] =>
  (t) => {
    inner.rotation.set(tilt, t * speed, 0);
  };

// ---------- the quantum scale ----------
/** Space at the Planck length, perhaps a foam of bubbles coming and going. */
function foam(thing: Thing): Model {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(thing.color) } },
    vertexShader: `uniform float uTime; varying vec3 vN; varying vec3 vV; varying float vH; ${NOISE_GLSL}
      void main(){ float h = snoise(position * 2.2 + uTime * .5) * .5 + snoise(position * 5. - uTime * .8) * .25;
        vH = h; vec3 p = position * (1. + .3 * h); vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(p, 1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; varying vec3 vN; varying vec3 vV; varying float vH;
      void main(){ float rim = pow(1. - abs(dot(normalize(vN), normalize(vV))), 1.8);
        gl_FragColor = vec4(uColor * (.06 + rim * .75 + max(vH, 0.) * .35), 1.); }`,
  });
  const random = seeded(thing.key);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(SPHERE, material));
  for (let k = 0; k < 9; k++) {
    const bubble = new THREE.Mesh(SPHERE, material);
    bubble.scale.setScalar(0.18 + random() * 0.3);
    bubble.position.copy(direction(random).multiplyScalar(random() * 0.6));
    group.add(bubble);
  }
  return {
    group,
    tick: (t) => {
      material.uniforms.uTime.value = t;
      group.children.forEach((bubble, k) => {
        if (k) bubble.scale.setScalar(0.2 + 0.25 * Math.abs(Math.sin(t * 0.7 + k * 1.9)));
      });
    },
  };
}

/** A closed string, ringing. */
function vibratingString(thing: Thing): Model {
  const count = 1200;
  const zeros = Array.from({ length: count * 3 }, () => 0);
  const c = new THREE.Color(thing.color);
  const cloud = pointCloud(
    zeros,
    zeros.map((_, k) => [c.r, c.g, c.b][k % 3]),
    Array.from({ length: count }, () => 2.6),
    0.9,
  );
  const position = cloud.points.geometry.getAttribute("position") as THREE.BufferAttribute;
  const loop = new THREE.Group();
  loop.add(cloud.points);
  loop.rotation.set(0.9, 0, 0.2);
  const group = new THREE.Group();
  group.add(loop, glow(thing.color, 1.2, 0.25));
  return {
    group,
    tick: (t, px) => {
      for (let k = 0; k < count; k++) {
        const a = (k / count) * Math.PI * 2;
        const r = 0.8 + 0.12 * Math.sin(5 * a + 3 * t) + 0.06 * Math.sin(9 * a - 5 * t + 1);
        position.setXYZ(
          k,
          r * Math.cos(a),
          0.22 * Math.sin(3 * a + 2 * t) + 0.08 * Math.sin(7 * a - 4 * t),
          r * Math.sin(a),
        );
      }
      position.needsUpdate = true;
      cloud.show(px);
    },
  };
}

/** A particle with no known size: a glowing ball as big as the limit. Quarks change colour, as
    their colour charge does. */
function point(thing: Thing): Model {
  const material = new THREE.MeshBasicMaterial({ color: thing.color });
  const halo = glow(thing.color, 4.2, 0.9);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(SPHERE, material), halo);
  const colours = ["#f87171", "#4ade80", "#60a5fa"].map((h) => new THREE.Color(h));
  return {
    group,
    tick: (t) => {
      halo.scale.setScalar(4.2 * (1 + 0.08 * Math.sin(t * 3)));
      if (thing.key !== "quark") return;
      const f = (t * 0.5) % 3;
      const k = Math.floor(f);
      material.color.copy(colours[k]).lerp(colours[(k + 1) % 3], Math.max(0, (f - k) * 3 - 2));
      halo.material.color.copy(material.color);
    },
  };
}

/** Three quarks in a cloud of gluons, joined by strings of the strong force. */
function proton(thing: Thing): Model {
  const random = seeded(thing.key);
  const colours = ["#ef4444", "#22c55e", "#3b82f6"].map((h) => new THREE.Color(h));
  const quarks = colours.map((colour, k) => {
    const a = (k / 3) * Math.PI * 2;
    const mesh = new THREE.Mesh(SPHERE, new THREE.MeshBasicMaterial({ color: colour }));
    mesh.scale.setScalar(0.13);
    mesh.position.set(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0);
    mesh.add(glow(colour, 7, 0.9));
    return mesh;
  });
  const positions: number[] = [];
  const colors: number[] = [];
  const sizes: number[] = [];
  const v = new THREE.Vector3();
  const c = new THREE.Color();
  for (let k = 0; k < 3000; k++) {
    if (k < 900) {
      // Along the strings from the middle to each quark.
      const q = quarks[k % 3].position;
      v.copy(q).multiplyScalar(random());
      v.add(direction(random).multiplyScalar(0.05));
      c.copy(colours[k % 3]).lerp(new THREE.Color("#ffffff"), 0.4);
    } else {
      direction(random, v).multiplyScalar(Math.sqrt(-Math.log(1 - random() * 0.98)) * 0.45);
      c.copy(colours[k % 3]).lerp(new THREE.Color("#fde68a"), 0.5);
    }
    positions.push(v.x, v.y, v.z);
    colors.push(c.r, c.g, c.b);
    sizes.push(0.8 + random());
  }
  const gluons = pointCloud(positions, colors, sizes, 0.9);
  const inner = new THREE.Group();
  inner.add(gluons.points, ...quarks);
  const group = new THREE.Group();
  group.add(inner, shell(thing.color, 0.55, false, 1));
  return {
    group,
    tick: (t, px) => {
      inner.rotation.set(0.4 * Math.sin(t * 0.3), t * 0.25, 0.2);
      quarks.forEach((q, k) => {
        const a = (k / 3) * Math.PI * 2 + 0.15 * Math.sin(t * 2.3 + k);
        const r = 0.42 + 0.05 * Math.sin(t * 3.1 + k * 2);
        q.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.06 * Math.sin(t * 2 + k));
      });
      gluons.show(px);
    },
  };
}

/** 79 protons and 118 neutrons, packed tightly in a ball: thrown in at random, then pushed
    apart until no two overlap. */
function nucleus(thing: Thing): Model {
  const random = seeded(thing.key);
  const count = 197;
  const outer = Math.cbrt(count) * 0.5 * 1.12; // in nucleon diameters
  const balls = Array.from({ length: count }, () =>
    direction(random).multiplyScalar(Math.cbrt(random()) * (outer - 0.5)),
  );
  const push = new THREE.Vector3();
  for (let round = 0; round < 80; round++) {
    for (let i = 0; i < count; i++)
      for (let j = i + 1; j < count; j++) {
        push.subVectors(balls[j], balls[i]);
        const d = push.length();
        if (d >= 1 || d === 0) continue;
        push.multiplyScalar((1 - d) / d / 2);
        balls[j].add(push);
        balls[i].sub(push);
      }
    for (const ball of balls) if (ball.length() > outer - 0.5) ball.setLength(outer - 0.5);
  }
  const mesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 24, 16),
    new THREE.MeshStandardMaterial({ roughness: 0.4 }),
    count,
  );
  const red = new THREE.Color("#ef4444");
  const grey = new THREE.Color("#94a3b8");
  const m = new THREE.Matrix4();
  const s = 0.5 / outer;
  balls.forEach((ball, k) => {
    mesh.setMatrixAt(k, m.makeScale(s, s, s).setPosition(ball.clone().divideScalar(outer)));
    mesh.setColorAt(k, random() < 79 / count ? red : grey);
  });
  const group = new THREE.Group();
  group.add(mesh);
  return { group, tick: spinning(mesh, 0.12) };
}

/** Hydrogen: the electron as a cloud, densest where it is most likely to be found. */
function hydrogen(thing: Thing): Model {
  const random = seeded(thing.key);
  const positions: number[] = [];
  const colors: number[] = [];
  const sizes: number[] = [];
  const v = new THREE.Vector3();
  const c = new THREE.Color();
  for (let k = 0; k < 16000; k++) {
    // r²·e^(−2r) in Bohr radii: the sum of three exponentials of mean 1/2.
    const r = -0.5 * Math.log((1 - random()) * (1 - random()) * (1 - random()));
    if (r > 2.4) continue;
    direction(random, v).multiplyScalar(r);
    positions.push(v.x, v.y, v.z);
    c.set(thing.color).lerp(new THREE.Color("#ffffff"), Math.max(0, 0.6 - r * 0.3));
    colors.push(c.r, c.g, c.b);
    sizes.push(1.2 + random() * 1.2);
  }
  const cloud = pointCloud(positions, colors, sizes, 1.1);
  const group = new THREE.Group();
  group.add(cloud.points, glow(thing.color, 3, 0.3), glow("#fb7185", 0.08, 1));
  return {
    group,
    tick: (t, px) => {
      cloud.points.rotation.y = t * 0.05;
      cloud.show(px);
    },
  };
}

// ---------- molecules ----------
function water(): Model {
  const molecule = new THREE.Group();
  const atom = (r: number, colour: string, x: number, y: number) => {
    const mesh = new THREE.Mesh(SPHERE, metal(colour, 0.05, 0.3));
    mesh.scale.setScalar(r);
    mesh.position.set(x, y, 0);
    molecule.add(mesh);
  };
  // In ångström: bonds 0.96 long at 104.5°, atoms as big as their van der Waals radii.
  const half = (104.5 / 2) * (Math.PI / 180);
  atom(1.52, "#ef4444", 0, 0);
  for (const side of [-1, 1])
    atom(1.2, "#f1f5f9", side * 0.96 * Math.sin(half), -0.96 * Math.cos(half));
  const fitted = fit(molecule);
  const group = new THREE.Group();
  group.add(fitted);
  return { group, tick: spinning(fitted, 0.25, 0.2) };
}

/** C₆₀: the corners of a truncated icosahedron, cut from an icosahedron a third of the way
    along each edge. */
function buckyball(): Model {
  const ico = new THREE.IcosahedronGeometry(1, 0).getAttribute("position");
  const corners: THREE.Vector3[] = [];
  for (let k = 0; k < ico.count; k++) {
    const p = new THREE.Vector3().fromBufferAttribute(ico, k);
    if (!corners.some((q) => q.distanceTo(p) < 1e-4)) corners.push(p);
  }
  const edge = Math.min(
    ...corners.flatMap((a, i) => corners.slice(i + 1).map((b) => a.distanceTo(b))),
  );
  const atoms: THREE.Vector3[] = [];
  corners.forEach((a, i) =>
    corners.slice(i + 1).forEach((b) => {
      if (a.distanceTo(b) > edge * 1.01) return;
      atoms.push(a.clone().lerp(b, 1 / 3), a.clone().lerp(b, 2 / 3));
    }),
  );
  const radius = atoms[0].length();
  for (const a of atoms) a.multiplyScalar(0.8 / radius);
  const bond = atoms[0].distanceTo(atoms[1]);
  const pairs: [THREE.Vector3, THREE.Vector3][] = [];
  atoms.forEach((a, i) =>
    atoms.slice(i + 1).forEach((b) => {
      if (a.distanceTo(b) < bond * 1.05) pairs.push([a, b]);
    }),
  );
  const balls = new THREE.InstancedMesh(SPHERE, metal("#374151", 0.3, 0.35), atoms.length);
  const sticks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(1, 1, 1, 12),
    metal("#9ca3af", 0.2, 0.4),
    pairs.length,
  );
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const along = new THREE.Vector3();
  atoms.forEach((a, k) => balls.setMatrixAt(k, m.makeScale(0.14, 0.14, 0.14).setPosition(a)));
  pairs.forEach(([a, b], k) => {
    along.subVectors(b, a);
    q.setFromUnitVectors(Y, along.clone().normalize());
    m.compose(
      a.clone().add(b).multiplyScalar(0.5),
      q,
      new THREE.Vector3(0.04, along.length(), 0.04),
    );
    sticks.setMatrixAt(k, m);
  });
  const molecule = new THREE.Group();
  molecule.add(balls, sticks);
  const group = new THREE.Group();
  group.add(molecule);
  return { group, tick: spinning(molecule, 0.2) };
}

/** DNA: two backbones in a right-handed helix, 2 nm across and 3.4 nm a turn, with ten and a
    half base pairs a turn. */
function dna(): Model {
  const turn = 3.4;
  const pairsPerTurn = 10.5;
  const groove = 2.4; // the second strand is not opposite the first: the grooves differ in width
  const radius = 0.9;
  const at = (y: number, offset: number) => {
    const a = (y / turn) * Math.PI * 2 + offset;
    return new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius);
  };
  const helix = new THREE.Group();
  const backbones = ["#60a5fa", "#a78bfa"];
  [0, groove].forEach((offset, k) => {
    const points = Array.from({ length: 120 }, (_, j) => at(-1.75 + (3.5 * j) / 119, offset));
    helix.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 240, 0.13, 12),
        metal(backbones[k], 0.1, 0.35),
      ),
    );
  });
  const bases = [
    ["#f59e0b", "#ef4444"],
    ["#22c55e", "#3b82f6"],
  ];
  const random = seeded("dna");
  const step = turn / pairsPerTurn;
  for (let y = -1.65; y <= 1.65; y += step) {
    const a = at(y, 0);
    const b = at(y, groove);
    const middle = a.clone().lerp(b, 0.5);
    const [one, two] = bases[random() < 0.5 ? 0 : 1];
    const flip = random() < 0.5;
    helix.add(limb(a, middle, 0.07, metal(flip ? one : two, 0.1, 0.4)));
    helix.add(limb(middle, b, 0.07, metal(flip ? two : one, 0.1, 0.4)));
  }
  const tipped = new THREE.Group();
  tipped.add(helix);
  tipped.rotation.z = 1.15;
  const group = new THREE.Group();
  group.add(tipped);
  return {
    group,
    tick: (t) => {
      helix.rotation.y = t * 0.3;
    },
  };
}

/** Haemoglobin: four folded chains (two α, two β), each holding an iron atom in its haem. */
function hemoglobin(thing: Thing): Model {
  const molecule = new THREE.Group();
  const corners = [
    [1, 1, 1],
    [-1, -1, 1],
    [-1, 1, -1],
    [1, -1, -1],
  ];
  corners.forEach(([x, y, z], k) => {
    const chain = new THREE.Mesh(
      lumpy(`${thing.key}${k}`, k % 2 ? "#f97316" : "#dc2626", {}, 0),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
    );
    chain.scale.setScalar(0.55);
    chain.position.set(x, y, z).multiplyScalar(0.27);
    const iron = glow("#fde68a", 0.5, 0.9);
    iron.position.set(x, y, z).multiplyScalar(0.18);
    chain.add(iron);
    molecule.add(chain);
  });
  const group = new THREE.Group();
  group.add(molecule);
  return { group, tick: spinning(molecule, 0.18) };
}

// ---------- life ----------
/** A coronavirus: an envelope with spikes standing out of it. */
function virus(thing: Thing): Model {
  const envelope = new THREE.Mesh(
    lumpy(thing.key, thing.color, {}, 0),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
  );
  envelope.scale.setScalar(0.76);
  const spots = evenly(64);
  const stalks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.022, 0.03, 0.16, 8),
    metal("#b91c1c", 0, 0.6),
    spots.length,
  );
  const heads = new THREE.InstancedMesh(SPHERE, metal("#ef4444", 0, 0.5), spots.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  spots.forEach((n, k) => {
    q.setFromUnitVectors(Y, n);
    m.compose(n.clone().multiplyScalar(0.82), q, new THREE.Vector3(1, 1, 1));
    stalks.setMatrixAt(k, m);
    m.compose(n.clone().multiplyScalar(0.92), q, new THREE.Vector3(0.065, 0.085, 0.065));
    heads.setMatrixAt(k, m);
  });
  const dots = evenly(140);
  const proteins = new THREE.InstancedMesh(SPHERE, metal("#fbbf24", 0, 0.5), dots.length);
  dots.forEach((n, k) => {
    const p = n.clone().applyAxisAngle(Y, 0.3).multiplyScalar(0.76);
    proteins.setMatrixAt(k, m.makeScale(0.03, 0.03, 0.03).setPosition(p));
  });
  const particle = new THREE.Group();
  particle.add(envelope, stalks, heads, proteins);
  const group = new THREE.Group();
  group.add(particle);
  return { group, tick: spinning(particle, 0.15) };
}

/** E. coli: a rod 2 µm long and 0.5 µm thick, with hairs (pili) and whipping tails. */
function bacterium(thing: Thing): Model {
  const random = seeded(thing.key);
  const cell = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.25, 1.5, 12, 32),
    new THREE.MeshStandardMaterial({
      color: thing.color,
      roughness: 0.45,
      emissive: new THREE.Color("#14532d"),
    }),
  );
  body.rotation.z = Math.PI / 2;
  cell.add(body);
  const pili = metal("#d1fae5", 0, 0.7);
  for (let k = 0; k < 70; k++) {
    const x = (random() * 2 - 1) * 0.75;
    const a = random() * Math.PI * 2;
    const n = new THREE.Vector3(0, Math.cos(a), Math.sin(a));
    const from = new THREE.Vector3(x, 0, 0).addScaledVector(n, 0.24);
    cell.add(limb(from, from.clone().addScaledVector(n, 0.12), 0.006, pili));
  }
  const tails = new THREE.Group();
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    const phase = random() * 6;
    const points = Array.from({ length: 40 }, (_, j) => {
      const s = j / 39;
      return new THREE.Vector3(
        -0.9 - s * 1.2,
        Math.cos(a) * (0.12 + s * 0.2) + 0.06 * Math.sin(s * 14 + phase),
        Math.sin(a) * (0.12 + s * 0.2) + 0.06 * Math.cos(s * 14 + phase),
      );
    });
    tails.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 80, 0.012, 6),
        pili,
      ),
    );
  }
  cell.add(tails);
  cell.position.x = 0.6;
  const group = new THREE.Group();
  group.add(cell);
  return {
    group,
    tick: (t) => {
      tails.rotation.x = t * 2;
      cell.rotation.set(0.3, 0.4 * Math.sin(t * 0.3), 0.1);
    },
  };
}

/** Half the thickness of a red blood cell in µm, x from the middle (0) to the rim (1): Evans
    and Fung's fit to their measurements (1972). */
const cellHalf = (x: number) =>
  0.5 * Math.sqrt(Math.max(0, 1 - x * x)) * (0.81 + 7.83 * x * x - 4.39 * x ** 4);

/** A red blood cell, its shape as Evans and Fung measured it. */
function bloodCell(thing: Thing): Model {
  const R = 3.91;
  const profile: THREE.Vector2[] = [];
  const n = 48;
  // From the middle of the underside out to the rim and back in over the top.
  for (let i = 0; i <= n; i++) {
    const x = Math.sin((Math.PI / 2) * (i / n));
    profile.push(new THREE.Vector2(x, -cellHalf(x) / R));
  }
  for (let i = n - 1; i >= 0; i--) {
    const x = Math.sin((Math.PI / 2) * (i / n));
    profile.push(new THREE.Vector2(x, cellHalf(x) / R));
  }
  const cell = new THREE.Mesh(
    new THREE.LatheGeometry(profile, 96),
    new THREE.MeshStandardMaterial({ color: thing.color, roughness: 0.35 }),
  );
  const group = new THREE.Group();
  group.add(cell);
  return { group, tick: spinning(cell, 0.12, 0.95) };
}

// ---------- small but visible ----------
/** A piece of a hair, with the overlapping scales of its cuticle. */
function hair(thing: Thing): Model {
  const strand = new THREE.Group();
  const material = metal(thing.color, 0.05, 0.4);
  for (let k = 0; k < 12; k++) {
    const scale = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.07, 0.34, 48), material);
    scale.position.y = -1.8 + k * 0.32;
    strand.add(scale);
  }
  // Pointing nearly at us, so the cut end shows how thick it is.
  const group = new THREE.Group();
  group.add(strand);
  return {
    group,
    tick: (t) => {
      strand.rotation.set(1.15 + 0.1 * Math.sin(t * 0.4), 0, 0.5 + 0.15 * Math.sin(t * 0.3));
    },
  };
}

/** An insect's body, built of shiny blobs. */
function insect(thing: Thing) {
  const shiny = metal(thing.color, 0.15, 0.3);
  const bug = new THREE.Group();
  const blob = (x: number, y: number, sx: number, sy: number, sz: number) => {
    const mesh = new THREE.Mesh(SPHERE, shiny);
    mesh.position.set(x, y, 0);
    mesh.scale.set(sx, sy, sz);
    bug.add(mesh);
  };
  return { bug, blob, shiny };
}

function legs(
  bug: THREE.Group,
  material: THREE.Material,
  hips: readonly number[],
  length: number,
  hind: number,
) {
  hips.forEach((x, k) => {
    const reach = k === hips.length - 1 ? hind : 1;
    for (const side of [-1, 1]) {
      const hip = new THREE.Vector3(x, -0.02, side * 0.08);
      const knee = new THREE.Vector3(x + (k - 1) * 0.2 * reach, 0.18 * reach, side * 0.35 * length);
      const foot = new THREE.Vector3(
        x + (k - 1) * 0.42 * reach,
        -0.38,
        side * 0.6 * length * reach,
      );
      bug.add(limb(hip, knee, 0.025, material), limb(knee, foot, 0.02, material));
    }
  });
}

/** An ant: head, thorax and gaster on a thin waist, six legs and elbowed feelers. */
function ant(thing: Thing): Model {
  const { bug, blob, shiny } = insect(thing);
  blob(0.78, 0.06, 0.24, 0.2, 0.2);
  blob(0.3, 0.04, 0.3, 0.12, 0.12);
  blob(-0.05, 0.02, 0.07, 0.08, 0.07);
  blob(-0.48, 0.05, 0.38, 0.27, 0.27);
  legs(bug, shiny, [0.42, 0.3, 0.16], 1, 1.15);
  for (const side of [-1, 1]) {
    const base = new THREE.Vector3(0.95, 0.18, side * 0.08);
    const elbow = new THREE.Vector3(1.05, 0.48, side * 0.2);
    const tip = new THREE.Vector3(1.32, 0.42, side * 0.32);
    bug.add(limb(base, elbow, 0.015, shiny), limb(elbow, tip, 0.013, shiny));
  }
  const fitted = fit(bug);
  const group = new THREE.Group();
  group.add(fitted);
  return { group, tick: spinning(fitted, 0.2, 0.35) };
}

/** A flea: flattened from the sides, with long, strong hind legs to jump with. */
function flea(thing: Thing): Model {
  const { bug, blob, shiny } = insect(thing);
  blob(0, 0.05, 0.75, 0.48, 0.3);
  blob(0.72, 0.02, 0.22, 0.2, 0.16);
  legs(bug, shiny, [0.55, 0.2, -0.2], 0.8, 1.7);
  const fitted = fit(bug);
  const group = new THREE.Group();
  group.add(fitted);
  return { group, tick: spinning(fitted, 0.2, 0.3) };
}

/** A sugar cube, its faces rough with crystals. */
function sugarCube(thing: Thing): Model {
  const random: Random = seeded(thing.key);
  const grain = canvasTexture(512, (g) => {
    g.fillStyle = "#e5e7eb";
    g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 2600; k++) {
      const v = 200 + Math.floor(random() * 55);
      g.fillStyle = `rgb(${v},${v},${v + 2})`;
      g.fillRect(random() * 512, random() * 512, 3 + random() * 9, 3 + random() * 9);
    }
  });
  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(2, 2, 2),
    new THREE.MeshStandardMaterial({
      color: thing.color,
      map: grain,
      bumpMap: grain,
      bumpScale: 3,
      roughness: 0.85,
    }),
  );
  const group = new THREE.Group();
  group.add(cube);
  return { group, tick: spinning(cube, 0.12, 0.5) };
}

export const MICRO: Readonly<Record<string, (thing: Thing) => Model>> = {
  planck: foam,
  string: vibratingString,
  electron: point,
  quark: point,
  proton,
  "gold-nucleus": nucleus,
  hydrogen,
  water,
  buckyball,
  dna,
  hemoglobin,
  virus,
  bacterium,
  "red-blood-cell": bloodCell,
  hair,
  flea,
  ant,
  "sugar-cube": sugarCube,
};
