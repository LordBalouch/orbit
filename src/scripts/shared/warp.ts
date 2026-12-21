/* ORBIT: the jump between levels. One zoom from the Earth out to the galaxies: zoom out past
   the edge of a level and you warp to the next one, zoom into the Sun (or the Earth) and you warp
   back in. Clicking a level in the menu warps too.

   The warp is a full-screen canvas of star streaks (moving outwards when you fly in, inwards when
   you pull out), a colour fringe and a flash. It plays on the page you leave; the next page
   starts in the middle of the warp, covers its loading with it, and then opens on a flight that
   continues the zoom. The scale at the bottom says how wide the screen is, in km, AU or light
   years, so the jump in scale reads as one zoom.

   Levels are named by their number on the zoom (see pages.ts). */

import type { PerspectiveCamera, Vector3 } from "three";
import { setupDockActions } from "./dock-actions.ts";
import { PREFERS_STILL } from "./environment.ts";
import { setupIntro } from "./intro.ts";
import { addLanguageButton, LOCALE, tr } from "./language.ts";
import { PAGES, pageAtZoom } from "./pages.ts";
import { setupParts } from "./parts.ts";
import { setupShare } from "./share.ts";
import { setupSound, whoosh } from "./sound.ts";
import { session } from "./storage.ts";

type Direction = "in" | "out";

interface WarpNote {
  dir: Direction;
  from: number;
  /** A level by its number on the zoom, or an address. */
  to: number | string;
  /** When the warp started, in ms since 1970. */
  t: number;
}

const STORAGE_KEY = "orbit-warp";
/** A warp older than this is stale: the next page opens normally. */
const FRESH_MS = 15000;
const metres = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const titleOf = (zoom: number | string) =>
  typeof zoom === "number" ? tr(...(pageAtZoom(zoom)?.title ?? ["", ""])) : "";
const zoomingText = (dir: Direction) =>
  dir === "out" ? tr("zoomer ut", "zooming out") : tr("zoomer inn", "zooming in");

// ---------- the streaks ----------

interface Streak {
  x: number;
  y: number;
  z: number;
}
interface Streaks {
  alpha: number;
  speed: number;
  /** 1 when flying in, -1 when pulling out. */
  dir: number;
  flash: number;
  run: boolean;
  start: () => void;
}

/** Three passes, each colour scaled a little differently from the centre: the fringe a lens
    gives at the edge of the field. */
const FRINGE: readonly (readonly [string, number])[] = [
  ["255, 90, 120", 1.0],
  ["120, 255, 200", 1.018],
  ["110, 160, 255", 1.036],
];
const STREAK_COUNT = 900;
let streaks: Streaks | null = null;

const randomStreak = (z: number): Streak => ({
  x: Math.random() * 2 - 1,
  y: Math.random() * 2 - 1,
  z,
});

function createStreaks(): Streaks {
  if (streaks) return streaks;
  const canvas = document.createElement("canvas");
  canvas.id = "warp-fx";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const g = canvas.getContext("2d")!;
  const stars = Array.from({ length: STREAK_COUNT }, () => randomStreak(Math.random()));
  const resize = () => {
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  resize();
  addEventListener("resize", resize);
  let last = performance.now();
  const fx: Streaks = { alpha: 0, speed: 0, dir: 1, flash: 0, run: false, start: () => {} };

  const drawFlash = (cx: number, cy: number, reach: number, w: number, h: number) => {
    const glow = g.createRadialGradient(cx, cy, 0, cx, cy, reach * 1.2);
    glow.addColorStop(0, `rgba(235, 248, 255, ${fx.flash})`);
    glow.addColorStop(0.35, `rgba(160, 220, 255, ${fx.flash * 0.6})`);
    glow.addColorStop(1, `rgba(20, 40, 80, ${fx.flash * 0.15})`);
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
  };

  const draw = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const w = innerWidth;
    const h = innerHeight;
    const cx = w / 2;
    const cy = h / 2;
    const reach = Math.max(w, h) * 0.5;
    g.clearRect(0, 0, w, h);
    canvas.style.opacity = String(fx.alpha);
    if (fx.alpha > 0.001) {
      g.fillStyle = `rgba(2, 4, 10, ${Math.min(1, fx.alpha * 0.85)})`;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "lighter";
      g.lineCap = "round";
      const dz = fx.speed * dt * fx.dir;
      for (const star of stars) {
        const z0 = star.z;
        star.z -= dz;
        if (star.z < 0.02) Object.assign(star, randomStreak(1));
        else if (star.z > 1) Object.assign(star, randomStreak(0.03));
        const z1 = star.z;
        if (Math.abs(z1 - z0) > 0.5) continue;
        const alpha = (Math.min(1, (1 - z1) * 1.4) * 0.55).toFixed(3);
        for (const [rgb, scale] of FRINGE) {
          const k = reach * 0.25 * scale;
          g.strokeStyle = `rgba(${rgb}, ${alpha})`;
          g.lineWidth = 0.6 + (1 - z1) * 1.6;
          g.beginPath();
          g.moveTo(cx + (star.x / z0) * k, cy + (star.y / z0) * k);
          g.lineTo(cx + (star.x / z1) * k, cy + (star.y / z1) * k);
          g.stroke();
        }
      }
      g.globalCompositeOperation = "source-over";
      if (fx.flash > 0.001) drawFlash(cx, cy, reach, w, h);
    }
    if (fx.run || fx.alpha > 0.001) requestAnimationFrame(draw);
  };

  fx.start = () => {
    if (fx.run) return;
    fx.run = true;
    last = performance.now();
    requestAnimationFrame(draw);
  };
  streaks = fx;
  return fx;
}

