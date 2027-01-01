/* ORBIT, theme: the distance ladder. How we know how far away things are, in six rungs from a
   laser echo off the Moon to the ruler in the background radiation. Each rung has a drawing that
   moves, a control with real numbers, and a link to where it shows in ORBIT. On the right, the
   ladder: how far each method reaches, on a logarithmic scale, overlapping the one below. */

import { arrival, setupNav, warpReady, warpTo } from "../shared/warp.ts";
import { EN, tr } from "../shared/language.ts";
import type { Bilingual } from "../shared/pages.ts";
import { HUBBLE, comoving, lookback } from "../cosmos/cosmology.ts";
import {
  LANDMARKS,
  LEGACY_RUNG_KEYS,
  PARSEC_LY,
  RUNGS,
  ARISTARCHUS_DEG,
  AU_KM,
  ENCKE_AU_KM,
  STADION_KM,
  SUPERNOVA_MAGNITUDE,
  TRUE_HALF_MOON_DEG,
  V1,
  apparentMagnitude,
  auFromGap,
  chordGapArcsec,
  circumferenceStadia,
  coinKm,
  distanceLy,
  echoSeconds,
  hubbleLy,
  leavitt,
  parallaxArcsec,
  sunOverMoon,
  sunsOf,
  type RungKey,
} from "./ladder.ts";
import { RUNG_TEXT } from "./rung-text.ts";
import { RUNG_PICTURES, type RungPicture } from "./pictures.ts";
import { setupMeasure } from "./measure.ts";
import { setupRoutes } from "./routes-view.ts";
import { setupAngles } from "./angles-view.ts";
import { setupBaade } from "./baade-view.ts";
import { setupChallenges } from "./challenges-view.ts";
import { setupPedigree } from "./pedigree-view.ts";
import { setupHistory } from "./history-view.ts";
import { setupTravel } from "./travel-view.ts";
import { setupModel } from "./model-view.ts";
import { setupReach } from "./reach-view.ts";
import { setupHorizons } from "./horizons-view.ts";
import { setupStretch } from "./stretch-view.ts";
import { setupQuiz } from "./quiz-view.ts";
import { arcText, fmt, fmt0, fmt1, fmt2, shortLightYears } from "./format.ts";
import {
  DRAWINGS,
  PARALLAX_FURTHEST,
  PARALLAX_NEAREST,
  Painter,
  moonKm,
  moonSurfaceKm,
  type Box,
  type LadderState,
} from "./drawings.ts";

const LEVEL = 10;
const pick = (words: Bilingual) => words[EN ? 1 : 0];
const SEE: Record<RungKey, string> = {
  ancient: tr("Se jorda på nivå 1", "See the Earth on level 1"),
  transit: tr("Se Venus på nivå 2", "See Venus on level 2"),
  laser: tr("Se Månen på nivå 2", "See the Moon on level 2"),
  parallax: tr("Se Proxima på nivå 3", "See Proxima on level 3"),
  cepheids: tr("Se det på nivå 4", "See it on level 4"),
  supernovae: tr("Se Comahopen på nivå 5", "See the Coma Cluster on level 5"),
  redshift: tr("Se det på nivå 4", "See it on level 4"),
  ruler: tr("Se bakgrunnsstrålingen på nivå 6", "See the background radiation on level 6"),
};

const state: LadderState = {
  rung: 0,
  shadowDeg: 7.2,
  transitGap: chordGapArcsec(ENCKE_AU_KM),
  halfMoonDeg: ARISTARCHUS_DEG,
  pulseAt: -1e9,
  parallaxLy: PARALLAX_NEAREST,
  cepheidDays: V1.days,
  supernovaLy: 1e9,
  redshift: 0.023,
};

// ---------- the controls: a slider on 0 to 1000 for each rung, mapped on a log scale ----------
interface Control {
  label: Bilingual;
  toSlider: () => number;
  fromSlider: (v: number) => void;
  output: () => string;
}

