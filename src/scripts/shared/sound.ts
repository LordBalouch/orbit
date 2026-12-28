/* ORBIT: sound. Off until the visitor turns it on (the button or M); the choice is remembered
   across pages and visits. Everything is made in the browser with the Web Audio API, no sound
   files:

   - a slow drone for each level, lower the further out you are, with a breath of filtered noise
     and now and then a soft bell that echoes away;
   - a whoosh when you warp between levels;
   - a soft chime at each stop on the guided tour.

   Browsers only start sound after a click or a key on the page. When the sound was on before,
   it starts again on the first click or key on the new page. */

import { tr } from "./language.ts";
import { local } from "./storage.ts";

const STORAGE_KEY = "orbit-sound";
/** Where the choice was remembered before the names in the code were English. */
const LEGACY_STORAGE_KEY = "orbit-lyd";
/** The root of the drone on each level of the zoom, in Hz: A1, G1, E1, D1, C1 at the black hole. */
const ROOTS: Readonly<Record<number, number>> = {
  1: 55,
  2: 49,
  3: 41.2,
  4: 36.7,
  5: 32.7,
  6: 30.9,
  7: 27.5,
};
const DEFAULT_ROOT = 55;
/** The bells use a pentatonic scale over the root, so any two of them sound well together. */
const BELL_STEPS = [8, 9, 10, 12, 13.5, 16, 18];
const UNLOCK_EVENTS = ["pointerdown", "keydown", "touchend"] as const;

interface Audio {
  ctx: AudioContext;
  master: GainNode;
  bus: GainNode;
  echo: DelayNode;
}
interface Drone {
  out: GainNode;
  sources: AudioScheduledSourceNode[];
}

let on = (local.get(STORAGE_KEY) ?? local.get(LEGACY_STORAGE_KEY)) === "1";
let audio: Audio | null = null;
let drone: Drone | null = null;
let level = 0;
let bellTimer = 0;
let button: HTMLButtonElement | null = null;
let noiseBuffer: AudioBuffer | null = null;

const rootOf = (at: number) => ROOTS[at] ?? DEFAULT_ROOT;

function createAudio(): Audio | null {
  if (audio) return audio;
  const Context =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) return null;
  const ctx = new Context();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  // Everything goes through a gentle compressor, so no layer can clip.
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.ratio.value = 4;
  compressor.connect(master);
  const bus = ctx.createGain();
  bus.gain.value = 1;
  bus.connect(compressor);
  // A feedback delay with a darkening filter in the loop: the echo of empty space.
  const echo = ctx.createDelay(2);
  echo.delayTime.value = 0.41;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.48;
  const dark = ctx.createBiquadFilter();
  dark.type = "lowpass";
  dark.frequency.value = 2200;
  echo.connect(dark).connect(feedback).connect(echo);
  dark.connect(compressor);
  document.addEventListener("visibilitychange", () => {
    if (!on) return;
    if (document.hidden) void ctx.suspend();
    else void ctx.resume();
  });
  audio = { ctx, master, bus, echo };
  return audio;
}

/** Brown noise: deep, like wind, not hiss. */
function noise(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  const length = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    samples[i] = last * 3.5;
  }
  noiseBuffer = buffer;
  return buffer;
}

/** A slow oscillator that sways a parameter. */
function sway(ctx: AudioContext, rate: number, depth: number, param: AudioParam): OscillatorNode {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.frequency.value = rate;
  gain.gain.value = depth;
  oscillator.connect(gain).connect(param);
  oscillator.start();
  return oscillator;
}

/** Root, fifth, a detuned octave and a sub-octave: frequency factor, wave, volume, sway rate. */
const DRONE_VOICES: readonly (readonly [number, OscillatorType, number, number])[] = [
  [1, "sine", 0.16, 0.07],
  [1.5, "triangle", 0.05, 0.05],
  [2.003, "sine", 0.06, 0.09],
  [0.5, "sine", 0.1, 0.04],
];