/** A value that eases from 0 to 1 over some milliseconds. */
function tween(ms: number, step: (eased: number) => void, done?: () => void): void {
  const start = performance.now();
  const frame = (now: number) => {
    const k = Math.min(1, (now - start) / ms);
    step(k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
    if (k < 1) requestAnimationFrame(frame);
    else done?.();
  };
  requestAnimationFrame(frame);
}

function titleCard(text: string, subtitle: string): HTMLElement {
  let el = document.querySelector<HTMLElement>("#warp-title");
  if (!el) {
    el = document.createElement("div");
    el.id = "warp-title";
    el.className = "warp-title";
    document.body.append(el);
  }
  el.innerHTML = `<b>${text}</b>${subtitle ? `<span>${subtitle}</span>` : ""}`;
  return el;
}

// ---------- leaving ----------

let leaving = false;

/** Warp to another level (by its number on the zoom) or another address, from this level. */
export function warpTo(to: number | string, from: number, hash = "", direction?: Direction): void {
  if (leaving) return;
  leaving = true;
  const target = typeof to === "number" ? (pageAtZoom(to)?.href ?? "./") : to;
  const href = target + hash;
  const dir = direction ?? (typeof to === "number" && to > from ? "out" : "in");
  // Private windows may refuse; the next page then just opens normally.
  session.setJson(STORAGE_KEY, { dir, from, to, t: Date.now() } satisfies WarpNote);
  if (PREFERS_STILL) {
    location.href = href;
    return;
  }
  whoosh(dir);
  const fx = createStreaks();
  fx.dir = dir === "in" ? 1 : -1;
  fx.start();
  document.querySelector("#gl")?.classList.add(dir === "in" ? "warp-leave-in" : "warp-leave-out");
  titleCard(titleOf(to), zoomingText(dir)).classList.add("on");
  tween(
    720,
    (eased) => {
      fx.alpha = eased;
      fx.speed = 0.3 + eased * 2.8;
      fx.flash = Math.max(0, (eased - 0.6) / 0.4) * 0.9;
    },
    () => {
      location.href = href;
    },
  );
}

const zoomOfLink = (href: string | null): number | undefined =>
  PAGES.find((page) => page.href === href || (page.key === "earth" && href === "index.html"))
    ?.zoom ?? undefined;

/** Set up what every level has: sound, the introduction, the language switch, sharing, and a
    menu that warps. */
/* Where the top-left column ends, as --hud-bottom on the page, for the side panel under it, and
   where the top-right one ends, as --hudr-bottom, for the analysis. The columns grow when the
   Earth's launch countdown shows or the legend changes. And how much the dock lifts what sits
   at the bottom in the middle, as --dock-lift. */
function watchHudBottom(): void {
  if (!("ResizeObserver" in window)) return;
  // The left column for the side panel, the right one for the analysis under it.
  for (const [sel, name] of [
    [".hud-tl", "--hud-bottom"],
    [".hud-tr", "--hudr-bottom"],
  ]) {
    const hud = document.querySelector(sel);
    if (!hud) continue;
    const set = () =>
      document.documentElement.style.setProperty(
        name,
        `${Math.round(hud.getBoundingClientRect().bottom)}px`,
      );
    new ResizeObserver(set).observe(hud);
    // The row of parts under the views moves the columns without resizing them.
    addEventListener("orbit:bar", set);
    set();
  }
  // The bottom left (the tour and the data line): the side panel stops above it.
  const bl = document.querySelector(".hud-bl");
  if (bl) {
    const height = () =>
      document.documentElement.style.setProperty(
        "--hudbl-h",
        `${Math.round(window.innerHeight - bl.getBoundingClientRect().top)}px`,
      );
    new ResizeObserver(height).observe(bl);
    addEventListener("resize", height);
    height();
  }
  // The dock: how far what sits at the bottom in the middle must move up to clear it.
  const dock = document.querySelector(".dock");
  if (!dock) return;
  const lift = () =>
    document.documentElement.style.setProperty(
      "--dock-lift",
      `${Math.max(0, Math.round(window.innerHeight - dock.getBoundingClientRect().top - 44))}px`,
    );
  new ResizeObserver(lift).observe(dock);
  window.addEventListener("resize", lift);
  lift();
}

export function setupNav(level: number): void {
  setupSound(level);
  setupIntro(level, { warped: pending?.to === level });
  addLanguageButton();
  setupShare(titleOf(level));
  watchHudBottom();
  setupParts();
  setupDockActions();
  for (const link of document.querySelectorAll<HTMLAnchorElement>(".levels a")) {
    const to = zoomOfLink(link.getAttribute("href"));
    if (!to || to === level) continue;
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      warpTo(to, level);
    });
  }
}

