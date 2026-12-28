/* ORBIT: the guided tour. One button, and the camera flies through all the levels with a short
   caption at each stop: the satellites round the Earth, the planets, the nearest stars, the
   black hole at the centre of the Milky Way and the galaxies. Between levels it warps, so the
   tour is one zoom outwards.

   Each page gives the tour its own actions (fly to the ISS, lock Saturn ...); this file holds
   the order, the words and the timing, and remembers where it is across pages. */

import { PREFERS_STILL } from "./environment.ts";
import { tr } from "./language.ts";
import { chime } from "./sound.ts";
import { readTour, writeTour } from "./tour-state.ts";
import { ATOM, ORDER, STEPS, type Step } from "./tour-steps.ts";
import { warpTo } from "./warp.ts";

/** A page's tour actions: move the camera, lock a target, and maybe return a caption. */
type TourActions = Record<string, () => string | void | unknown>;

interface Running {
  step: number;
  ms: number;
  left: number;
  from: number;
  paused: boolean;
}

let card: HTMLElement | null = null;
let timer = 0;
let running: Running | null = null;
let level = 0;
let actions: TourActions = {};
let which: "main" | "atom" = "main";
const steps = (): readonly Step[] => (which === "atom" ? ATOM : STEPS);
const saveAt = (index: number) =>
  writeTour(which === "atom" ? { step: index, tour: "atom" } : { step: index });

/** The pill at the bottom left: a moon going round its planet, the label, and a line under it. */
function paintButton(on: boolean): void {
  const button = document.querySelector<HTMLElement>(".tour-btn");
  if (!button) return;
  button.classList.toggle("running", on);
  button.querySelector("b")!.textContent = on
    ? tr("Stopp turen", "Stop the tour")
    : tr("Ta turen", "Take the tour");
  button.querySelector("small")!.textContent = on
    ? tr("eller Esc", "or Esc")
    : tr("fra ISS til universets kant", "from the ISS to the edge of the universe");
}

function tourCard(): HTMLElement {
  if (card) return card;
  const el = document.createElement("div");
  el.className = "tour";
  el.innerHTML = `<div class="kicker"><span class="t-n"></span></div><p></p><i class="t-bar"><s></s></i>
    <div class="row"><button type="button" class="btn" data-t="pause" aria-label="${tr("Pause", "Pause")}">❚❚</button><button type="button" class="btn" data-t="next">${tr("Neste", "Next")} ›</button><button type="button" class="btn ghost" data-t="stop">${tr("Avslutt", "Stop")} <kbd>Esc</kbd></button></div>`;
  document.body.append(el);
  el.addEventListener("click", (event) => {
    const what = (event.target as Element).closest<HTMLElement>("[data-t]")?.dataset.t;
    if (what === "stop") stop();
    else if (what === "next") next();
    else if (what === "pause") togglePause();
  });
  addEventListener("keydown", (event) => {
    if (event.key === "Escape" && running) stop();
  });
  card = el;
  return el;
}

/** Called by each page once it is ready, with the actions the tour can ask of it. */
export function setupTour(at: number, pageActions: TourActions): void {
  level = at;
  actions = pageActions;
  const corner = document.querySelector(".hud-bl");
  if (corner && !corner.querySelector(".tour-btn")) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tour-btn";
    button.innerHTML = `<span class="tour-orb" aria-hidden="true"><i></i></span><span><b></b><small></small></span>`;
    button.title = tr("En guidet tur gjennom alle nivåene", "A guided tour through all the levels");
    button.addEventListener("click", () => (running ? stop() : start()));
    const atom = document.createElement("button");
    atom.type = "button";
    atom.className = "tour-atom";
    atom.textContent = tr(
      "⚛ Følg ett atom, fra Big Bang til deg",
      "⚛ Follow one atom, from the Big Bang to you",
    );
    atom.addEventListener("click", () => {
      if (running) stop();
      start("atom");
    });
    corner.prepend(button);
    button.after(atom);
    paintButton(false);
  }
  const saved = readTour();
  which = saved?.tour ?? "main";
  if (saved && steps()[saved.step]?.level === level) run(saved.step);
}

function start(kind: "main" | "atom" = "main"): void {
  which = kind;
  saveAt(0);
  const first = steps()[0]!.level;
  if (first === level) run(0);
  else warpTo(first, level, "", ORDER.indexOf(first) > ORDER.indexOf(level) ? "out" : "in");
}

function stop(): void {
  clearTimeout(timer);
  running = null;
  writeTour(null);
  card?.classList.remove("on");
  document.body.classList.remove("touring");
  paintButton(false);
}

function run(index: number): void {
  const current = steps()[index];
  if (!current || current.level !== level) return;
  saveAt(index);
  const el = tourCard();
  let said: unknown = null;
  try {
    said = actions[current.action]?.();
  } catch (error) {
    console.error(error);
  }
  const total = steps().length;
  el.querySelector(".t-n")!.textContent =
    which === "atom"
      ? tr(`Ett atom · ${index + 1} av ${total}`, `One atom · ${index + 1} of ${total}`)
      : tr(`Turen · ${index + 1} av ${total}`, `The tour · ${index + 1} of ${total}`);
  el.querySelector("p")!.textContent =
    which === "main" && typeof said === "string" ? said : current.caption;
  el.classList.add("on");
  // For the CSS: the edge prompt and the hints keep out of the way (no :has() in Chrome 90).
  document.body.classList.add("touring");
  chime();
  paintButton(true);
  const ms = (PREFERS_STILL ? 1 : current.seconds) * 1000;
  running = { step: index, ms, left: ms, from: performance.now(), paused: false };
  drawBar();
  clearTimeout(timer);
  timer = window.setTimeout(next, ms);
}

function drawBar(): void {
  const bar = card?.querySelector<HTMLElement>(".t-bar s");
  const r = running;
  if (!bar || !r) return;
  const done = r.paused ? 1 - r.left / r.ms : 1 - (r.left - (performance.now() - r.from)) / r.ms;
  bar.style.width = `${Math.min(100, done * 100)}%`;
  if (!r.paused) requestAnimationFrame(drawBar);
}

function togglePause(): void {
  const r = running;
  if (!r) return;
  if (r.paused) {
    r.paused = false;
    r.from = performance.now();
    timer = window.setTimeout(next, r.left);
    drawBar();
  } else {
    r.paused = true;
    r.left -= performance.now() - r.from;
    clearTimeout(timer);
  }
  const pause = card?.querySelector('[data-t="pause"]');
  if (pause) {
    pause.textContent = r.paused ? "▶" : "❚❚";
    pause.setAttribute("aria-label", r.paused ? tr("Fortsett", "Resume") : tr("Pause", "Pause"));
  }
}

function next(): void {
  if (!running) return;
  clearTimeout(timer);
  const index = running.step + 1;
  const upcoming = steps()[index];
  if (!upcoming) {
    stop();
    return;
  }
  if (upcoming.level === level) {
    run(index);
    return;
  }
  saveAt(index);
  running = null;
  // Always a zoom outwards, in the order of the tour.
  const outwards = ORDER.indexOf(upcoming.level) > ORDER.indexOf(level);
  warpTo(upcoming.level, level, "", outwards ? "out" : "in");
}