const logScale = (from: number, to: number) => ({
  value: (v: number) => from * (to / from) ** (v / 1000),
  slider: (x: number) => Math.round((1000 * Math.log10(x / from)) / Math.log10(to / from)),
});
const TRANSIT_SCALE = logScale(18, 72);
const PARALLAX_SCALE = logScale(PARALLAX_NEAREST, PARALLAX_FURTHEST);
const CEPHEID_SCALE = logScale(1, 100);
const SUPERNOVA_SCALE = logScale(1e7, 1e10);
const REDSHIFT_SCALE = logScale(0.001, 12);
const muted = (s: string) => `<br><span class="muted">${s}</span>`;

function parallaxOutput(): string {
  const ly = state.parallaxLy;
  const arcsec = parallaxArcsec(ly);
  const km = fmt.format(coinKm(arcsec));
  const text = tr(
    `<b>${shortLightYears(ly)}</b> unna: den vingler <b>${arcText(arcsec)}</b> til hver side, like lite som en mynt på 2 cm sett fra <b>${km} km</b>.`,
    `<b>${shortLightYears(ly)}</b> away: it wobbles <b>${arcText(arcsec)}</b> to each side, as small as a 2 cm coin seen from <b>${km} km</b>.`,
  );
  const limit = tr(
    "Her er Gaia på grensen av det den klarer for klare stjerner.",
    "Here Gaia is at the limit of what it can do for bright stars.",
  );
  return text + (ly > 5000 ? muted(limit) : "");
}

function cepheidOutput(): string {
  const days = fmt1.format(state.cepheidDays);
  const suns = fmt.format(sunsOf(leavitt(state.cepheidDays)));
  const v1 = shortLightYears(distanceLy(V1.magnitude, leavitt(V1.days)));
  return (
    tr(
      `${days} dager: den lyser som <b>${suns} soler</b>.`,
      `${days} days: it shines like <b>${suns} Suns</b>.`,
    ) +
    muted(
      tr(
        `V1 i Andromeda: 31,4 dager, men ser ut som størrelsesklasse 19,1. Det gir ${v1}.`,
        `V1 in Andromeda: 31.4 days, but looks like magnitude 19.1. That gives ${v1}.`,
      ),
    )
  );
}

function supernovaOutput(): string {
  const m = apparentMagnitude(SUPERNOVA_MAGNITUDE, state.supernovaLy);
  const fainter = 10 ** (0.4 * (m - 6));
  const away = shortLightYears(state.supernovaLy);
  const text = tr(
    `<b>${away}</b> unna ser den ut som størrelsesklasse <b>${fmt1.format(m)}</b>`,
    `<b>${away}</b> away it looks like magnitude <b>${fmt1.format(m)}</b>`,
  );
  if (fainter <= 1) return `${text}.`;
  const times = fmt.format(fainter);
  return (
    text +
    tr(
      `, ${times} ganger svakere enn de svakeste stjernene du ser med øyet.`,
      `, ${times} times fainter than the faintest stars you can see by eye.`,
    )
  );
}

function redshiftOutput(): string {
  const z = state.redshift;
  const now = shortLightYears(comoving(z) * PARSEC_LY * 1e6);
  const back = lookback(z);
  const stretch = fmt.format(z * 100);
  const travel =
    back >= 1
      ? tr(`${fmt.format(back)} milliarder`, `${fmt.format(back)} billion`)
      : tr(`${fmt.format(back * 1000)} millioner`, `${fmt.format(back * 1000)} million`);
  let text = tr(
    `Lyset er strukket <b>${stretch} %</b>. Galaksen er nå <b>${now}</b> unna, og lyset har vært <b>${travel} år</b> på vei.`,
    `The light is stretched by <b>${stretch} %</b>. The galaxy is now <b>${now}</b> away, and the light has travelled for <b>${travel} years</b>.`,
  );
  const hubble = shortLightYears(hubbleLy(z, HUBBLE));
  if (z < 0.1)
    text += muted(tr(`Hubbles lov alene gir ${hubble}.`, `Hubble's law alone gives ${hubble}.`));
  if (z > 1100)
    text += muted(
      tr(
        "Lenger kan vi ikke se: dette er bakgrunnsstrålingen.",
        "We cannot see further: this is the background radiation.",
      ),
    );
  return text;
}

