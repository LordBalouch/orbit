/* ORBIT, theme: the cosmic calendar. The history of the universe as one year, on a line that
   ends at midnight on New Year's Eve, today. Zooming in towards midnight goes from billions of
   years to the last few hundred: all of written history fits in the last eleven seconds.

   The layout: today is at the right edge, the past to the left. The zoom is how many years the
   screen spans; an event is in focus when it is a third of the way in from the left. */

import * as W from "./shared/warp.ts";
import * as C from "./kalender-tid.js";
import { tr, EN, LOCALE } from "./shared/language.ts";

const EVENTS = C.events(EN);
const KIND = { cosmos: [tr("Universet", "The universe"), "#c4b5fd"], earth: [tr("Jorda", "The Earth"), "#22d3ee"],
  life: [tr("Livet", "Life"), "#4ade80"], human: [tr("Menneskene", "People"), "#fbbf24"] };
const MONTHS = EN ? ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
  : ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"];
const MON = MONTHS.map((m) => m.slice(0, 3));

// ---------- the zoom ----------
const FOCUS = 2 / 3; // an event in focus is this far from the right edge (as a share of the span)
const Z_MAX = Math.log10(C.AGE * 1.05), Z_MIN = Math.log10(90);
const zOf = (i) => Math.max(Z_MIN, Math.min(Z_MAX, Math.log10(EVENTS[i].age / FOCUS)));

// ---------- formatting ----------
const nf = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pad = (n) => String(n).padStart(2, "0");
function ago(y) {
  if (y >= 1e9) return tr(`for ${nf.format(y / 1e9)} milliarder år siden`, `${nf.format(y / 1e9)} billion years ago`);
  if (y >= 1e6) return tr(`for ${nf.format(y / 1e6)} millioner år siden`, `${nf.format(y / 1e6)} million years ago`);
  return tr(`for ${nf.format(Math.round(y))} år siden`, `${nf.format(Math.round(y))} years ago`);
}
const agoShort = (y) => (y >= 1e9 ? tr(`${nf.format(y / 1e9)} mrd. år`, `${nf.format(y / 1e9)} bn yr`) : y >= 1e6 ? tr(`${nf.format(y / 1e6)} mill. år`, `${nf.format(y / 1e6)}M yr`)
  : y >= 1e4 ? tr(`${nf.format(y / 1e3)} 000 år`, `${nf.format(y / 1e3)}k yr`) : tr(`${nf.format(Math.round(y))} år`, `${nf.format(Math.round(y))} yr`));
const dayText = (c) => (EN ? `${c.day} ${MONTHS[c.month]}` : `${c.day}. ${MONTHS[c.month]}`);
// The time of day, as precise as it needs to be this close to midnight.
function clock(t, before) {
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  if (before > 3600) return `${pad(h)}:${pad(m)}`;
  if (before > 60) return `${pad(h)}:${pad(m)}:${pad(Math.floor(s))}`;
  return `${pad(h)}:${pad(m)}:${nf2.format(Math.min(59.99, s)).padStart(5, "0")}`;
}
function when(age) {
  const c = C.calendar(age), before = C.beforeMidnight(age);
  return before > 2 * 86400 ? dayText(c) : tr(`${dayText(c)} kl. ${clock(c.time, before)}`, `${dayText(c)}, ${clock(c.time, before)}`);
}
// How long before midnight, in calendar time.
function beforeText(age) {
  const s = C.beforeMidnight(age);
  if (s >= 2 * 86400) return tr(`${nf1.format(s / 86400)} dager før midnatt nyttårsaften`, `${nf1.format(s / 86400)} days before midnight on New Year's Eve`);
  if (s >= 2 * 3600) return tr(`${nf1.format(s / 3600)} timer før midnatt`, `${nf1.format(s / 3600)} hours before midnight`);
  if (s >= 120) return tr(`${nf1.format(s / 60)} minutter før midnatt`, `${nf1.format(s / 60)} minutes before midnight`);
  return tr(`${nf2.format(s)} sekunder før midnatt`, `${nf2.format(s)} seconds before midnight`);
}

