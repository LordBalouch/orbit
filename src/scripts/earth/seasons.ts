/* ORBIT: the seasons in real pictures. NASA's Blue Marble Next Generation has one picture of the
   whole Earth for each month of 2004, with the snow, the sea ice on the lakes and the green of
   the forests as they were that month (no clouds). The globe blends the two months either side
   of the clock's date, so the snow comes and goes as the year runs. The twelve pictures
   (public/img/earth/seasons/01–12.jpg, 2048×1024, about 440 kB each) load when first needed. */

import * as THREE from "three";
import type { OrbitScene } from "./scene.ts";

/**
 * Which two months a moment lies between, and how far from the first to the second (0–1). Each
 * picture belongs to the middle of its month, so 1 January is half-way between December and
 * January. Months are counted from 0 (January).
 */
export function monthBlend(t: number): [number, number, number] {
  const d = new Date(t),
    y = d.getUTCFullYear(),
    m = d.getUTCMonth();
  // The middle of month k of year y (k may run past the ends of the year).
  const middle = (k: number) => (Date.UTC(y, k, 1) + Date.UTC(y, k + 1, 1)) / 2;
  const a = t >= middle(m) ? m : m - 1;
  const f = (t - middle(a)) / (middle(a + 1) - middle(a));
  return [(a + 12) % 12, (a + 13) % 12, f];
}

export class Seasons {
  private scene: OrbitScene;
  private images: (HTMLImageElement | null)[] = Array.from({ length: 12 }, () => null);
  private a = new THREE.Texture();
  private b = new THREE.Texture();
  on = false;

  constructor(scene: OrbitScene) {
    this.scene = scene;
    for (const t of [this.a, this.b]) {
      t.minFilter = THREE.LinearFilter;
      t.generateMipmaps = false;
      t.colorSpace = THREE.NoColorSpace;
    }
  }

  /** How many of the twelve pictures have loaded. */
  get loaded() {
    return this.images.filter((im) => im?.complete && im.naturalWidth).length;
  }

  private load(m: number) {
    if (this.images[m]) return this.images[m];
    const im = new Image();
    im.decoding = "async";
    im.src = `img/earth/seasons/${String(m + 1).padStart(2, "0")}.jpg`;
    this.images[m] = im;
    return im;
  }

  setOn(on: boolean, t: number) {
    this.on = on;
    if (!on) {
      this.scene.setGround(null);
      return;
    }
    // The months nearest the date first, then the rest of the year in order.
    const [m] = monthBlend(t);
    for (let k = 0; k < 12; k++) this.load((m + k) % 12);
  }

  /** Each frame: the two months for the clock's date, once both pictures are there. */
  frame(t: number) {
    if (!this.on) return;
    const [m, n, f] = monthBlend(t);
    const ia = this.load(m),
      ib = this.load(n);
    if (!(ia.complete && ia.naturalWidth && ib.complete && ib.naturalWidth)) return;
    for (const [tex, im] of [
      [this.a, ia],
      [this.b, ib],
    ] as const) {
      if (tex.image !== im) {
        tex.image = im;
        tex.needsUpdate = true;
      }
    }
    this.scene.setGround(this.a, this.b, f);
  }
}