function transitOutput(): string {
  const km = auFromGap(state.transitGap);
  return (
    tr(
      `Sporene ligger <b>${fmt1.format(state.transitGap)}″</b> fra hverandre. Da er sola <b>${fmt.format(km / 1e6)} millioner km</b> unna.`,
      `The chords are <b>${fmt1.format(state.transitGap)}″</b> apart. Then the Sun is <b>${fmt.format(km / 1e6)} million km</b> away.`,
    ) +
    muted(
      tr(
        `Encke fikk ${fmt.format(ENCKE_AU_KM / 1e6)} millioner km i 1824. Riktig er 149,6, som gir ${fmt1.format(chordGapArcsec(AU_KM))}″.`,
        `Encke got ${fmt.format(ENCKE_AU_KM / 1e6)} million km in 1824. The truth is 149.6, which gives ${fmt1.format(chordGapArcsec(AU_KM))}″.`,
      ),
    )
  );
}

const CONTROLS: Partial<Record<RungKey, Control>> = {
  transit: {
    label: ["Avstanden mellom sporene", "The gap between the chords"],
    toSlider: () => TRANSIT_SCALE.slider(state.transitGap),
    fromSlider: (v) => (state.transitGap = TRANSIT_SCALE.value(v)),
    output: transitOutput,
  },
  parallax: {
    label: ["Avstand til stjernen", "Distance to the star"],
    toSlider: () => PARALLAX_SCALE.slider(state.parallaxLy),
    fromSlider: (v) => (state.parallaxLy = PARALLAX_SCALE.value(v)),
    output: parallaxOutput,
  },
  cepheids: {
    label: ["Takten", "The beat"],
    toSlider: () => CEPHEID_SCALE.slider(state.cepheidDays),
    fromSlider: (v) => (state.cepheidDays = CEPHEID_SCALE.value(v)),
    output: cepheidOutput,
  },
  supernovae: {
    label: ["Avstand til galaksen", "Distance to the galaxy"],
    toSlider: () => SUPERNOVA_SCALE.slider(state.supernovaLy),
    fromSlider: (v) => (state.supernovaLy = SUPERNOVA_SCALE.value(v)),
    output: supernovaOutput,
  },
  redshift: {
    label: ["Rødforskyvningen z", "The redshift z"],
    toSlider: () => REDSHIFT_SCALE.slider(state.redshift),
    fromSlider: (v) => (state.redshift = REDSHIFT_SCALE.value(v)),
    output: redshiftOutput,
  },
};

