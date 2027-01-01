/* ORBIT, theme: the distance ladder, the tab «Measure it yourself»: exercises to choose between.
   The blink comparator: two pictures of the sky half a year apart flick back and forth; find the
   star that hops, then measure the hop with a ruler and get its distance, as Bessel did for
   61 Cygni in 1838. Radar to Venus is in radar-view.ts. */

import { EN, tr } from "../shared/language.ts";
import { PREFERS_STILL } from "../shared/environment.ts";
import type { Bilingual } from "../shared/pages.ts";
import {
  BLINK_STARS,
  closeEnough,
  farStars,
  hopArcsec,
  lightYearsFromHop,
  type FieldStar,
} from "./blink.ts";
import { fmt, fmt2 } from "./format.ts";
import { setupRomer } from "./romer-view.ts";
import { setupFold } from "./fold-view.ts";
import { setupSpectrum } from "./spectrum-view.ts";
import { setupPhillips } from "./phillips-view.ts";
import { setupPuzzle } from "./puzzle-view.ts";
import { setupRadar } from "./radar-view.ts";
import { setupPhotons } from "./photons-view.ts";
import { setupCarry } from "./carry-view.ts";
import { setupFour } from "./four-view.ts";

interface Exercise {
  show: () => void;
  hide: () => void;
}

const pick = (words: Bilingual) => words[EN ? 1 : 0];
/** How wide the picture is, in arc seconds. */
const FIELD_ARCSEC = 3.6;
const BLINK_SECONDS = 0.7;
/** How near a click must be to the star (px). */
const HIT_PX = 16;

function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

interface Round {
  index: number;
  field: FieldStar[];
  /** Where the near star sits in the middle of its hop, as fractions of the picture. */
  u: number;
  v: number;
  stage: "find" | "measure" | "done";
  misses: number;
  measured: number;
}

function newRound(index: number): Round {
  return {
    index,
    field: farStars(101 + index * 37),
    u: 0.3 + ((index * 0.17) % 0.4),
    v: 0.25 + ((index * 0.29) % 0.5),
    stage: "find",
    misses: 0,
    measured: 1,
  };
}