// ---------- drawing ----------
const canvas = document.getElementById("gl"), ctx = canvas.getContext("2d");
let w = 0, h = 0, dpr = 1;
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  w = innerWidth;
  h = innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
}
const STARS = Array.from({ length: 260 }, (_, k) => [((k * 7919) % 1000) / 1000, ((k * 104729) % 997) / 997, 0.2 + ((k * 31) % 7) / 10]);
const RIGHT = 70; // px from the right edge of the screen to midnight
const LEFT_PANEL = () => (w > 900 ? 380 : 16); // the card covers the left of the screen

/* Ticks as [calendar seconds from 1 January, label, label only]: month boundaries with the name
   in the middle of the month, or days, hours, minutes or seconds, at most nine across. */
const STEPS = [[86400 * 10, "day"], [86400 * 5, "day"], [86400 * 2, "day"], [86400, "day"], [3600 * 12, "hour"], [3600 * 6, "hour"], [3600 * 3, "hour"],
  [3600, "hour"], [1800, "min"], [600, "min"], [300, "min"], [120, "min"], [60, "min"], [30, "sec"], [10, "sec"], [5, "sec"], [2, "sec"], [1, "sec"],
  [0.5, "sub"], [0.2, "sub"], [0.1, "sub"], [0.05, "sub"]];
function ticks(spanS) {
  const out = [];
  if (spanS > 60 * 86400) {
    // Month boundaries, every month or every second or third when the screen is narrow.
    const every = spanS > 200 * 86400 && w < 1100 ? 2 : 1;
    let start = 0;
    C.DAYS.forEach((d, m) => {
      out.push([start, ""]);
      if (m % every === 0) out.push([start + d * 43200, MON[m], true]);
      start += d * 86400;
    });
    return out;
  }
  const [step, kind] = [...STEPS].reverse().find(([s]) => spanS / s <= 9) || STEPS[0];
  for (let n = 0; n * step <= spanS * 1.001; n++) {
    const b = n * step, t = C.YEAR_S - b, c = C.calendar(Math.max(0, b - 1e-3) * C.PER_SECOND);
    const tod = (86400 - (b % 86400)) % 86400;
    const hh = Math.floor(tod / 3600 + 1e-9), mm = Math.floor((tod % 3600) / 60 + 1e-9), ss = Math.round(tod % 60);
    let label = kind === "day" ? (EN ? `${c.day} ${MON[c.month]}` : `${c.day}. ${MON[c.month]}`)
      : kind === "hour" ? (hh === 0 ? (EN ? `${c.day} ${MON[c.month]}` : `${c.day}. ${MON[c.month]}`) : `${pad(hh)}:00`) : kind === "min" ? `${pad(hh)}:${pad(mm)}` : kind === "sec" ? `${pad(hh)}:${pad(mm)}:${pad(ss % 60)}` : `${nf2.format(60 - b)} s`;
    if (b === 0) label = tr("midnatt", "midnight");
    out.push([t, label]);
  }
  return out;
}