function startDrone(): void {
  if (drone || !audio || !level) return;
  const { ctx, bus } = audio;
  const t = ctx.currentTime;
  const root = rootOf(level);
  const sources: AudioScheduledSourceNode[] = [];
  const out = ctx.createGain();
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(1, t + 4);
  out.connect(bus);
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = 520;
  lowpass.Q.value = 2;
  lowpass.connect(out);
  sources.push(sway(ctx, 0.03, 260, lowpass.frequency));
  for (const [factor, type, volume, rate] of DRONE_VOICES) {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = root * factor;
    gain.gain.value = volume;
    sources.push(sway(ctx, rate, volume * 0.6, gain.gain));
    oscillator.connect(gain).connect(lowpass);
    oscillator.start();
    sources.push(oscillator);
  }
  // The breath: brown noise through a slowly wandering band.
  const breath = ctx.createBufferSource();
  breath.buffer = noise(ctx);
  breath.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 380;
  band.Q.value = 0.8;
  const breathGain = ctx.createGain();
  breathGain.gain.value = 0.05;
  sources.push(sway(ctx, 0.045, 220, band.frequency));
  sources.push(sway(ctx, 0.06, 0.03, breathGain.gain));
  breath.connect(band).connect(breathGain).connect(out);
  breath.start();
  sources.push(breath);
  drone = { out, sources };
  scheduleBells();
}

function stopDrone(): void {
  clearTimeout(bellTimer);
  if (!drone || !audio) return;
  const { out, sources } = drone;
  const t = audio.ctx.currentTime;
  drone = null;
  out.gain.cancelScheduledValues(t);
  out.gain.setValueAtTime(out.gain.value, t);
  out.gain.linearRampToValueAtTime(0, t + 1.5);
  setTimeout(() => sources.forEach((source) => source.stop()), 1700);
}

/** A soft bell: a sine with a slightly inharmonic partial, a quick start and a long fade, sent
    into the echo. */
function bell(frequency: number, volume = 0.05, delay = 0): void {
  if (!audio) return;
  const { ctx, bus, echo } = audio;
  const t = ctx.currentTime + delay;
  for (const [factor, partVolume] of [
    [1, volume],
    [2.76, volume * 0.25],
  ] as const) {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.frequency.value = frequency * factor;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(partVolume, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.5 / factor);
    oscillator.connect(gain);
    gain.connect(bus);
    gain.connect(echo);
    oscillator.start(t);
    oscillator.stop(t + 4);
  }
}

function scheduleBells(): void {
  clearTimeout(bellTimer);
  bellTimer = window.setTimeout(
    () => {
      if (!drone) return;
      const step = BELL_STEPS[Math.floor(Math.random() * BELL_STEPS.length)] ?? BELL_STEPS[0]!;
      bell(rootOf(level) * step, 0.025 + Math.random() * 0.02);
      scheduleBells();
    },
    5000 + Math.random() * 9000,
  );
}

function fadeMaster(to: number, seconds: number): void {
  if (!audio) return;
  const { ctx, master } = audio;
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(master.gain.value, t);
  master.gain.linearRampToValueAtTime(to, t + seconds);
}

/** Browsers keep a new context silent until a click or a key on this page. */
function whenAllowed(ctx: AudioContext, play: () => void): void {
  if (ctx.state === "running") {
    play();
    return;
  }
  ctx
    .resume()
    .then(() => {
      if (ctx.state === "running") play();
    })
    .catch(() => {});
  const unlock = () => {
    for (const type of UNLOCK_EVENTS) removeEventListener(type, unlock, true);
    if (!on) return;
    ctx
      .resume()
      .then(play)
      .catch(() => {});
  };
  for (const type of UNLOCK_EVENTS) addEventListener(type, unlock, true);
}

function begin(): void {
  const created = createAudio();
  if (!created) return;
  whenAllowed(created.ctx, () => {
    if (!on) return;
    fadeMaster(0.55, 2);
    startDrone();
  });
}

function end(): void {
  if (!audio) return;
  fadeMaster(0, 0.6);
  stopDrone();
}

function paintButton(): void {
  if (!button) return;
  button.setAttribute("aria-pressed", String(on));
  button.innerHTML = `${on ? tr("♪ Lyd på", "♪ Sound on") : tr("♪ Lyd av", "♪ Sound off")} <kbd>M</kbd>`;
}

function toggleSound(): void {
  on = !on;
  local.set(STORAGE_KEY, on ? "1" : "0");
  paintButton();
  if (on) begin();
  else end();
}

/* Called once by each page (from warp's setupNav). Adds the button to the corner at the bottom
   right and starts the drone for this level if the sound was on. */
