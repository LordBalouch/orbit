/* ORBIT, theme: the cosmic calendar. Walking on the calendar floor yourself, at eye height: the
   arrow keys or WASD to walk and turn, Shift to run, and the mouse dragged to look around. */

import type * as THREE from "three";

const EYE = 1.65; // metres
const WALK = 1.4; // metres a second
const RUN = 4.2;
const TURN = 1.9; // radians a second
/** Forward and turn for each key. */
const KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [1, 0],
  KeyW: [1, 0],
  ArrowDown: [-1, 0],
  KeyS: [-1, 0],
  ArrowLeft: [0, -1],
  KeyA: [0, -1],
  ArrowRight: [0, 1],
  KeyD: [0, 1],
};

interface Bounds {
  left: number;
  right: number;
  far: number;
  near: number;
}

export function setupWalker(
  camera: THREE.PerspectiveCamera,
  canvas: HTMLCanvasElement,
  bounds: () => Bounds,
  moved: (x: number, z: number, metres: number) => void,
) {
  let on = false;
  let x = 0;
  let z = 0;
  let yaw = 0;
  let pitch = -0.2;
  let metres = 0;
  let run = false;
  const held = new Set<string>();

  addEventListener("keydown", (e) => {
    if (!on) return;
    if (e.code in KEYS) {
      held.add(e.code);
      e.preventDefault();
    }
    if (e.key === "Shift") run = true;
  });
  addEventListener("keyup", (e) => {
    held.delete(e.code);
    if (e.key === "Shift") run = false;
  });
  addEventListener("blur", () => held.clear());
  let dragging = false;
  canvas.addEventListener("pointerdown", () => {
    dragging = on;
  });
  addEventListener("pointerup", () => {
    dragging = false;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!on || !dragging) return;
    yaw += e.movementX * 0.005;
    pitch = Math.max(-1.3, Math.min(0.9, pitch - e.movementY * 0.004));
  });

  /** Where the eye looks, a metre ahead. */
  const ahead = () => ({
    x: x + Math.sin(yaw) * Math.cos(pitch),
    y: EYE + Math.sin(pitch),
    z: z - Math.cos(yaw) * Math.cos(pitch),
  });
  const place = () => {
    camera.position.set(x, EYE, z);
    const a = ahead();
    camera.lookAt(a.x, a.y, a.z);
  };

  return {
    active: () => on,
    /** Stand at a place, facing along yaw (0 is away from the viewer, π/2 to the right). */
    start(atX: number, atZ: number, facing: number): void {
      on = true;
      [x, z, yaw, pitch, metres] = [atX, atZ, facing, -0.2, 0];
      held.clear();
      place();
      moved(x, z, 0);
    },
    /** Stop, and give a point on the floor ahead to look at. */
    stop(): { x: number; z: number } {
      on = false;
      held.clear();
      return { x: x + Math.sin(yaw) * 3, z: z - Math.cos(yaw) * 3 };
    },
    step(dt: number): void {
      let forward = 0;
      let turn = 0;
      for (const code of held) {
        forward += KEYS[code][0];
        turn += KEYS[code][1];
      }
      yaw += Math.sign(turn) * TURN * dt;
      const speed = Math.sign(forward) * (run ? RUN : WALK) * dt;
      if (speed) {
        const b = bounds();
        const nx = Math.max(b.left, Math.min(b.right, x + Math.sin(yaw) * speed));
        const nz = Math.max(b.far, Math.min(b.near, z - Math.cos(yaw) * speed));
        metres += Math.hypot(nx - x, nz - z);
        [x, z] = [nx, nz];
        moved(x, z, metres);
      }
      place();
    },
  };
}