let hits = [];
function draw(z) {
  const span = 10 ** z, spanS = span / C.PER_SECOND;
  const x0 = LEFT_PANEL(), x1 = w - RIGHT, k = (x1 - x0) / span; // px per year
  const xOf = (age) => x1 - age * k;
  const cy = Math.round(h * 0.55);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#02040a";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#cbd5e1";
  for (const [x, y, a] of STARS) {
    ctx.globalAlpha = a * 0.5;
    ctx.fillRect(x * w, y * h, 1, 1);
  }
  ctx.globalAlpha = 1;

  // The line, brighter towards today.
  const g = ctx.createLinearGradient(0, 0, x1, 0);
  g.addColorStop(0, "rgba(196,181,253,0.15)");
  g.addColorStop(1, "rgba(34,211,238,0.85)");
  ctx.fillStyle = g;
  ctx.fillRect(0, cy - 1, x1, 2);
  ctx.fillStyle = "#f0fbff";
  ctx.beginPath();
  ctx.arc(x1, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "600 12px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(tr("I dag", "Today"), x1, cy - 14);

  // Calendar ticks above the line, the same moments in real years below.
  ctx.font = "11px JetBrains Mono, ui-monospace, monospace";
  for (const [t, label, only] of ticks(spanS)) {
    const age = (C.YEAR_S - t) * C.PER_SECOND, x = xOf(age);
    if (x < 8 || x > x1 + 1) continue;
    ctx.fillStyle = "rgba(159,179,200,0.35)";
    if (!only) ctx.fillRect(Math.round(x), cy - 6, 1, 12);
    if (age === 0 || !label) continue;
    ctx.fillStyle = "#9fb3c8";
    ctx.fillText(label, x, cy + 26);
    ctx.fillStyle = "#5f7186";
    ctx.fillText(agoShort(age), x, cy + 42);
  }

  // The events: a dot on the line, and a label above or below, the one in focus first; a label
  // that would overlap one already placed is left out.
  const shown = EVENTS.map((e, i) => ({ e, i, x: xOf(e.age) })).filter((q) => q.x > -20 && q.x < x1 + 20);
  for (const { e, x } of shown) {
    ctx.fillStyle = KIND[e.kind][1];
    ctx.beginPath();
    ctx.arc(x, cy, e === EVENTS[focus] ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const order = [...shown].sort((a, b) => (b.i === focus) - (a.i === focus) || b.x - a.x);
  const placed = [], rows = [-70, -118, -166, 84 + 40, 132 + 40];
  hits = [];
  for (const q of order) {
    ctx.font = "11px JetBrains Mono, ui-monospace, monospace";
    const dw = ctx.measureText(when(q.e.age)).width;
    ctx.font = "600 13px Inter, system-ui, sans-serif";
    const tw = Math.max(ctx.measureText(q.e.name).width, dw, 70) + 14;
    const lx = Math.max(x0 + tw / 2, Math.min(w - tw / 2 - 8, q.x));
    const row = rows.find((r) => !placed.some((p) => p.r === r && Math.abs(p.x - lx) < (p.w + tw) / 2 + 6));
    if (row == null || q.x < x0 - 10) continue;
    placed.push({ r: row, x: lx, w: tw });
    const y = cy + row, col = KIND[q.e.kind][1];
    ctx.strokeStyle = q.i === focus ? col : "rgba(159,179,200,0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(q.x, cy + (row < 0 ? -6 : 6));
    ctx.lineTo(lx, row < 0 ? y + 6 : y - 16);
    ctx.stroke();
    ctx.fillStyle = q.i === focus ? "#f0fbff" : "#cfdceb";
    ctx.fillText(q.e.name, lx, y);
    ctx.font = "11px JetBrains Mono, ui-monospace, monospace";
    ctx.fillStyle = col;
    ctx.fillText(when(q.e.age), lx, y - 16);
    hits.push({ i: q.i, x: lx, y: y - 8, w: tw, h: 34 }, { i: q.i, x: q.x, y: cy, w: 16, h: 16 });
  }
}

// ---------- state ----------
let z = Z_MAX, target = z, playing = false, focus = 0, pinned = -1, last = performance.now();
const $ = (s) => document.querySelector(s);
const slider = $("#cal-zoom");
function nearest(zz) {
  let best = 0;
  EVENTS.forEach((e, i) => Math.abs(zOf(i) - zz) <= Math.abs(zOf(best) - zz) && (best = i));
  return best;
}
let shownCard = -1;
function caption(i) {
  focus = i;
  if (i === shownCard) return;
  shownCard = i;
  const e = EVENTS[i];
  $("#cal-kicker").textContent = KIND[e.kind][0];
  $("#cal-name").textContent = e.name;
  $("#cal-when").textContent = when(e.age);
  $("#cal-ago").textContent = ago(e.age);
  $("#cal-text").textContent = e.text;
  $("#cal-rel").textContent = tr(`Hvis universets historie var ett år, skjedde dette ${beforeText(e.age)}.`, `If the history of the universe were one year, this happened ${beforeText(e.age)}.`);
  const hsh = new URLSearchParams(location.hash.slice(1));
  hsh.set("hendelse", e.key);
  history.replaceState(null, "", `#${hsh}`);
}
function screenText() {
  const span = 10 ** z, s = span / C.PER_SECOND;
  const cal = s >= 2 * 86400 ? tr(`${nf.format(s / 86400)} dager`, `${nf.format(s / 86400)} days`) : s >= 7200 ? tr(`${nf.format(s / 3600)} timer`, `${nf.format(s / 3600)} hours`)
    : s >= 120 ? tr(`${nf.format(s / 60)} minutter`, `${nf.format(s / 60)} minutes`) : tr(`${nf.format(s)} sekunder`, `${nf.format(s)} seconds`);
  return tr(`Linja viser ${agoShort(span).replace(" år", "")} år, ${cal} i kalenderen`, `The line shows ${agoShort(span)}, ${cal} in the calendar`);
}
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (playing) {
    target = Math.max(Z_MIN, target - dt * ((Z_MAX - Z_MIN) / 60));
    if (target <= Z_MIN) setPlay(false);
  }
  z += (target - z) * Math.min(1, dt * 6);
  draw(z);
  slider.value = String(Math.round(((Z_MAX - z) / (Z_MAX - Z_MIN)) * 1000));
  caption(pinned >= 0 ? pinned : nearest(z));
  $("#cal-width").textContent = screenText();
  requestAnimationFrame(frame);
}
function go(i) {
  setPlay(false);
  pinned = Math.max(0, Math.min(EVENTS.length - 1, i));
  target = zOf(pinned);
}
const free = () => (pinned = -1);
function setPlay(on) {
  playing = on;
  if (on) free();
  if (on && target <= Z_MIN + 0.01) z = target = Z_MAX;
  $("[data-cal=play]").textContent = on ? "❚❚ Pause" : tr("▶ Fra Big Bang til i dag", "▶ From the Big Bang to today");
}

// ---------- input ----------
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  setPlay(false);
  free();
  target = Math.max(Z_MIN, Math.min(Z_MAX, target + e.deltaY * 0.0025));
}, { passive: false });
canvas.addEventListener("click", (e) => {
  const hit = hits.find((q) => Math.abs(e.clientX - q.x) <= q.w / 2 && Math.abs(e.clientY - q.y) <= q.h / 2);
  if (hit) go(hit.i);
});
slider.addEventListener("input", () => {
  setPlay(false);
  free();
  target = z = Z_MAX - (Number(slider.value) / 1000) * (Z_MAX - Z_MIN);
});
document.querySelector(".cal-bar").addEventListener("click", (e) => {
  const b = e.target.closest("[data-cal]");
  if (!b) return;
  if (b.dataset.cal === "play") setPlay(!playing);
  else go(focus + (b.dataset.cal === "next" ? 1 : -1));
});
addEventListener("keydown", (e) => {
  if (e.target.closest?.("input, textarea") && e.target !== slider) return;
  if (e.key === "ArrowRight") go(focus + 1);
  else if (e.key === "ArrowLeft") go(focus - 1);
  else if (e.key === " ") {
    e.preventDefault();
    setPlay(!playing);
  }
});
$("#open-about").addEventListener("click", () => ($("#about").hidden = false));
$("#about").addEventListener("click", (e) => (e.target.id === "about" || e.target.closest("[data-close]")) && ($("#about").hidden = true));
addEventListener("resize", resize);

// ---------- start ----------
resize();
W.arrival(9);
W.setupNav(9);
const want = EVENTS.findIndex((e) => e.key === new URLSearchParams(location.hash.slice(1)).get("hendelse"));
if (want >= 0) {
  pinned = want;
  z = target = zOf(want);
}
requestAnimationFrame(frame);
W.warpReady();
window.__cal = { EVENTS, zOf, go, C };