// ---------- arriving ----------

// Read as soon as the module loads, so the warp covers the page while its data download.
const pending: WarpNote | null = (() => {
  const note = session.getJson<WarpNote>(STORAGE_KEY);
  session.remove(STORAGE_KEY);
  return note && Date.now() - note.t < FRESH_MS ? note : null;
})();
let arrived: WarpNote | null = null;
let opened = false;

if (pending && !PREFERS_STILL) {
  const fx = createStreaks();
  fx.dir = pending.dir === "in" ? 1 : -1;
  fx.alpha = 1;
  fx.speed = 3.1;
  fx.flash = 0.9;
  fx.start();
  whoosh(pending.dir, true);
  titleCard(titleOf(pending.to), tr("laster …", "loading …")).classList.add("on");
  tween(500, (eased) => {
    fx.flash = 0.9 * (1 - eased);
  });
  // If the page never says it is ready (an error), open it anyway.
  setTimeout(() => warpReady(), FRESH_MS);
} else {
  document.documentElement.classList.remove("warp-in");
}

/** How this page was reached: the warp note when it came through a warp, otherwise null. The
    page uses it to start its camera where the zoom left off. */
export function arrival(level: number): WarpNote | null {
  arrived = pending?.to === level ? pending : null;
  if (!arrived) document.documentElement.classList.remove("warp-in");
  return arrived;
}

/** The page has loaded and its first flight has begun: slow the streaks and let it through. */
export function warpReady(): void {
  if (opened) return;
  opened = true;
  const root = document.documentElement;
  const fx = streaks;
  if (!arrived || PREFERS_STILL || !fx) {
    root.classList.remove("warp-in");
    if (fx) {
      fx.alpha = 0;
      fx.run = false;
      document.querySelector("#warp-title")?.classList.remove("on");
    }
    return;
  }
  const gl = document.querySelector("#gl");
  gl?.classList.add(arrived.dir === "in" ? "warp-arrive-in" : "warp-arrive-out");
  root.classList.add("warp-reveal");
  root.classList.remove("warp-in");
  const card = document.querySelector("#warp-title");
  const subtitle = card?.querySelector("span");
  if (subtitle) subtitle.textContent = zoomingText(arrived.dir);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => gl?.classList.remove("warp-arrive-in", "warp-arrive-out")),
  );
  const startSpeed = fx.speed;
  tween(
    1300,
    (eased) => {
      fx.alpha = 1 - eased;
      fx.speed = startSpeed * (1 - eased) + 0.05;
    },
    () => {
      fx.run = false;
      root.classList.remove("warp-reveal");
      setTimeout(() => card?.classList.remove("on"), 600);
    },
  );
}

// ---------- the edges of a level, and the scale ----------

const LIGHT_YEAR_M = 9.4607304725808e15;
const AU_M = 1.495978707e11;

