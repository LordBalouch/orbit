/* ORBIT, theme: sizes. "Lay it over Norway": a thing from 5 km to the Sun drawn as a circle on
   the map round a Norwegian city, with the coasts and borders from level 1, so its size is
   something you know. Click the map to move it. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Thing } from "./things.ts";
import {
  CENTRES,
  CITIES,
  HALF_ROUND_KM,
  project,
  reachText,
  unproject,
  viewHalfKm,
  type Place,
} from "./over-map.ts";

interface Lines {
  coast: number[][];
  norway: number[][];
  borders: number[][];
}

/** The things it is drawn for: round enough and in range (not the mountains, or Norway itself). */
export const canOverlay = (thing: Thing): boolean =>
  thing.size >= 5e3 && thing.size <= 1.5e9 && thing.kind !== "earthly";

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;

export function setupOverNorway(): (thing: Thing) => void {
  const overlay = $<HTMLElement>("#over");
  const canvas = $<HTMLCanvasElement>("#over-map");
  const picker = $<HTMLSelectElement>("#over-place");
  const title = $<HTMLElement>("#over-h");
  const text = $<HTMLElement>("#over-text");
  const g = canvas.getContext("2d") as CanvasRenderingContext2D;
  let lines: Lines | null = null;
  let loading = false;
  let thing: Thing | null = null;
  let centre: Place = CENTRES[0];

  picker.innerHTML = CENTRES.map((c, i) => `<option value="${i}">${c.name}</option>`).join("");

  function draw(): void {
    if (!thing) return;
    const size = Math.min(640, Math.round(Math.min(innerWidth * 0.84, innerHeight * 0.56)));
    const ratio = devicePixelRatio || 1;
    canvas.width = size * ratio;
    canvas.height = size * ratio;
    canvas.style.width = canvas.style.height = `${size}px`;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    const radiusKm = thing.size / 2000;
    const half = viewHalfKm(radiusKm);
    const s = size / 2 / half; // px per km
    const at = (x: number, y: number) => [size / 2 + x * s, size / 2 - y * s] as const;
    g.fillStyle = "#06121f";
    g.fillRect(0, 0, size, size);

    const path = (ring: readonly number[], close: boolean) => {
      g.beginPath();
      let down = false;
      let last: readonly [number, number] | null = null;
      for (let i = 0; i < ring.length; i += 2) {
        const p = project(centre, ring[i], ring[i + 1]);
        const far = !p || Math.hypot(p[0], p[1]) > half * 3;
        if (far || (last && p && Math.hypot(p[0] - last[0], p[1] - last[1]) > half)) {
          down = false;
          last = far ? null : p;
          continue;
        }
        const [x, y] = at(p[0], p[1]);
        if (down) g.lineTo(x, y);
        else g.moveTo(x, y);
        down = true;
        last = p;
      }
      if (close) g.closePath();
    };

    if (lines) {
      for (const ring of lines.norway) {
        path(ring, true);
        g.fillStyle = "rgba(77, 122, 84, 0.55)";
        g.fill();
      }
      g.lineWidth = 1;
      g.strokeStyle = "rgba(148, 197, 230, 0.7)";
      for (const ring of lines.coast) {
        path(ring, false);
        g.stroke();
      }
      g.strokeStyle = "rgba(148, 197, 230, 0.35)";
      g.setLineDash([3, 3]);
      for (const ring of lines.borders) {
        path(ring, false);
        g.stroke();
      }
      g.setLineDash([]);
    } else {
      g.fillStyle = "#cbd5e1";
      g.font = "13px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText(tr("Henter kartet …", "Loading the map …"), size / 2, size / 2);
    }

    // The thing: a circle true on the ground round the centre.
    if (radiusKm < HALF_ROUND_KM) {
      g.beginPath();
      const steps = 180;
      for (let k = 0; k <= steps; k++) {
        const a = (k / steps) * Math.PI * 2;
        const [x, y] = at(Math.sin(a) * radiusKm, Math.cos(a) * radiusKm);
        if (k) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.fillStyle = `${thing.color}55`;
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = thing.color;
      g.stroke();
    } else {
      g.fillStyle = `${thing.color}44`;
      g.fillRect(0, 0, size, size);
    }

    // The cities, with names where there is room.
    g.font = "12px system-ui, sans-serif";
    g.textAlign = "left";
    const placed: [number, number][] = [];
    for (const city of CITIES) {
      const p = project(centre, city.lon, city.lat);
      if (!p) continue;
      const [x, y] = at(p[0], p[1]);
      if (x < 4 || y < 4 || x > size - 4 || y > size - 4) continue;
      const main = city === centre;
      g.fillStyle = main ? "#fde68a" : "#e2e8f0";
      g.beginPath();
      g.arc(x, y, main ? 4 : 2.5, 0, Math.PI * 2);
      g.fill();
      if (placed.some(([u, v]) => Math.abs(u - x) < 70 && Math.abs(v - y) < 16)) continue;
      placed.push([x, y]);
      g.fillStyle = main ? "#fde68a" : "#cbd5e1";
      g.fillText(city.name, x + 6, y + 4);
    }

    // A scale bar of a round length.
    const want = half / 3;
    const step = 10 ** Math.floor(Math.log10(want));
    let bar = step;
    for (const m of [2, 5]) if (m * step <= want) bar = m * step;
    const barPx = bar * s;
    g.strokeStyle = "#e2e8f0";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(16, size - 18);
    g.lineTo(16 + barPx, size - 18);
    g.stroke();
    g.fillStyle = "#e2e8f0";
    g.fillText(`${new Intl.NumberFormat(LOCALE).format(bar)} km`, 16, size - 26);

    title.textContent = tr(`${thing.name} over Norge`, `${thing.name} over Norway`);
    text.textContent = reachText(centre, radiusKm);
  }

  async function load(): Promise<void> {
    if (lines || loading) return;
    loading = true;
    try {
      const response = await fetch("data/earth/lines.json");
      lines = (await response.json()) as Lines;
    } catch {
      text.textContent = tr("Fant ikke kartet.", "Could not load the map.");
    }
    loading = false;
    draw();
  }

  picker.addEventListener("change", () => {
    centre = CENTRES[Number(picker.value)];
    draw();
  });
  canvas.addEventListener("click", (e) => {
    if (!thing) return;
    const r = canvas.getBoundingClientRect();
    const half = viewHalfKm(thing.size / 2000);
    const s = r.width / 2 / half;
    const [lon, lat] = unproject(
      centre,
      (e.clientX - r.left - r.width / 2) / s,
      -(e.clientY - r.top - r.height / 2) / s,
    );
    centre = { name: tr("stedet du klikket", "the place you clicked"), lon, lat };
    draw();
  });
  overlay.addEventListener("click", (e) => {
    const from = e.target as Element;
    if (from === overlay || from.closest("[data-close]")) overlay.hidden = true;
  });
  addEventListener("resize", () => {
    if (!overlay.hidden) draw();
  });

  return (next: Thing) => {
    thing = next;
    centre = CENTRES[Number(picker.value)] ?? CENTRES[0];
    overlay.hidden = false;
    draw();
    void load();
  };
}
