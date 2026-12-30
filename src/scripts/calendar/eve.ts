/* ORBIT, theme: the cosmic calendar. New Year's Eve as a clock: the last day of the year on a dial
   of 24 hours, with midnight at the top. Played, time runs so that each power of ten nearer
   midnight takes as long, from the whole day down to the last hundredth of a second, so the
   hands race through the morning and crawl through the last seconds. The events of the day light
   up as the hands pass them, the last ten seconds are counted down, and at midnight, today, there
   are fireworks. */

import { tr } from "../shared/language.ts";
import { escapeHtml } from "../shared/explorer.ts";
import { sizeNote } from "../shared/sound.ts";
import { YEARS_PER_SECOND, YEAR_SECONDS, type EventKind } from "./timeline.ts";
import { momentOf } from "./sheets.ts";
import { KINDS, fmt2, shortAgo, twoDigits } from "./words.ts";
import { iconSvg } from "./icons.ts";

interface EveEvent {
  key: string;
  kind: EventKind;
  age: number;
  name: string;
}

interface EveHooks {
  /** Show an event on the card. */
  pick: (index: number) => void;
  /** Back to the calendar. */
  close: () => void;
}

interface Eve {
  open: () => void;
  close: () => void;
  isOpen: () => boolean;
}

const DAY = 86400;
/** Powers of ten from the whole day to where playing ends, a little under a hundredth. */
const DECADES = 7;
const PLAY_SECONDS = 45;
const SIZE = 400;
const MIDDLE = SIZE / 2;

/** Seconds before midnight at a point of the playing, from 0 (the start of the day) to 1. */
export const beforeAt = (p: number): number => (p >= 1 ? 0 : DAY * 10 ** (-DECADES * p));
/** The point of the playing at so many seconds before midnight. */
export const pointOf = (before: number): number =>
  before <= 0 ? 1 : Math.max(0, Math.min(1, -Math.log10(before / DAY) / DECADES));

/** The time on the clock at so many seconds before midnight, down to hundredths. */
export function clockAt(before: number): string {
  if (before <= 0) return "00:00:00,00".replace(",", tr(",", "."));
  const t = DAY - before;
  const hours = Math.floor(t / 3600 + 1e-9);
  const minutes = Math.floor((t % 3600) / 60 + 1e-9);
  const seconds = Math.floor((t % 60) * 100 + 1e-6) / 100;
  return `${twoDigits(hours)}:${twoDigits(minutes)}:${seconds < 10 ? "0" : ""}${fmt2.format(seconds)}`;
}

/** A point on the dial: an angle in turns from midnight at the top, and a radius. */
function at(turns: number, radius: number): [number, number] {
  const a = turns * Math.PI * 2;
  return [MIDDLE + Math.sin(a) * radius, MIDDLE - Math.cos(a) * radius];
}

/** Turn a hand to so many turns from midnight. */
function turn(hand: SVGLineElement, turns: number): void {
  hand.setAttribute("transform", `rotate(${(turns * 360) % 360} ${MIDDLE} ${MIDDLE})`);
}

function dial(): string {
  const parts: string[] = [
    `<circle cx="${MIDDLE}" cy="${MIDDLE}" r="186" class="eve-face"/>`,
    `<circle cx="${MIDDLE}" cy="${MIDDLE}" r="170" class="eve-ring"/>`,
  ];
  for (let k = 0; k < 96; k++) {
    const major = k % 4 === 0;
    const [x1, y1] = at(k / 96, major ? 158 : 164);
    const [x2, y2] = at(k / 96, 170);
    parts.push(
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${major ? "eve-tick big" : "eve-tick"}"/>`,
    );
    if (major) {
      const [x, y] = at(k / 96, 140);
      parts.push(
        `<text x="${x}" y="${y}" class="eve-hour${k % 24 === 0 ? " main" : ""}">${twoDigits(k / 4)}</text>`,
      );
    }
  }
  return parts.join("");
}

