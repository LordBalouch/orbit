/* ORBIT: the jump between levels. One zoom from the Earth out to the galaxies: zoom out past
   the edge of a level and you warp to the next one, zoom into the Sun (or the Earth) and you warp
   back in. Clicking a level in the menu warps too.

   The warp is a full-screen canvas of star streaks (moving outwards when you fly in, inwards when
   you pull out), a colour fringe and a flash. It plays on the page you leave; the next page
   starts in the middle of the warp, covers its loading with it, and then opens on a flight that
   continues the zoom. The scale at the bottom says how wide the screen is, in km, AU or light
   years, so the jump in scale reads as one zoom. */

export const LEVELS = {
  1: { href: "./", name: S.tr("Jorda", "Earth"), title: S.tr("Nivå 1 · Jorda", "Level 1 · Earth") },
  2: { href: "sol.html", name: S.tr("Solsystemet", "The Solar System"), title: S.tr("Nivå 2 · Solsystemet", "Level 2 · The Solar System") },
  3: { href: "stjerner.html", name: S.tr("Stjernene", "The Stars"), title: S.tr("Nivå 3 · Stjernene", "Level 3 · The Stars") },
  4: { href: "galakser.html", name: S.tr("Galaksene", "The Galaxies"), title: S.tr("Nivå 4 · Galaksene", "Level 4 · The Galaxies") },
  5: { href: "svarte-hull.html", name: S.tr("Svarte hull", "Black holes"), title: S.tr("Svarte hull", "Black holes") },
  // Levels 5 and 6 on the page; the keys are 6 and 7 so the order of the keys is the order of
  // the zoom (the black hole at the centre of the Milky Way sits between the stars and the
  // galaxies).
  6: { href: "hoper.html", name: S.tr("Hopene", "The Clusters"), title: S.tr("Nivå 5 · Hopene", "Level 5 · The Clusters") },
  7: { href: "universet.html", name: S.tr("Universet", "The Universe"), title: S.tr("Nivå 6 · Universet", "Level 6 · The Universe") },
  // Themes beside the zoom.
  8: { href: "storrelser.html", name: S.tr("Størrelser", "Sizes"), title: S.tr("Størrelser", "Sizes") },
  9: { href: "kalender.html", name: S.tr("Kalenderen", "The calendar"), title: S.tr("Den kosmiske kalenderen", "The cosmic calendar") },
  10: { href: "avstander.html", name: S.tr("Avstandene", "Distances"), title: S.tr("Avstandsstigen", "The distance ladder") },
};
import * as L from "./lyd.js";
import * as I from "./intro.js";
import * as S from "./sprak.js";
import * as Share from "./del.js";

const KEY = "orbit-warp";
const STILL = navigator.webdriver || /HeadlessChrome/.test(navigator.userAgent) || matchMedia("(prefers-reduced-motion: reduce)").matches;
const nf = new Intl.NumberFormat(S.LOCALE, { maximumSignificantDigits: 2 });

// ---------- the streaks ----------
let fx = null;
function streaks() {
  if (fx) return fx;
  const c = document.createElement("canvas");
  c.id = "warp-fx";
  c.setAttribute("aria-hidden", "true");
  document.body.appendChild(c);
  const g = c.getContext("2d");
  const n = 900, st = [];
  for (let k = 0; k < n; k++) st.push({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() });
  fx = { c, g, st, speed: 0, dir: 1, alpha: 0, flash: 0, title: null, run: false };
  const resize = () => {
    const r = Math.min(devicePixelRatio, 2);
    c.width = innerWidth * r;
    c.height = innerHeight * r;
    g.setTransform(r, 0, 0, r, 0, 0);
  };
  resize();
  addEventListener("resize", resize);
  let last = performance.now();
  const draw = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const w = innerWidth, h = innerHeight, cx = w / 2, cy = h / 2, f = Math.max(w, h) * 0.5;
    g.clearRect(0, 0, w, h);
    c.style.opacity = fx.alpha;
    if (fx.alpha > 0.001) {
      g.fillStyle = `rgba(2, 4, 10, ${Math.min(1, fx.alpha * 0.85)})`;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "lighter";
      g.lineCap = "round";
      // Three passes, each colour scaled a little differently from the centre: the fringe a
      // lens gives at the edge of the field.
      const passes = [["rgba(255, 90, 120, A)", 1.0], ["rgba(120, 255, 200, A)", 1.018], ["rgba(110, 160, 255, A)", 1.036]];
      const dz = fx.speed * dt * fx.dir;
      for (const s of fx.st) {
        const z0 = s.z;
        s.z -= dz;
        if (s.z < 0.02) Object.assign(s, { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: 1 });
        else if (s.z > 1) Object.assign(s, { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: 0.03 });
        const z1 = s.z;
        if (Math.abs(z1 - z0) > 0.5) continue;
        const a = Math.min(1, (1 - z1) * 1.4) * 0.55;
        for (const [col, sc] of passes) {
          g.strokeStyle = col.replace("A", a.toFixed(3));
          g.lineWidth = 0.6 + (1 - z1) * 1.6;
          g.beginPath();
          g.moveTo(cx + (s.x / z0) * f * 0.25 * sc, cy + (s.y / z0) * f * 0.25 * sc);
          g.lineTo(cx + (s.x / z1) * f * 0.25 * sc, cy + (s.y / z1) * f * 0.25 * sc);
          g.stroke();
        }
      }
      g.globalCompositeOperation = "source-over";
      if (fx.flash > 0.001) {
        const r = g.createRadialGradient(cx, cy, 0, cx, cy, f * 1.2);
        r.addColorStop(0, `rgba(235, 248, 255, ${fx.flash})`);
        r.addColorStop(0.35, `rgba(160, 220, 255, ${fx.flash * 0.6})`);
        r.addColorStop(1, `rgba(20, 40, 80, ${fx.flash * 0.15})`);
        g.fillStyle = r;
        g.fillRect(0, 0, w, h);
      }
    }
    if (fx.run || fx.alpha > 0.001) requestAnimationFrame(draw);
  };
  fx.start = () => {
    if (!fx.run) {
      fx.run = true;
      last = performance.now();
      requestAnimationFrame(draw);
    }
  };
  return fx;
}

