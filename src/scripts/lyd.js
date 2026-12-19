/* ORBIT: sound. Off until the visitor turns it on (the button or M); the choice is remembered
   across pages and visits. Everything is made in the browser with the Web Audio API, no sound
   files:

   - a slow drone for each level, lower the further out you are, with a breath of filtered noise
     and now and then a soft bell that echoes away;
   - a whoosh when you warp between levels;
   - a soft chime at each stop on the guided tour.

   Browsers only start sound after a click or a key on the page. When the sound was on before,
   it starts again on the first click or key on the new page. */

import { tr } from "./sprak.js";

const KEY = "orbit-lyd";
// The root of the drone on each level, in Hz: A1, G1, E1, D1, and C1 at the black hole.
const ROOT = { 1: 55, 2: 49, 3: 41.2, 4: 36.7, 5: 32.7, 6: 30.9, 7: 27.5 };
// The bells use a pentatonic scale over the root, so any two of them sound well together.
const BELLS = [8, 9, 10, 12, 13.5, 16, 18];

let on = false;
try {
  on = localStorage.getItem(KEY) === "1";
} catch {
  // no storage: the sound starts off on every page
}
let ctx = null, master = null, bus = null, echo = null, drone = null, level = 0, bellTimer = 0, button = null;

function context() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  // Everything goes through a gentle compressor, so no layer can clip.
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 4;
  comp.connect(master);
  bus = ctx.createGain();
  bus.gain.value = 1;
  bus.connect(comp);
  // A feedback delay with a darkening filter in the loop: the echo of empty space.
  const d = ctx.createDelay(2);
  d.delayTime.value = 0.41;
  const fb = ctx.createGain();
  fb.gain.value = 0.48;
  const dark = ctx.createBiquadFilter();
  dark.type = "lowpass";
  dark.frequency.value = 2200;
  d.connect(dark).connect(fb).connect(d);
  dark.connect(comp);
  echo = d;
  document.addEventListener("visibilitychange", () => {
    if (!on) return;
    if (document.hidden) ctx.suspend();
    else ctx.resume();
  });
  return ctx;
}

let noiseBuf = null;
function noise() {
  if (noiseBuf) return noiseBuf;
  // Brown noise: deep, like wind, not hiss.
  const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < n; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    x[i] = last * 3.5;
  }
  noiseBuf = b;
  return b;
}

function lfo(rate, depth, param) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = rate;
  g.gain.value = depth;
  o.connect(g).connect(param);
  o.start();
  return o;
}

function startDrone() {
  if (drone || !ctx || !level) return;
  const t = ctx.currentTime, root = ROOT[level] || 55, nodes = [];
  const out = ctx.createGain();
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(1, t + 4);
  out.connect(bus);
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 520;
  lp.Q.value = 2;
  lp.connect(out);
  nodes.push(lfo(0.03, 260, lp.frequency));
  // Root, fifth and a detuned octave, each breathing at its own slow rate.
  [[1, "sine", 0.16, 0.07], [1.5, "triangle", 0.05, 0.05], [2.003, "sine", 0.06, 0.09], [0.5, "sine", 0.1, 0.04]].forEach(([mul, type, vol, rate]) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.value = root * mul;
    g.gain.value = vol;
    nodes.push(lfo(rate, vol * 0.6, g.gain));
    o.connect(g).connect(lp);
    o.start();
    nodes.push(o);
  });
  // The breath: brown noise through a slowly wandering band.
  const src = ctx.createBufferSource();
  src.buffer = noise();
  src.loop = true;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 380;
  bp.Q.value = 0.8;
  const ng = ctx.createGain();
  ng.gain.value = 0.05;
  nodes.push(lfo(0.045, 220, bp.frequency));
  nodes.push(lfo(0.06, 0.03, ng.gain));
  src.connect(bp).connect(ng).connect(out);
  src.start();
  nodes.push(src);
  drone = { out, nodes };
  bells();
}

function stopDrone() {
  clearTimeout(bellTimer);
  if (!drone) return;
  const { out, nodes } = drone, t = ctx.currentTime;
  drone = null;
  out.gain.cancelScheduledValues(t);
  out.gain.setValueAtTime(out.gain.value, t);
  out.gain.linearRampToValueAtTime(0, t + 1.5);
  setTimeout(() => nodes.forEach((n) => n.stop()), 1700);
}

// A soft bell: a sine with a slightly inharmonic partial, a quick start and a long fade, sent
// into the echo.
function bell(freq, vol = 0.05, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  [[1, vol], [2.76, vol * 0.25]].forEach(([mul, v]) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq * mul;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5 / mul);
    o.connect(g);
    g.connect(bus);
    g.connect(echo);
    o.start(t);
    o.stop(t + 4);
  });
}

function bells() {
  clearTimeout(bellTimer);
  bellTimer = setTimeout(() => {
    if (!drone) return;
    const root = ROOT[level] || 55;
    bell(root * BELLS[Math.floor(Math.random() * BELLS.length)], 0.025 + Math.random() * 0.02);
    bells();
  }, 5000 + Math.random() * 9000);
}