export function setupEve(
  root: HTMLElement,
  events: readonly EveEvent[],
  { pick, close: leave }: EveHooks,
): Eve {
  const lastDay = (YEAR_SECONDS - DAY) as number;
  // The day's events, in order: index, seconds before midnight, and the point of the playing.
  const today = events.flatMap((e, index) => {
    const moment = momentOf(e.age);
    return moment >= lastDay ? [{ index, before: YEAR_SECONDS - moment }] : [];
  });
  const marks = today
    .map(({ index, before }) => {
      const [x, y] = at((DAY - before) / DAY, 178);
      return `<circle cx="${x}" cy="${y}" r="3.2" fill="${KINDS[events[index].kind].color}" data-mark="${index}"/>`;
    })
    .join("");
  const list = today
    .map(
      ({ index, before }) =>
        `<li><button type="button" data-ev="${index}" style="--kind:${KINDS[events[index].kind].color}"><span class="mono">${clockAt(before)}</span>${iconSvg(events[index].key)}${escapeHtml(events[index].name)}</button></li>`,
    )
    .join("");

  root.innerHTML = `<div class="cal-top">
      <h2 class="eve-title">${tr("Nyttårsaften", "New Year's Eve")}</h2>
      <span class="cal-unit">${tr(
        "31. desember: én time på klokka er 1,6 millioner år, ett sekund 437 år.",
        "31 December: an hour on the clock is 1.6 million years, a second 437 years.",
      )}</span>
      <span class="cal-acts">
        <button type="button" class="btn small" data-eve="back">${tr("← Kalenderen", "← The calendar")}</button>
        <button type="button" class="btn small primary" data-eve="play">${tr("▶ Spill av", "▶ Play")}</button>
      </span>
    </div>
    <div class="eve-body">
      <div class="eve-clock">
        <svg viewBox="0 0 ${SIZE} ${SIZE}" role="img" aria-label="${tr("Klokka 31. desember", "The clock on 31 December")}">
          ${dial()}
          <g class="eve-marks">${marks}</g>
          <line class="eve-hand h" x1="${MIDDLE}" y1="${MIDDLE}" x2="${MIDDLE}" y2="${MIDDLE - 95}"/>
          <line class="eve-hand m" x1="${MIDDLE}" y1="${MIDDLE}" x2="${MIDDLE}" y2="${MIDDLE - 135}"/>
          <line class="eve-hand s" x1="${MIDDLE}" y1="${MIDDLE + 18}" x2="${MIDDLE}" y2="${MIDDLE - 160}"/>
          <circle cx="${MIDDLE}" cy="${MIDDLE}" r="5" class="eve-pin"/>
          <text x="${MIDDLE}" y="${MIDDLE + 52}" class="eve-time mono"></text>
          <text x="${MIDDLE}" y="${MIDDLE + 72}" class="eve-ago mono"></text>
        </svg>
        <div class="eve-count" aria-hidden="true"></div>
        <canvas class="eve-fire" aria-hidden="true"></canvas>
      </div>
      <div class="eve-side">
        <ol class="eve-list">${list}</ol>
      </div>
    </div>
    <div class="eve-bar">
      <input type="range" min="0" max="1000" step="1" value="0" aria-label="${tr("Tida på nyttårsaften", "The time on New Year's Eve")}" />
      <p class="eve-note" aria-live="polite"></p>
    </div>`;

  const q = <T extends Element>(selector: string) => root.querySelector(selector) as T;
  const hands = {
    h: q<SVGLineElement>(".eve-hand.h"),
    m: q<SVGLineElement>(".eve-hand.m"),
    s: q<SVGLineElement>(".eve-hand.s"),
  };
  const timeText = q<SVGTextElement>(".eve-time");
  const agoText = q<SVGTextElement>(".eve-ago");
  const count = q<HTMLElement>(".eve-count");
  const note = q<HTMLElement>(".eve-note");
  const slider = q<HTMLInputElement>(".eve-bar input");
  const playButton = q<HTMLElement>("[data-eve=play]");
  const fire = q<HTMLCanvasElement>(".eve-fire");
  const items = [...root.querySelectorAll<HTMLElement>(".eve-list button")];

  let p = 0;
  let playing = false;
  let last = 0;
  let shownEvent = -1;
  let open = false;

  function draw(): void {
    const before = beforeAt(p);
    const t = DAY - before;
    turn(hands.h, t / DAY);
    turn(hands.m, (t % 3600) / 3600);
    turn(hands.s, (t % 60) / 60);
    timeText.textContent = clockAt(before);
    agoText.textContent =
      before > 0
        ? tr(
            `${shortAgo(before * YEARS_PER_SECOND)} før i dag`,
            `${shortAgo(before * YEARS_PER_SECOND)} before today`,
          )
        : tr("i dag", "today");
    count.textContent = before > 0 && before <= 10 ? String(Math.ceil(before)) : "";
    slider.value = String(Math.round(p * 1000));
    // The latest event the hands have passed.
    let latest = -1;
    for (const e of today) if (e.before >= before) latest = e.index;
    for (const item of items) {
      const index = Number(item.dataset.ev);
      const done = today.find((e) => e.index === index);
      item.classList.toggle("done", !!done && done.before >= before);
      item.classList.toggle("on", index === latest);
    }
    if (latest !== shownEvent) {
      shownEvent = latest;
      if (latest >= 0) {
        pick(latest);
        if (playing) sizeNote(pointOf(today.find((e) => e.index === latest)?.before ?? 0));
        root.querySelector(`.eve-list [data-ev="${latest}"]`)?.scrollIntoView({ block: "nearest" });
      }
    }
    note.textContent =
      before > 0
        ? ""
        : tr(
            "Midnatt. Det er i dag, og hele historien vår har fått plass i året.",
            "Midnight. It is today, and all of our history has fitted into the year.",
          );
  }

  function setPlaying(on: boolean): void {
    playing = on;
    playButton.textContent = on ? tr("❚❚ Pause", "❚❚ Pause") : tr("▶ Spill av", "▶ Play");
    if (on) {
      if (p >= 1) p = 0;
      last = performance.now();
      requestAnimationFrame(frame);
    }
  }

  function frame(now: number): void {
    if (!playing || !open) return;
    p = Math.min(1, p + (now - last) / 1000 / PLAY_SECONDS);
    last = now;
    draw();
    if (p >= 1) {
      setPlaying(false);
      fireworks();
      return;
    }
    requestAnimationFrame(frame);
  }

  // ---- fireworks at midnight ----
  function fireworks(): void {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const g = fire.getContext("2d");
    if (!g) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const box = fire.getBoundingClientRect();
    fire.width = box.width * ratio;
    fire.height = box.height * ratio;
    g.scale(ratio, ratio);
    const colours = ["#fde68a", "#f472b6", "#7dd3fc", "#86efac", "#fca5a5", "#c4b5fd"];
    const sparks: { x: number; y: number; vx: number; vy: number; life: number; c: string }[] = [];
    const burst = (x: number, y: number) => {
      const c = colours[Math.floor(Math.random() * colours.length)];
      for (let k = 0; k < 70; k++) {
        const a = Math.random() * Math.PI * 2;
        const v = 60 + Math.random() * 140;
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c });
      }
    };
    let bursts = 0;
    let previous = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      if (bursts < 6 && Math.random() < dt * 4) {
        burst(box.width * (0.2 + Math.random() * 0.6), box.height * (0.15 + Math.random() * 0.4));
        bursts++;
      }
      g.clearRect(0, 0, box.width, box.height);
      for (const s of sparks) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 90 * dt;
        s.vx *= 0.985;
        s.life -= dt * 0.6;
        if (s.life <= 0) continue;
        g.globalAlpha = s.life;
        g.fillStyle = s.c;
        g.fillRect(s.x, s.y, 2.5, 2.5);
      }
      g.globalAlpha = 1;
      if (open && (bursts < 6 || sparks.some((s) => s.life > 0))) requestAnimationFrame(step);
      else g.clearRect(0, 0, box.width, box.height);
    };
    burst(box.width / 2, box.height * 0.3);
    bursts++;
    requestAnimationFrame(step);
  }

  root.addEventListener("click", (e) => {
    const from = e.target as Element;
    const act = from.closest<HTMLElement>("[data-eve]")?.dataset.eve;
    const event = from.closest<HTMLElement>("[data-ev]");
    if (act === "play") setPlaying(!playing);
    else if (act === "back") leave();
    else if (event) {
      setPlaying(false);
      const found = today.find((t) => t.index === Number(event.dataset.ev));
      if (found) p = pointOf(found.before);
      draw();
    }
  });
  slider.addEventListener("input", () => {
    setPlaying(false);
    p = Number(slider.value) / 1000;
    draw();
  });

  return {
    open() {
      open = true;
      root.hidden = false;
      p = 0;
      shownEvent = -1;
      draw();
      playButton.focus();
    },
    close() {
      open = false;
      setPlaying(false);
      root.hidden = true;
    },
    isOpen: () => open,
  };
}