// Rung 0 has two sliders: the shadow at Alexandria and the angle at half Moon.
const EARTH_ROUND_KM = 40075;
function shadowOutput(): string {
  const stadia = circumferenceStadia(state.shadowDeg);
  const km = Math.round((stadia * STADION_KM) / 100) * 100;
  const off = Math.round(((km - EARTH_ROUND_KM) / EARTH_ROUND_KM) * 100);
  return (
    tr(
      `Jorda er <b>${fmt0.format(Math.round(stadia / 100) * 100)} stadier</b> rundt, omtrent <b>${fmt0.format(km)} km</b>.`,
      `The Earth is <b>${fmt0.format(Math.round(stadia / 100) * 100)} stadia</b> round, about <b>${fmt0.format(km)} km</b>.`,
    ) +
    muted(
      tr(
        `Riktig er 40 075 km, så dette er ${off > 0 ? "+" : ""}${off} %.`,
        `The true value is 40,075 km, so this is ${off > 0 ? "+" : ""}${off} %.`,
      ),
    )
  );
}
function halfMoonOutput(): string {
  const times = sunOverMoon(state.halfMoonDeg);
  const km = times * 384400;
  const real = fmt.format(sunOverMoon(TRUE_HALF_MOON_DEG));
  return (
    tr(
      `Sola er <b>${fmt.format(times)} ganger</b> så langt unna som Månen, <b>${fmt.format(km / 1e6)} millioner km</b>.`,
      `The Sun is <b>${fmt.format(times)} times</b> as far as the Moon, <b>${fmt.format(km / 1e6)} million km</b>.`,
    ) +
    muted(
      tr(
        `Aristarkhos målte 87°. Riktig er 89,85°, som gir ${real} ganger og 150 millioner km.`,
        `Aristarchus measured 87°. The truth is 89.85°, which gives ${real} times and 150 million km.`,
      ),
    )
  );
}
function ancientControl(): string {
  return `<label class="lad-lab">${tr("Skyggen i Alexandria", "The shadow at Alexandria")}<input type="range" min="1" max="20" step="0.1" value="${state.shadowDeg}" data-input="shadow"></label>
    <div class="lad-out mono" data-out="shadow">${shadowOutput()}</div>
    <label class="lad-lab">${tr("Vinkelen mellom Månen og Sola ved halvmåne", "The angle between the Moon and the Sun at half Moon")}<input type="range" min="80" max="89.9" step="0.01" value="${state.halfMoonDeg}" data-input="halfmoon"></label>
    <div class="lad-out mono" data-out="halfmoon">${halfMoonOutput()}</div>`;
}

function laserControl(): string {
  const centres = moonKm();
  return `<button type="button" class="btn primary" data-lad="pulse">${tr("Send en laserpuls", "Fire a laser pulse")}</button>
    <div class="lad-out mono">${tr("Månen akkurat nå", "The Moon right now")}: <b>${fmt0.format(Math.round(centres))} km</b> ${tr("midt til midt", "centre to centre")}.<br>
    ${tr("Ekkoet kommer etter", "The echo returns after")} <b>${fmt2.format(echoSeconds(moonSurfaceKm(centres)))} s</b>.</div>`;
}

function controlHtml(key: RungKey): string {
  if (key === "laser") return laserControl();
  if (key === "ancient") return ancientControl();
  const control = CONTROLS[key];
  if (!control) return "";
  return `<label class="lad-lab">${pick(control.label)}<input type="range" min="0" max="1000" value="${control.toSlider()}" data-input></label><div class="lad-out mono" id="lad-out"></div>`;
}

// ---------- the page ----------
function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}
const canvas = element<HTMLCanvasElement>("#gl");
const painter = new Painter(canvas.getContext("2d") as CanvasRenderingContext2D);
const { ctx } = painter;
const cardElement = element(".lad-card");
const steps = element("#lad-steps");
const view = {
  kicker: element("#lad-kicker"),
  name: element("#lad-name"),
  range: element("#lad-range"),
  text: element("#lad-text"),
  control: element("#lad-ctl"),
  note: element("#lad-note"),
  see: element("#lad-see"),
  picture: element<HTMLImageElement>("#lad-pic-img"),
  pictureCaption: element("#lad-pic-cap"),
  previous: element<HTMLButtonElement>('[data-lad="prev"]'),
  next: element<HTMLButtonElement>('[data-lad="next"]'),
};

let width = 0;
let height = 0;
let pixelRatio = 1;
function resize(): void {
  pixelRatio = Math.min(2, devicePixelRatio || 1);
  width = innerWidth;
  height = innerHeight;
  canvas.width = width * pixelRatio;
  canvas.height = height * pixelRatio;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
}

const LADDER_WIDTH = 300;
const WIDE = 900;
/** Where the drawing goes: between the card and the ladder. */
function drawingBox(): Box {
  const card = cardElement.getBoundingClientRect();
  const x = width > WIDE ? card.right + 30 : 20;
  const x1 = width > WIDE ? width - LADDER_WIDTH - 20 : width - 20;
  return { x, y: 150, w: Math.max(200, x1 - x), h: Math.max(200, height - 150 - 140) };
}