// A value that eases from a to b over ms.
function tween(ms, step, done) {
  const t0 = performance.now();
  const go = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    step(k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, k);
    if (k < 1) requestAnimationFrame(go);
    else done?.();
  };
  requestAnimationFrame(go);
}

function titleCard(text, sub) {
  let el = document.getElementById("warp-title");
  if (!el) {
    el = document.createElement("div");
    el.id = "warp-title";
    el.className = "warp-title";
    document.body.appendChild(el);
  }
  el.innerHTML = `<b>${text}</b>${sub ? `<span>${sub}</span>` : ""}`;
  return el;
}

// ---------- leaving ----------
let leaving = false;
export function go(to, from, hash = "", direction = null) {
  if (leaving) return;
  leaving = true;
  const href = (LEVELS[to]?.href || to) + hash;
  const dir = direction || (to > from ? "out" : "in");
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ dir, from, to, t: Date.now() }));
  } catch {
    // Private windows may refuse; the next page then just opens normally.
  }
  if (STILL) {
    location.href = href;
    return;
  }
  L.whoosh(dir);
  const f = streaks();
  f.dir = dir === "in" ? 1 : -1;
  f.start();
  const gl = document.getElementById("gl");
  gl?.classList.add(dir === "in" ? "warp-leave-in" : "warp-leave-out");
  titleCard(LEVELS[to]?.title || "", dir === "out" ? S.tr("zoomer ut", "zooming out") : S.tr("zoomer inn", "zooming in")).classList.add("on");
  tween(720, (e) => {
    f.alpha = e;
    f.speed = 0.3 + e * 2.8;
    f.flash = Math.max(0, (e - 0.6) / 0.4) * 0.9;
  }, () => (location.href = href));
}

// The level menu warps too.
export function setupNav(level) {
  L.setup(level);
  I.setup(level, { warped: !!pending && pending.to === level });
  S.button();
  Share.setup(LEVELS[level]?.title || "");
  document.querySelectorAll(".levels a").forEach((a) => {
    const to = Number(Object.keys(LEVELS).find((k) => a.getAttribute("href") === LEVELS[k].href || (k === "1" && a.getAttribute("href") === "index.html")));
    if (!to || to === level) return;
    a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      go(to, level);
    });
  });
}

// ---------- arriving ----------
// Read as soon as the module loads, so the warp covers the page while its data download.
let arrived = null, opened = false;
const pending = (() => {
  try {
    const a = JSON.parse(sessionStorage.getItem(KEY) || "null");
    sessionStorage.removeItem(KEY);
    return a && Date.now() - a.t < 15000 ? a : null;
  } catch {
    return null;
  }
})();
if (pending && !STILL) {
  const f = streaks();
  f.dir = pending.dir === "in" ? 1 : -1;
  f.alpha = 1;
  f.speed = 3.1;
  f.flash = 0.9;
  f.start();
  L.whoosh(pending.dir, true);
  titleCard(LEVELS[pending.to]?.title || "", S.tr("laster …", "loading …")).classList.add("on");
  tween(500, (e) => (f.flash = 0.9 * (1 - e)));
  // If the page never says it is ready (an error), open it anyway.
  setTimeout(() => ready(), 15000);
} else document.documentElement.classList.remove("warp-in");

/* How this page was reached: { dir: "out" | "in", from } when it came through a warp, otherwise
   null. The page uses it to start its camera where the zoom left off. */
export function arrival(level) {
  arrived = pending && pending.to === level ? pending : null;
  if (!arrived) document.documentElement.classList.remove("warp-in");
  return arrived;
}