export function setupSound(at: number): void {
  level = at;
  const tools = document.querySelector(".corner");
  if (tools && !button) {
    button = document.createElement("button");
    button.type = "button";
    button.className = "btn sound-btn";
    button.title = tr("Romlyd, laget i nettleseren (M)", "Space sound, made in the browser (M)");
    button.addEventListener("click", toggleSound);
    tools.append(button);
    paintButton();
  }
  addEventListener("keydown", (event) => {
    const target = event.target as Element | null;
    if (event.metaKey || event.ctrlKey || event.altKey || target?.closest?.("input, textarea"))
      return;
    if (event.key.toLowerCase() === "m") toggleSound();
  });
  if (on) begin();
}

const running = (): Audio | null => (on && audio && audio.ctx.state === "running" ? audio : null);

/* The warp: a rising or falling rush of noise and a sweeping tone. Arriving plays the second
   half, the rush settling down. Only when the sound is on and allowed. */
export function whoosh(direction: "in" | "out", arriving = false): void {
  if (on) createAudio();
  const live = running();
  if (!live) return;
  const { ctx, bus, echo } = live;
  const t = ctx.currentTime;
  const seconds = arriving ? 1.4 : 0.8;
  const up = direction === "out";
  const rush = ctx.createBufferSource();
  rush.buffer = noise(ctx);
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 1.6;
  const rushGain = ctx.createGain();
  const [from, to] = arriving
    ? [up ? 2400 : 300, up ? 260 : 1600]
    : [up ? 300 : 2400, up ? 2600 : 250];
  band.frequency.setValueAtTime(from, t);
  band.frequency.exponentialRampToValueAtTime(to, t + seconds);
  rushGain.gain.setValueAtTime(arriving ? 0.5 : 0.0001, t);
  rushGain.gain.exponentialRampToValueAtTime(arriving ? 0.0001 : 0.5, t + seconds);
  rush.connect(band).connect(rushGain).connect(bus);
  rushGain.connect(echo);
  rush.start(t);
  rush.stop(t + seconds + 0.05);
  const tone = ctx.createOscillator();
  const toneGain = ctx.createGain();
  tone.type = "sawtooth";
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = 900;
  tone.frequency.setValueAtTime(arriving ? 220 : 55, t);
  tone.frequency.exponentialRampToValueAtTime(arriving ? 40 : 330, t + seconds);
  toneGain.gain.setValueAtTime(arriving ? 0.06 : 0.0001, t);
  toneGain.gain.exponentialRampToValueAtTime(arriving ? 0.0001 : 0.06, t + seconds);
  tone.connect(lowpass).connect(toneGain).connect(bus);
  tone.start(t);
  tone.stop(t + seconds + 0.05);
}

/** A chime for each stop on the guided tour: two notes over the root of this level. */
export function chime(): void {
  if (!running()) return;
  const root = rootOf(level);
  bell(root * 12, 0.05);
  bell(root * 16, 0.04, 0.12);
}

/** The major pentatonic scale, as ratios over its root. */
const PENTATONIC = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];

/** A bell for a thing coming into view on the sizes page, at `position` 0 (the smallest) to 1
    (the largest) along the row: high for the small, five octaves down for the large, always on
    the pentatonic scale, so the journey plays as a tune. */
export function sizeNote(position: number): void {
  if (!running()) return;
  const total = PENTATONIC.length * 5;
  const k = Math.round((1 - Math.max(0, Math.min(1, position))) * (total - 1));
  const octave = Math.floor(k / PENTATONIC.length);
  bell(110 * 2 ** octave * PENTATONIC[k % PENTATONIC.length], 0.035);
}

/** Duck the drone for some seconds, so another sound (the chirp of a merger) is heard clearly. */
export function duck(seconds: number): void {
  if (!on || !audio || !drone) return;
  const { ctx, bus } = audio;
  const gain = bus.gain;
  const t = ctx.currentTime;
  gain.cancelScheduledValues(t);
  gain.setValueAtTime(gain.value, t);
  gain.linearRampToValueAtTime(0.15, t + 0.3);
  gain.setValueAtTime(0.15, t + seconds);
  gain.linearRampToValueAtTime(1, t + seconds + 1.5);
}