function fadeMaster(to, secs) {
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(master.gain.value, t);
  master.gain.linearRampToValueAtTime(to, t + secs);
}

// Browsers keep a new context silent until a click or a key on this page.
function whenAllowed(fn) {
  if (ctx.state === "running") return fn();
  ctx.resume().then(() => ctx.state === "running" && fn()).catch(() => {});
  const go = () => {
    ["pointerdown", "keydown", "touchend"].forEach((ev) => removeEventListener(ev, go, true));
    if (!on) return;
    ctx.resume().then(fn).catch(() => {});
  };
  ["pointerdown", "keydown", "touchend"].forEach((ev) => addEventListener(ev, go, true));
}

function begin() {
  if (!context()) return;
  whenAllowed(() => {
    if (!on) return;
    fadeMaster(0.55, 2);
    startDrone();
  });
}

function end() {
  if (!ctx) return;
  fadeMaster(0, 0.6);
  stopDrone();
}

function paint() {
  if (!button) return;
  button.setAttribute("aria-pressed", String(on));
  button.innerHTML = `${on ? tr("♪ Lyd på", "♪ Sound on") : tr("♪ Lyd av", "♪ Sound off")} <kbd>M</kbd>`;
}

export function toggle() {
  on = !on;
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    // remembered for this page only
  }
  paint();
  on ? begin() : end();
}

/* Called once by each page (from warp.setupNav). Adds the button to the tools in the top right
   and starts the drone for this level if the sound was on. */
export function setup(lvl) {
  level = lvl;
  const tools = document.querySelector(".hud-tr .tools");
  if (tools && !button) {
    button = document.createElement("button");
    button.type = "button";
    button.className = "btn sound-btn";
    button.title = tr("Romlyd, laget i nettleseren (M)", "Space sound, made in the browser (M)");
    button.addEventListener("click", toggle);
    tools.appendChild(button);
    paint();
  }
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.("input, textarea")) return;
    if (e.key.toLowerCase() === "m") toggle();
  });
  if (on) begin();
}

/* The warp: a rising or falling rush of noise and a sweeping tone. dir "out" or "in"; arriving
   plays the second half, the rush settling down. Only when the sound is on and allowed. */
export function whoosh(dir, arriving = false) {
  if (!on || !context() || ctx.state !== "running") return;
  const t = ctx.currentTime, secs = arriving ? 1.4 : 0.8;
  const up = dir === "out";
  const src = ctx.createBufferSource();
  src.buffer = noise();
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 1.6;
  const g = ctx.createGain();
  const [f0, f1] = arriving ? [up ? 2400 : 300, up ? 260 : 1600] : [up ? 300 : 2400, up ? 2600 : 250];
  bp.frequency.setValueAtTime(f0, t);
  bp.frequency.exponentialRampToValueAtTime(f1, t + secs);
  g.gain.setValueAtTime(arriving ? 0.5 : 0.0001, t);
  g.gain.exponentialRampToValueAtTime(arriving ? 0.0001 : 0.5, t + secs);
  src.connect(bp).connect(g).connect(bus);
  g.connect(echo);
  src.start(t);
  src.stop(t + secs + 0.05);
  const o = ctx.createOscillator(), og = ctx.createGain();
  o.type = "sawtooth";
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 900;
  o.frequency.setValueAtTime(arriving ? 220 : 55, t);
  o.frequency.exponentialRampToValueAtTime(arriving ? 40 : 330, t + secs);
  og.gain.setValueAtTime(arriving ? 0.06 : 0.0001, t);
  og.gain.exponentialRampToValueAtTime(arriving ? 0.0001 : 0.06, t + secs);
  o.connect(lp).connect(og).connect(bus);
  o.start(t);
  o.stop(t + secs + 0.05);
}

// A chime for each stop on the guided tour: two notes over the root of this level.
export function chime() {
  if (!on || !ctx || ctx.state !== "running") return;
  const root = ROOT[level] || 55;
  bell(root * 12, 0.05);
  bell(root * 16, 0.04, 0.12);
}

/* Duck the drone for secs, so another sound (the chirp of a collision) is heard clearly. */
export function duck(secs) {
  if (!on || !ctx || !drone) return;
  const p = bus.gain, t = ctx.currentTime;
  p.cancelScheduledValues(t);
  p.setValueAtTime(p.value, t);
  p.linearRampToValueAtTime(0.15, t + 0.3);
  p.setValueAtTime(0.15, t + secs);
  p.linearRampToValueAtTime(1, t + secs + 1.5);
}

/* For testing: whether the sound is on, the state of the context, and the level coming out
   right now (RMS, 0 when silent). */
let meter = null;
export function status() {
  let rms = 0;
  if (ctx && master) {
    if (!meter) {
      meter = ctx.createAnalyser();
      meter.fftSize = 2048;
      master.connect(meter);
    }
    const x = new Float32Array(meter.fftSize);
    meter.getFloatTimeDomainData(x);
    rms = Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length);
  }
  return { on, state: ctx?.state ?? null, drone: !!drone, level, rms };
}