function setupBlink(): Exercise {
  const canvas = element<HTMLCanvasElement>("#blink");
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
  const step = element("#blink-step");
  const out = element("#blink-out");
  const ruler = element("#blink-ruler");
  const rulerInput = element<HTMLInputElement>("#blink-ruler input");
  const showStar = element<HTMLButtonElement>("#blink-show");
  const next = element<HTMLButtonElement>("#blink-next");
  const play = element<HTMLButtonElement>("#blink-play");
  const photoButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-photo]")];
  const counter = element("#blink-count");

  let round: Round = newRound(0);
  let playing = !PREFERS_STILL;
  let photo: 0 | 1 = 0;
  let lastFlip = 0;
  let running = false;
  let width = 0;
  let height = 0;

  const star = () => BLINK_STARS[round.index];
  const scale = () => width / FIELD_ARCSEC;
  /** Where the near star is in a photo (0: January, 1: July), in px. */
  function nearAt(which: 0 | 1): [number, number] {
    const half = (hopArcsec(star()) / 2) * scale();
    return [round.u * width + (which === 0 ? -half : half), round.v * height];
  }

  function resize(): void {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(2, devicePixelRatio || 1);
    width = box.width;
    height = box.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function dot(x: number, y: number, r: number, alpha: number): void {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
    glow.addColorStop(0, `rgba(255,255,255,${alpha})`);
    glow.addColorStop(0.35, `rgba(200,220,255,${alpha * 0.35})`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw(): void {
    ctx.fillStyle = "#03060f";
    ctx.fillRect(0, 0, width, height);
    for (const s of round.field) dot(s.u * width, s.v * height, 1.2 + s.b * 2.2, 0.45 + s.b * 0.55);
    const [nx, ny] = nearAt(photo);
    dot(nx, ny, 2.4, 0.95);
    ctx.font = "12px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = "#94a3b8";
    ctx.textAlign = "left";
    ctx.fillText(photo === 0 ? tr("JANUAR", "JANUARY") : tr("JULI", "JULY"), 10, 18);
    // The scale bar: one arc second.
    const bar = scale();
    ctx.strokeStyle = "rgba(148,163,184,0.8)";
    ctx.beginPath();
    ctx.moveTo(10, height - 14);
    ctx.lineTo(10 + bar, height - 14);
    ctx.moveTo(10, height - 18);
    ctx.lineTo(10, height - 10);
    ctx.moveTo(10 + bar, height - 18);
    ctx.lineTo(10 + bar, height - 10);
    ctx.stroke();
    ctx.fillText(tr("1 buesekund", "1 arc second"), 16 + bar, height - 10);
    if (round.stage === "find") return;
    // Found: both places, and the ruler to lay over them.
    const [jx, jy] = nearAt(0);
    const [ux] = nearAt(1);
    ctx.strokeStyle = "rgba(134,239,172,0.9)";
    for (const x of [jx, ux]) {
      ctx.beginPath();
      ctx.arc(x, jy, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    const middle = (jx + ux) / 2;
    const half = (round.measured / 2) * scale();
    const good = round.stage === "done";
    ctx.strokeStyle = good ? "#86efac" : "#fde68a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(middle - half, jy - 34);
    ctx.lineTo(middle - half, jy - 16);
    ctx.moveTo(middle + half, jy - 34);
    ctx.lineTo(middle + half, jy - 16);
    ctx.moveTo(middle - half, jy - 25);
    ctx.lineTo(middle + half, jy - 25);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = good ? "#86efac" : "#fde68a";
    ctx.textAlign = "center";
    ctx.fillText(`${fmt2.format(round.measured)}″`, middle, jy - 40);
  }

  function frame(now: number): void {
    if (!running) return;
    if (playing && now - lastFlip > BLINK_SECONDS * 1000) {
      photo = photo === 0 ? 1 : 0;
      lastFlip = now;
      showPhoto();
    }
    draw();
    requestAnimationFrame(frame);
  }

  function showPhoto(): void {
    for (const b of photoButtons)
      b.setAttribute("aria-pressed", String(Number(b.dataset.photo) === photo));
  }

  function showStep(): void {
    const s = star();
    counter.textContent = tr(
      `Stjerne ${round.index + 1} av ${BLINK_STARS.length}`,
      `Star ${round.index + 1} of ${BLINK_STARS.length}`,
    );
    ruler.hidden = round.stage === "find";
    showStar.hidden = round.stage !== "find";
    next.hidden = round.stage !== "done";
    if (round.stage === "find") {
      step.textContent = tr(
        "Én av stjernene hopper fram og tilbake når bildene blinker. Klikk på den.",
        "One of the stars hops to and fro as the pictures blink. Click on it.",
      );
      out.innerHTML = "";
      return;
    }
    if (round.stage === "measure") {
      step.textContent = tr(
        `Funnet: ${pick(s.name)}. Dra linjalen til den passer med de to ringene.`,
        `Found: ${pick(s.name)}. Drag the ruler until it fits the two rings.`,
      );
      out.innerHTML = "";
      return;
    }
    const hop = round.measured;
    const ly = lightYearsFromHop(hop);
    const truth = lightYearsFromHop(hopArcsec(s));
    step.textContent = tr(`Målt! ${pick(s.name)}`, `Measured! ${pick(s.name)}`);
    out.innerHTML =
      tr(
        `Hoppet er <b>${fmt2.format(hop)}″</b>, så parallaksen er ${fmt2.format(hop / 2)}″. Det gir <b>${fmt.format(ly)} lysår</b>.`,
        `The hop is <b>${fmt2.format(hop)}″</b>, so the parallax is ${fmt2.format(hop / 2)}″. That gives <b>${fmt.format(ly)} light years</b>.`,
      ) +
      `<br><span class="muted">${tr(`Gaia og Hipparcos: ${fmt.format(truth)} lysår.`, `Gaia and Hipparcos: ${fmt.format(truth)} light years.`)} ${pick(s.first)}</span>`;
    next.textContent =
      round.index + 1 < BLINK_STARS.length
        ? tr("Neste stjerne ›", "Next star ›")
        : tr("Begynn på nytt ›", "Start again ›");
  }

  function found(): void {
    round.stage = "measure";
    round.measured = Math.max(0.1, hopArcsec(star()) * (round.index % 2 ? 1.6 : 0.5));
    rulerInput.value = String(round.measured);
    showStep();
    rulerInput.focus();
  }

  canvas.addEventListener("click", (e) => {
    if (round.stage !== "find") return;
    const box = canvas.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    const near = [nearAt(0), nearAt(1)].some(([sx, sy]) => Math.hypot(x - sx, y - sy) <= HIT_PX);
    if (near) {
      found();
      return;
    }
    round.misses += 1;
    step.textContent = tr(
      "Ikke den: den står stille. Se etter den som hopper.",
      "Not that one: it stays put. Look for the one that hops.",
    );
  });
  rulerInput.addEventListener("input", () => {
    round.measured = Number(rulerInput.value);
    if (closeEnough(round.measured, hopArcsec(star()))) {
      round.stage = "done";
      showStep();
    } else if (round.stage === "done") {
      round.stage = "measure";
      showStep();
    }
  });
  showStar.addEventListener("click", found);
  next.addEventListener("click", () => {
    round = newRound((round.index + 1) % BLINK_STARS.length);
    showStep();
    canvas.focus();
  });
  play.addEventListener("click", () => {
    playing = !playing;
    play.setAttribute("aria-pressed", String(playing));
  });
  for (const b of photoButtons)
    b.addEventListener("click", () => {
      playing = false;
      play.setAttribute("aria-pressed", "false");
      photo = Number(b.dataset.photo) === 1 ? 1 : 0;
      showPhoto();
    });
  addEventListener("resize", () => {
    if (running) resize();
  });

  return {
    show() {
      running = true;
      resize();
      play.setAttribute("aria-pressed", String(playing));
      showPhoto();
      showStep();
      requestAnimationFrame(frame);
    },
    hide() {
      running = false;
    },
  };
}

const EXERCISES = {
  blink: setupBlink,
  romer: setupRomer,
  fold: setupFold,
  spectrum: setupSpectrum,
  phillips: setupPhillips,
  puzzle: setupPuzzle,
  radar: setupRadar,
  photons: setupPhotons,
  carry: setupCarry,
  four: setupFour,
} as const;
type ExerciseKey = keyof typeof EXERCISES;
const isExercise = (key: string | null): key is ExerciseKey =>
  key !== null && Object.prototype.hasOwnProperty.call(EXERCISES, key);

/** The tab: the exercise chosen in #ex=, made the first time it is shown. */
export function setupMeasure(): Exercise {
  const made: Partial<Record<ExerciseKey, Exercise>> = {};
  const buttons = [...document.querySelectorAll<HTMLButtonElement>("[data-exercise]")];
  const wanted = new URLSearchParams(location.hash.slice(1)).get("ex");
  let current: ExerciseKey = isExercise(wanted) ? wanted : "blink";
  let visible = false;

  function choose(key: ExerciseKey): void {
    made[current]?.hide();
    current = key;
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.exercise === key));
    for (const part of document.querySelectorAll<HTMLElement>("[data-ex]"))
      part.hidden = part.dataset.ex !== key;
    const hash = new URLSearchParams(location.hash.slice(1));
    if (key === "blink") hash.delete("ex");
    else hash.set("ex", key);
    history.replaceState(null, "", `#${hash}`);
    if (!visible) return;
    made[key] ??= EXERCISES[key]();
    made[key]?.show();
  }
  for (const b of buttons)
    b.addEventListener("click", () => {
      if (isExercise(b.dataset.exercise ?? null)) choose(b.dataset.exercise as ExerciseKey);
    });

  return {
    show() {
      visible = true;
      choose(current);
    },
    hide() {
      visible = false;
      made[current]?.hide();
    },
  };
}