// ---------- the ladder ----------
const LOG_MIN = -9.6;
const LOG_MAX = 11;
const COLUMN_WIDTH = 18;
let rungBoxes: Box[] = [];

function drawLadder(): void {
  if (width <= WIDE) {
    rungBoxes = [];
    return;
  }
  const x = width - LADDER_WIDTH + 10;
  const y0 = 150;
  const y1 = height - 130;
  const Y = (ly: number) => y1 - ((Math.log10(ly) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (y1 - y0);
  const axis = x + 120;
  painter.line(axis, y0, axis, y1, "rgba(148,163,184,0.35)");
  painter.text(tr("hvor langt hver metode rekker", "how far each method reaches"), x, y0 - 14, {
    size: 10.5,
  });
  for (const [ly, name] of LANDMARKS) {
    const y = Y(ly);
    ctx.fillStyle = "rgba(148,163,184,0.7)";
    ctx.fillRect(axis - 4, y, 8, 1);
    painter.text(pick(name), axis - 8, y + 4, { align: "right", size: 10.5 });
  }
  rungBoxes = RUNGS.map((rung, k) => {
    const cx = axis + 12 + k * (COLUMN_WIDTH + 6);
    const top = Y(rung.far);
    const bottom = Y(rung.near);
    const on = k === state.rung;
    ctx.fillStyle = rung.color;
    ctx.globalAlpha = on ? 0.95 : 0.35;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(cx, top, COLUMN_WIDTH, bottom - top, 5);
    else ctx.rect(cx, top, COLUMN_WIDTH, bottom - top);
    ctx.fill();
    ctx.globalAlpha = 1;
    painter.text(String(k + 1), cx + COLUMN_WIDTH / 2, bottom + 14, {
      align: "center",
      size: 11,
      color: on ? "#fff" : "#64748b",
    });
    return { x: cx - 3, y: top, w: COLUMN_WIDTH + 6, h: bottom - top + 18 };
  });
}

const rungAt = (px: number, py: number) =>
  rungBoxes.findIndex((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);

// ---------- the real picture for each rung ----------
const pictureUrl = (p: RungPicture) => new URL(`img/${p.file}`, document.baseURI).href;
const licenseText = (p: RungPicture) =>
  p.license === "PD" ? tr("fri bruk", "public domain") : p.license;
const bigPicture = element("#pic");

function showPicture(p: RungPicture): void {
  view.picture.src = pictureUrl(p);
  view.picture.alt = pick(p.caption);
  view.pictureCaption.textContent = `${pick(p.caption)} ⤢`;
  element("#lad-pic").setAttribute(
    "aria-label",
    `${pick(p.caption)} ${tr("Åpne bildet stort, med kreditering.", "Open the picture large, with credit.")}`,
  );
}

/** The element to give focus back to when the large picture closes. */
let pictureFrom: HTMLElement | null = null;
function openPicture(p: RungPicture = RUNG_PICTURES[RUNGS[state.rung].key]): void {
  pictureFrom = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const img = element<HTMLImageElement>("#pic-img");
  img.src = pictureUrl(p);
  img.alt = pick(p.caption);
  const caption = element("#pic-cap");
  const credit = document.createElement("span");
  const link = document.createElement("a");
  credit.className = "muted";
  credit.textContent = `${tr("Bildet", "Image")}: ${p.credit} · ${licenseText(p)} · `;
  link.href = p.source;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = tr("kilde", "source");
  credit.append(link);
  caption.replaceChildren(pick(p.caption), document.createElement("br"), credit);
  bigPicture.hidden = false;
  bigPicture.querySelector<HTMLElement>("[data-close]")?.focus();
}
bigPicture.addEventListener("click", (e) => {
  const from = e.target as Element;
  if (from === bigPicture || from.closest("[data-close]")) closePicture();
});
function closePicture(): void {
  bigPicture.hidden = true;
  (pictureFrom ?? element("#lad-pic")).focus();
}

// ---------- the card ----------
function showOutput(): void {
  const out = document.querySelector("#lad-out");
  const control = CONTROLS[RUNGS[state.rung].key];
  if (out && control) out.innerHTML = control.output();
}

function showCard(): void {
  const rung = RUNGS[state.rung];
  const words = RUNG_TEXT[rung.key];
  view.kicker.textContent = tr(
    `Trinn ${state.rung + 1} av ${RUNGS.length}`,
    `Rung ${state.rung + 1} of ${RUNGS.length}`,
  );
  view.name.textContent = pick(words.name);
  view.name.style.color = rung.color;
  view.range.textContent = `${pick(words.reach)} · ${shortLightYears(rung.near)} – ${shortLightYears(rung.far)}`;
  view.text.innerHTML = words.text[EN ? 1 : 0].map((p) => `<p>${p}</p>`).join("");
  view.control.innerHTML = controlHtml(rung.key);
  view.note.textContent = pick(words.note);
  showPicture(RUNG_PICTURES[rung.key]);
  view.see.textContent = `${SEE[rung.key]} ›`;
  view.previous.disabled = state.rung === 0;
  view.next.disabled = state.rung === RUNGS.length - 1;
  showOutput();
  [...steps.children].forEach((b, k) => b.setAttribute("aria-selected", String(k === state.rung)));
  const hash = new URLSearchParams(location.hash.slice(1));
  hash.delete("trinn");
  hash.set("rung", rung.key);
  history.replaceState(null, "", `#${hash}`);
}

function goTo(k: number): void {
  state.rung = Math.max(0, Math.min(RUNGS.length - 1, k));
  if (RUNGS[state.rung].key === "laser") state.pulseAt = performance.now() / 1000 + 0.6;
  showCard();
}

// ---------- input ----------
steps.innerHTML = RUNGS.map(
  (rung, k) =>
    `<button type="button" class="btn" role="tab" data-k="${k}"><i style="background:${rung.color}"></i>${k + 1} ${pick(RUNG_TEXT[rung.key].short)}</button>`,
).join("");
steps.addEventListener("click", (e) => {
  const button = (e.target as Element).closest<HTMLElement>("[data-k]");
  if (button) goTo(Number(button.dataset.k));
});
cardElement.addEventListener("click", (e) => {
  const button = (e.target as Element).closest<HTMLElement>("[data-lad]");
  const action = button?.dataset.lad;
  if (action === "prev") goTo(state.rung - 1);
  else if (action === "next") goTo(state.rung + 1);
  else if (action === "pulse") state.pulseAt = performance.now() / 1000;
  else if (action === "pic") openPicture();
  else if (action === "see") {
    const rung = RUNGS[state.rung];
    const at = rung.href.indexOf("#");
    warpTo(rung.level, LEVEL, at >= 0 ? rung.href.slice(at) : "", "in");
  }
});
cardElement.addEventListener("input", (e) => {
  const input = e.target as HTMLInputElement;
  if (!("input" in input.dataset)) return;
  const which = input.dataset.input;
  if (which === "shadow" || which === "halfmoon") {
    if (which === "shadow") state.shadowDeg = Number(input.value);
    else state.halfMoonDeg = Number(input.value);
    const out = cardElement.querySelector(`[data-out="${which}"]`);
    if (out) out.innerHTML = which === "shadow" ? shadowOutput() : halfMoonOutput();
    return;
  }
  CONTROLS[RUNGS[state.rung].key]?.fromSlider(Number(input.value));
  showOutput();
});
canvas.addEventListener("click", (e) => {
  const k = rungAt(e.clientX, e.clientY);
  if (k >= 0) goTo(k);
});
canvas.addEventListener("mousemove", (e) => {
  canvas.style.cursor = rungAt(e.clientX, e.clientY) >= 0 ? "pointer" : "default";
});
addEventListener("keydown", (e) => {
  if (!bigPicture.hidden) {
    if (e.key === "Escape") closePicture();
    return;
  }
  if (shownView !== "ladder") return;
  if ((e.target as Element).closest?.("input, textarea")) return;
  if (e.key === "ArrowUp" || e.key === "ArrowRight") goTo(state.rung + 1);
  else if (e.key === "ArrowDown" || e.key === "ArrowLeft") goTo(state.rung - 1);
  else return;
  e.preventDefault();
});
const about = element("#about");
element("#open-about").addEventListener("click", () => {
  about.hidden = false;
});
about.addEventListener("click", (e) => {
  const from = e.target as Element;
  if (from === about || from.closest("[data-close]")) about.hidden = true;
});
addEventListener("resize", resize);

// ---------- the tabs: the ladder, and measure it yourself ----------
type View = "ladder" | "measure" | "routes" | "pedigree" | "history" | "far" | "journey";
let journey: { show: () => void; hide: () => void } | undefined;
let routesMade = false;
let pedigreeMade = false;
let historyMade = false;
let farMade = false;
let shownView: View = "ladder";
let measure: ReturnType<typeof setupMeasure> | undefined;
const modes = [...document.querySelectorAll<HTMLElement>("#mode [data-mode]")];
const ladderParts = [canvas, cardElement, steps, element(".hud-bl > span:first-child")];
function setView(next: View): void {
  shownView = next;
  for (const b of modes) b.setAttribute("aria-pressed", String(b.dataset.mode === next));
  for (const part of ladderParts) part.hidden = next !== "ladder";
  element("#measure").hidden = next !== "measure";
  element("#routes").hidden = next !== "routes";
  element("#pedigree").hidden = next !== "pedigree";
  element("#history").hidden = next !== "history";
  element("#far").hidden = next !== "far";
  element("#journey-view").hidden = next !== "journey";
  if (next === "journey") {
    if (journey) journey.show();
    else
      void import("./journey.ts").then(({ setupJourney }) => {
        journey = setupJourney();
        if (shownView === "journey") journey.show();
      });
  } else journey?.hide();
  if (next === "routes" && !routesMade) {
    routesMade = true;
    setupRoutes((p) => openPicture(p));
  }
  if (next === "pedigree" && !pedigreeMade) {
    pedigreeMade = true;
    setupAngles();
    setupPedigree((key) => {
      setView("ladder");
      goTo(RUNGS.findIndex((r) => r.key === key));
      steps.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
    });
  }
  if (next === "history" && !historyMade) {
    historyMade = true;
    setupHistory((p) => openPicture(p));
    setupBaade();
  }
  if (next === "far" && !farMade) {
    farMade = true;
    setupTravel();
    setupModel();
    setupStretch();
    setupHorizons();
    setupReach();
    setupQuiz();
  }
  if (next === "measure") {
    measure ??= setupMeasure();
    measure.show();
  } else measure?.hide();
  const hash = new URLSearchParams(location.hash.slice(1));
  if (next === "ladder") hash.delete("view");
  else hash.set("view", next);
  history.replaceState(null, "", `#${hash}`);
}
for (const b of modes) b.addEventListener("click", () => setView(b.dataset.mode as View));

function frame(now: number): void {
  requestAnimationFrame(frame);
  if (shownView !== "ladder") return;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  DRAWINGS[RUNGS[state.rung].key](painter, drawingBox(), now / 1000, state);
  drawLadder();
}

// ---------- start ----------
resize();
arrival(LEVEL);
setupNav(LEVEL);
const hash = new URLSearchParams(location.hash.slice(1));
const wanted = hash.get("rung") ?? hash.get("trinn") ?? "";
const wantedIndex = RUNGS.findIndex((r) => r.key === (LEGACY_RUNG_KEYS[wanted] ?? wanted));
goTo(Math.max(0, wantedIndex));
const wantedView = hash.get("view");
const VIEWS: readonly View[] = ["measure", "routes", "pedigree", "history", "far", "journey"];
const shown = VIEWS.find((v) => v === wantedView);
if (shown) setView(shown);
setupChallenges();
requestAnimationFrame(frame);
warpReady();
declare global {
  interface Window {
    __ladder?: unknown;
  }
}
window.__ladder = { state, goTo, RUNGS };