/** A length in the unit that reads best: km, million km, AU or light years. */
function lengthText(m: number): string {
  const km = m / 1000;
  if (km < 1e6) return `${metres.format(km)} km`;
  if (m < 0.5 * AU_M) return `${metres.format(km / 1e6)} ${tr("millioner", "million")} km`;
  if (m < 0.03 * LIGHT_YEAR_M) return `${metres.format(m / AU_M)} AU`;
  const ly = m / LIGHT_YEAR_M;
  if (ly < 1000) return `${metres.format(ly)} ${tr("lysår", "light years")}`;
  if (ly < 1e6) return `${metres.format(ly / 1000)} ${tr("tusen lysår", "thousand light years")}`;
  if (ly < 1e9) return `${metres.format(ly / 1e6)} ${tr("millioner lysår", "million light years")}`;
  return `${metres.format(ly / 1e9)} ${tr("milliarder lysår", "billion light years")}`;
}

/** Where zooming further out or in leads, and whether the camera is at that edge now. */
interface Edge {
  to: number;
  at: () => boolean;
}
interface EdgeOptions {
  scene: { camera: PerspectiveCamera; controls: { target: Vector3 } };
  level: number;
  /** Metres per scene unit (or a function giving it, when it changes). */
  unit: number | (() => number);
  out?: Edge | null;
  inn?: Edge | null;
}

/** How hard you have to keep scrolling at an edge before the warp goes. */
const PUSH_TO_WARP = 700;

/** Watch the camera: offer the next level at the edges, and keep the scale up to date. */
export function edges({ scene, level, unit, out = null, inn = null }: EdgeOptions): void {
  const box = document.createElement("div");
  box.className = "edge";
  box.hidden = true;
  box.innerHTML = `<button type="button"><span></span><b></b><i><s></s></i></button>`;
  document.body.append(box);
  const scale = document.createElement("div");
  scale.className = "scale";
  scale.innerHTML = `<i></i><span></span>`;
  document.body.append(scale);
  const label = scale.querySelector("span")!;
  const prompt = box.querySelector("span")!;
  const destination = box.querySelector("b")!;
  const progress = box.querySelector("s")!;
  let push = 0;
  let lastWheel = 0;
  let side: (Edge & { dir: Direction }) | null = null;
  let tick = 0;
  const atEdge = () => {
    if (out?.at()) return { ...out, dir: "out" as const };
    if (inn?.at()) return { ...inn, dir: "in" as const };
    return null;
  };
  document.querySelector("#gl")?.addEventListener(
    "wheel",
    (event) => {
      const wheel = event as WheelEvent;
      const edge = atEdge();
      const lines = wheel.deltaMode === 1 ? 33 : wheel.deltaMode === 2 ? 400 : 1;
      const delta = lines * wheel.deltaY;
      if (!edge || (edge.dir === "out" ? delta <= 0 : delta >= 0)) {
        push = Math.max(0, push - Math.abs(delta));
        return;
      }
      push += Math.min(120, Math.abs(delta));
      lastWheel = performance.now();
      if (push > PUSH_TO_WARP) warpTo(edge.to, level);
    },
    { passive: true },
  );
  box.querySelector("button")!.addEventListener("click", () => {
    if (side) warpTo(side.to, level);
  });
  const loop = (now: number) => {
    // No edge prompt during the guided tour (it flies by itself).
    const edge = document.querySelector(".tour.on") ? null : atEdge();
    if (now - lastWheel > PUSH_TO_WARP) push = Math.max(0, push - 18);
    if (edge) {
      side = edge;
      box.hidden = false;
      box.dataset.dir = edge.dir;
      prompt.textContent =
        edge.dir === "out"
          ? tr("Rull videre ut", "Keep scrolling out")
          : tr("Rull videre inn", "Keep scrolling in");
      destination.textContent = `→ ${titleOf(edge.to)}`;
      progress.style.width = `${Math.min(100, (push / PUSH_TO_WARP) * 100)}%`;
    } else box.hidden = true;
    // For the CSS: the hints keep out of the way of the edge prompt.
    if (document.body.classList.contains("at-edge") !== (edge != null))
      document.body.classList.toggle("at-edge", edge != null);
    if (++tick % 8 === 0) {
      const camera = scene.camera;
      const distance = camera.position.distanceTo(scene.controls.target);
      const width = 2 * distance * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
      const length = lengthText(width * (typeof unit === "function" ? unit() : unit));
      label.textContent = tr(`Skjermen er ${length} bred`, `The screen is ${length} wide`);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