// The page has loaded and its first flight has begun: slow the streaks and let it through.
export function ready() {
  if (opened) return;
  opened = true;
  const root = document.documentElement;
  if (!arrived || STILL || !fx) {
    root.classList.remove("warp-in");
    if (fx) {
      fx.alpha = 0;
      fx.run = false;
      document.getElementById("warp-title")?.classList.remove("on");
    }
    return;
  }
  const gl = document.getElementById("gl");
  gl?.classList.add(arrived.dir === "in" ? "warp-arrive-in" : "warp-arrive-out");
  root.classList.add("warp-reveal");
  root.classList.remove("warp-in");
  const card = document.getElementById("warp-title");
  if (card) card.querySelector("span").textContent = arrived.dir === "out" ? S.tr("zoomer ut", "zooming out") : S.tr("zoomer inn", "zooming in");
  requestAnimationFrame(() => requestAnimationFrame(() => gl?.classList.remove("warp-arrive-in", "warp-arrive-out")));
  const s0 = fx.speed;
  tween(1300, (e) => {
    fx.alpha = 1 - e;
    fx.speed = s0 * (1 - e) + 0.05;
  }, () => {
    fx.run = false;
    root.classList.remove("warp-reveal");
    setTimeout(() => card?.classList.remove("on"), 600);
  });
}

// ---------- the edges of a level, and the scale ----------
const LY_M = 9.4607304725808e15, AU_M = 1.495978707e11;
export function lengthText(m) {
  const km = m / 1000;
  if (km < 1e6) return `${nf.format(km)} km`;
  if (m < 0.5 * AU_M) return `${nf.format(km / 1e6)} ${S.tr("millioner", "million")} km`;
  if (m < 0.03 * LY_M) return `${nf.format(m / AU_M)} AU`;
  const ly = m / LY_M;
  if (ly < 1000) return `${nf.format(ly)} ${S.tr("lysår", "light years")}`;
  if (ly < 1e6) return `${nf.format(ly / 1000)} ${S.tr("tusen lysår", "thousand light years")}`;
  if (ly < 1e9) return `${nf.format(ly / 1e6)} ${S.tr("millioner lysår", "million light years")}`;
  return `${nf.format(ly / 1e9)} ${S.tr("milliarder lysår", "billion light years")}`;
}

/* Watch the camera. opts: scene (with camera and controls), level, unit (metres per scene unit),
   out: { to, at() } and inn: { to, at() }: where zooming further out or in leads, and whether
   the camera is at that edge now. */
export function edges({ scene, level, unit, out = null, inn = null }) {
  const box = document.createElement("div");
  box.className = "edge";
  box.hidden = true;
  box.innerHTML = `<button type="button"><span></span><b></b><i><s></s></i></button>`;
  document.body.appendChild(box);
  const scale = document.createElement("div");
  scale.className = "scale";
  scale.innerHTML = `<i></i><span></span>`;
  document.body.appendChild(scale);
  const label = scale.querySelector("span");
  let push = 0, lastWheel = 0, side = null, tick = 0;
  const canvas = document.getElementById("gl");
  const atEdge = () => {
    if (out && out.at()) return { ...out, dir: "out" };
    if (inn && inn.at()) return { ...inn, dir: "in" };
    return null;
  };
  canvas.addEventListener("wheel", (e) => {
    const s = atEdge();
    const d = (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1) * e.deltaY;
    if (!s || (s.dir === "out" ? d <= 0 : d >= 0)) {
      push = Math.max(0, push - Math.abs(d));
      return;
    }
    push += Math.min(120, Math.abs(d));
    lastWheel = performance.now();
    if (push > 700) go(s.to, level);
  }, { passive: true });
  box.querySelector("button").addEventListener("click", () => side && go(side.to, level));
  const loop = (now) => {
    // No edge prompt during the guided tour (it flies by itself).
    const s = document.querySelector(".tour.on") ? null : atEdge();
    if (now - lastWheel > 700) push = Math.max(0, push - 18);
    if (s) {
      side = s;
      box.hidden = false;
      box.dataset.dir = s.dir;
      box.querySelector("span").textContent = s.dir === "out" ? S.tr("Rull videre ut", "Keep scrolling out") : S.tr("Rull videre inn", "Keep scrolling in");
      box.querySelector("b").textContent = `→ ${LEVELS[s.to].title}`;
      box.querySelector("s").style.width = `${Math.min(100, (push / 700) * 100)}%`;
    } else box.hidden = true;
    if (++tick % 8 === 0) {
      const cam = scene.camera, d = cam.position.distanceTo(scene.controls.target);
      const w = 2 * d * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect;
      const len = lengthText(w * (typeof unit === "function" ? unit() : unit));
      label.textContent = S.tr(`Skjermen er ${len} bred`, `The screen is ${len} wide`);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
