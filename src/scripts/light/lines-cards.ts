/* ORBIT, theme: light, the tab «The bar codes»: the lines of each kind of atom, a game where you
   find the atoms in six real light sources, and the Doppler wobble that found the first planet
   around another sun. */

import type { Card } from "../shared/card-page.ts";
import { tr } from "../shared/language.ts";
import { drawLabel } from "../theories/plot.ts";
import { big, sig3 } from "./format.ts";
import { check, ELEMENTS, linesOf, SOURCES } from "./lines.ts";
import { EARTH_KG, JUPITER_KG, lineShift, SUN_KG, spectralColour, wobbleSpeed } from "./physics.ts";

const FROM_NM = 380;
const TO_NM = 720;

function output(article: HTMLElement, html: string): void {
  const out = article.querySelector<HTMLElement>("[data-out]");
  if (out) out.innerHTML = html;
}

function pressOne(article: HTMLElement, attribute: string, value: string): void {
  for (const b of article.querySelectorAll<HTMLButtonElement>(`[${attribute}]`))
    b.setAttribute("aria-pressed", String(b.getAttribute(attribute) === value));
}

/** A strip of spectrum: bright lines on black, or dark lines on a rainbow. */
function strip(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  y: number,
  h: number,
  lines: readonly number[],
  dark: boolean,
): void {
  const x = (nm: number) => x0 + ((nm - FROM_NM) / (TO_NM - FROM_NM)) * (x1 - x0);
  if (dark) {
    for (let px = x0; px < x1; px++) {
      ctx.fillStyle = spectralColour(FROM_NM + ((px - x0) / (x1 - x0)) * (TO_NM - FROM_NM));
      ctx.fillRect(px, y, 1.5, h);
    }
  } else {
    ctx.fillStyle = "#000";
    ctx.fillRect(x0, y, x1 - x0, h);
  }
  for (const nm of lines) {
    if (nm < FROM_NM || nm > TO_NM) continue;
    ctx.fillStyle = dark ? "rgba(0,0,0,0.85)" : spectralColour(nm);
    ctx.fillRect(x(nm) - 1, y, 2.5, h);
  }
  ctx.strokeStyle = "rgba(148,180,220,0.3)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x0, y, x1 - x0, h);
}

function nmAxis(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number): void {
  ctx.fillStyle = "#7f93a8";
  ctx.font = "10px JetBrains Mono, ui-monospace, monospace";
  ctx.textAlign = "center";
  for (let nm = 400; nm <= 700; nm += 100)
    ctx.fillText(`${nm} nm`, x0 + ((nm - FROM_NM) / (TO_NM - FROM_NM)) * (x1 - x0), y);
}

// ── Each atom's bar code ─────────────────────────────────────────────────────────────────────

let shown = "H";

function barcodeText(): string {
  const element = ELEMENTS.find((e) => e.key === shown) ?? ELEMENTS[0];
  return `<b>${element.symbol}</b>, ${element.name}: ${element.lines
    .slice()
    .sort((a, b) => a - b)
    .map((nm) => sig3.format(nm))
    .join(" · ")} nm`;
}

const barcodeCard: Card = {
  id: "barcodes",
  group: "lines",
  kind: "measured",
  title: tr("Hvert stoff har sin strekkode", "Every element has its bar code"),
  status: tr(
    "Slik vet vi hva stjerner er laget av, uten å reise dit",
    "This is how we know what stars are made of, without going there",
  ),
  text: tr(
    "Et atom kan bare ta imot eller gi fra seg lys med helt bestemte bølgelengder, de som passer avstanden mellom elektronenes trinn. Varm, tynn gass lyser derfor i skarpe linjer. Skinner lys gjennom kjøligere gass, mangler de samme linjene. I 1835 skrev filosofen Auguste Comte at vi aldri ville få vite hva stjernene er laget av. 25 år senere viste Kirchhoff og Bunsen at linjene i sola var de samme som i laben.",
    "An atom can only take in or give off light at exact wavelengths, the ones that match the gaps between its electrons' steps. Hot, thin gas therefore glows in sharp lines. When light shines through cooler gas, the same lines are missing. In 1835 the philosopher Auguste Comte wrote that we would never know what the stars are made of. 25 years later Kirchhoff and Bunsen showed that the lines in the Sun were the same as in the lab.",
  ),
  note: tr(
    "Linjene står der NIST-databasen (Atomic Spectra Database) sier, de sterkeste i synlig lys. Hvor sterk hver linje er, er ikke tegnet.",
    "The lines sit where the NIST Atomic Spectra Database puts them, the strongest in visible light. How strong each line is, is not drawn.",
  ),
  draw(ctx, w, h) {
    const element = ELEMENTS.find((e) => e.key === shown) ?? ELEMENTS[0];
    const x0 = 18;
    const x1 = w - 18;
    const bar = Math.min(60, (h - 110) / 2);
    drawLabel(ctx, x0, 34, tr("Varm gass: lyse linjer", "Hot gas: bright lines"), "#cbd5e1");
    strip(ctx, x0, x1, 42, bar, element.lines, false);
    const y2 = 42 + bar + 34;
    drawLabel(
      ctx,
      x0,
      y2 - 8,
      tr("Lys gjennom kjøligere gass: mørke linjer", "Light through cooler gas: dark lines"),
      "#cbd5e1",
    );
    strip(ctx, x0, x1, y2, bar, element.lines, true);
    nmAxis(ctx, x0, x1, y2 + bar + 16);
  },
  controls:
    () => `<div class="seg" role="group" aria-label="${tr("Stoff", "Element")}">${ELEMENTS.map(
      (e) =>
        `<button type="button" data-element="${e.key}" aria-pressed="${e.key === shown}" title="${e.name}">${e.symbol}</button>`,
    ).join("")}</div>
    <p class="note" aria-live="polite" data-out>${barcodeText()}</p>`,
  act(el, article) {
    if (!el.dataset.element) return;
    shown = el.dataset.element;
    pressOne(article, "data-element", shown);
    output(article, barcodeText());
  },
};

// ── The game: which atoms? ───────────────────────────────────────────────────────────────────

let source = 0;
const chosen = new Set<string>();
const solved = new Set<string>();

function mysteryText(): string {
  const s = SOURCES[source];
  const result = check(chosen, s.answer);
  const score = `${tr("Løst", "Solved")}: ${solved.size} ${tr("av", "of")} ${SOURCES.length}.`;
  if (result.right)
    return `<div class="th-answer right">${tr("Riktig!", "Right!")} ${s.story}</div><div>${score}</div>`;
  if (!chosen.size)
    return `${tr("Trykk på stoffene du tror gir linjene i", "Press the elements you think make the lines in")} ${s.name.toLowerCase()}. ${score}`;
  const parts = [];
  if (result.missing)
    parts.push(
      tr(
        `${result.missing} stoff${result.missing > 1 ? "er" : ""} mangler`,
        `${result.missing} element${result.missing > 1 ? "s" : ""} missing`,
      ),
    );
  if (result.extra)
    parts.push(
      tr(
        `${result.extra} av dem du har valgt, har linjer som ikke er der`,
        `${result.extra} of the ones you chose ${result.extra > 1 ? "have" : "has"} lines that are not there`,
      ),
    );
  return `${parts.join("; ")}. ${score}`;
}

const mysteryCard: Card = {
  id: "mystery",
  group: "lines",
  kind: "measured",
  title: tr("Hvilke stoffer er det?", "Which elements are they?"),
  status: tr(
    "Seks ekte lyskilder: finn atomene som gir linjene",
    "Six real light sources: find the atoms that make the lines",
  ),
  text: tr(
    "Øverst er lyset fra en kilde, nederst linjene fra stoffene du velger. Når hver linje øverst har en make nederst, og ingen er til overs, har du funnet det. Slik jobber astronomene også, bare med tusenvis av linjer på en gang.",
    "On top is the light from a source, below the lines of the elements you choose. When every line on top has a partner below and none are left over, you have found it. Astronomers work the same way, only with thousands of lines at once.",
  ),
  note: tr(
    "Linjene er de sterkeste fra NIST i synlig lys; ekte spektre har mange flere og svakere linjer, og sola har tusenvis.",
    "The lines are the strongest from NIST in visible light; real spectra have many more, fainter lines, and the Sun has thousands.",
  ),
  draw(ctx, w, h) {
    const s = SOURCES[source];
    const x0 = 18;
    const x1 = w - 18;
    const bar = Math.min(56, (h - 110) / 2);
    drawLabel(ctx, x0, 34, check(chosen, s.answer).right ? `${s.name} ✓` : s.name, "#fde68a");
    strip(ctx, x0, x1, 42, bar, linesOf(s.answer), s.dark);
    const y2 = 42 + bar + 34;
    drawLabel(
      ctx,
      x0,
      y2 - 8,
      chosen.size
        ? `${tr("Dine stoffer", "Your elements")}: ${ELEMENTS.filter((e) => chosen.has(e.key))
            .map((e) => e.symbol)
            .join(" + ")}`
        : tr("Dine stoffer: ingen ennå", "Your elements: none yet"),
      "#cbd5e1",
    );
    strip(ctx, x0, x1, y2, bar, linesOf(chosen), s.dark);
    nmAxis(ctx, x0, x1, y2 + bar + 16);
  },
  controls:
    () => `<div class="seg" role="group" aria-label="${tr("Lyskilde", "Light source")}">${SOURCES.map(
      (s, k) =>
        `<button type="button" data-source="${k}" aria-pressed="${k === source}">${s.name}</button>`,
    ).join("")}</div>
    <div class="seg" role="group" aria-label="${tr("Stoffer", "Elements")}">${ELEMENTS.map(
      (e) =>
        `<button type="button" data-guess="${e.key}" aria-pressed="false" title="${e.name}">${e.symbol}</button>`,
    ).join("")}</div>
    <div class="note th-out" aria-live="polite" data-out>${mysteryText()}</div>`,
  act(el, article) {
    if (el.dataset.source) {
      source = Number(el.dataset.source);
      chosen.clear();
      pressOne(article, "data-source", el.dataset.source);
      for (const b of article.querySelectorAll("[data-guess]"))
        b.setAttribute("aria-pressed", "false");
    } else if (el.dataset.guess) {
      const key = el.dataset.guess;
      if (chosen.has(key)) chosen.delete(key);
      else chosen.add(key);
      el.setAttribute("aria-pressed", String(chosen.has(key)));
      if (check(chosen, SOURCES[source].answer).right) solved.add(SOURCES[source].key);
    } else return;
    output(article, mysteryText());
  },
};

// ── The Doppler wobble ───────────────────────────────────────────────────────────────────────

const SYSTEMS: readonly (readonly [
  key: string,
  no: string,
  en: string,
  planetEarths: number,
  starSuns: number,
  days: number,
])[] = [
  ["peg", "51 Pegasi b", "51 Pegasi b", (0.47 * JUPITER_KG) / EARTH_KG, 1.11, 4.2308],
  ["jupiter", "Jupiter og sola", "Jupiter and the Sun", JUPITER_KG / EARTH_KG, 1, 4332.6],
  ["earth", "Jorda og sola", "The Earth and the Sun", 1, 1, 365.25],
  ["proxima", "Proxima b", "Proxima b", 1.07, 0.122, 11.19],
];

/** The spectrographs and the smallest wobble each can measure (m/s). */
const SPECTROGRAPHS: readonly (readonly [name: string, year: number, speed: number])[] = [
  ["ELODIE", 1994, 13],
  ["HARPS", 2003, 1],
  ["ESPRESSO", 2018, 0.25],
];

let system = 0;
let logEarths = Math.log10(SYSTEMS[0][3]);
let logDays = Math.log10(SYSTEMS[0][5]);

function wobble(): number {
  return wobbleSpeed(10 ** logEarths * EARTH_KG, SYSTEMS[system][4] * SUN_KG, 10 ** logDays);
}

function dopplerText(): string {
  const speed = wobble();
  const found = SPECTROGRAPHS.find(([, , least]) => speed >= least);
  const verdict = found
    ? tr(
        `Kan måles med ${found[0]} (fra ${found[1]}) og alt etter.`,
        `Can be measured with ${found[0]} (from ${found[1]}) and everything since.`,
      )
    : tr(
        "For lite for alle spektrografer i dag; ESPRESSO klarer rundt 25 cm/s.",
        "Too small for every spectrograph today; ESPRESSO manages about 25 cm/s.",
      );
  const speedText = speed >= 1 ? `${sig3.format(speed)} m/s` : `${sig3.format(speed * 100)} cm/s`;
  return `${tr("Stjernen slingrer med", "The star wobbles at")} <b>${speedText}</b>. ${tr(
    "Hydrogenlinja ved 656 nm flytter seg",
    "The hydrogen line at 656 nm moves",
  )} ${big(lineShift(656.28, speed) * 1e6)} ${tr("milliondels nm fram og tilbake.", "millionths of a nm back and forth.")} ${verdict}`;
}

const dopplerCard: Card = {
  id: "doppler",
  group: "lines",
  kind: "computed",
  title: tr("Stjernen som slingrer", "The star that wobbles"),
  status: tr(
    "Slik ble den første planeten rundt en annen sol funnet, i 1995",
    "This is how the first planet around another sun was found, in 1995",
  ),
  text: tr(
    "En planet og stjernen går begge rundt et felles tyngdepunkt. Når stjernen kommer mot oss, flytter linjene seg litt mot blått; når den går bort, mot rødt (Doppler). Michel Mayor og Didier Queloz så 51 Pegasi slingre med 55 m/s hver fjerde dag: en planet på størrelse med Jupiter, tettere på stjernen enn Merkur er på sola. Ingen trodde det fantes slike. De fikk Nobelprisen i 2019.",
    "A planet and its star both go round a common centre of mass. When the star comes towards us, the lines move a little towards blue; when it moves away, towards red (Doppler). Michel Mayor and Didier Queloz saw 51 Pegasi wobble at 55 m/s every four days: a planet the size of Jupiter, closer to its star than Mercury is to the Sun. Nobody thought such planets existed. They got the Nobel Prize in 2019.",
  ),
  note: tr(
    "Regnet for en rund bane sett fra siden. Slingringen og linja er forstørret mange ganger i tegningen.",
    "Worked out for a round orbit seen edge on. The wobble and the line are magnified many times in the drawing.",
  ),
  draw(ctx, w, h, t) {
    const speed = wobble();
    const phase = t * 0.9;
    // The orbit, left.
    const cx = w * 0.25;
    const cy = h / 2 + 6;
    const orbit = Math.min(w * 0.2, h * 0.36);
    const starShift = Math.min(18, 4 + Math.log10(speed + 1) * 6);
    ctx.strokeStyle = "rgba(148,180,220,0.3)";
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, orbit, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const sx = cx - Math.cos(phase) * starShift;
    const sy = cy - Math.sin(phase) * starShift * 0.35;
    const glow = ctx.createRadialGradient(sx, sy, 2, sx, sy, 22);
    glow.addColorStop(0, "#fff7d6");
    glow.addColorStop(1, "rgba(253,224,71,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#93c5fd";
    ctx.beginPath();
    ctx.arc(cx + Math.cos(phase) * orbit, cy + Math.sin(phase) * orbit * 0.35, 5, 0, Math.PI * 2);
    ctx.fill();
    drawLabel(ctx, cx, h - 14, tr("↓ mot oss", "↓ towards us"), "#7f93a8", "center");
    // The star's speed towards us (down the picture is towards us).
    const towards = -Math.cos(phase);
    // The speed curve, top right.
    const gx0 = w * 0.52;
    const gx1 = w - 16;
    const gy = 92;
    const amp = 30;
    ctx.strokeStyle = "rgba(148,180,220,0.3)";
    ctx.beginPath();
    ctx.moveTo(gx0, gy);
    ctx.lineTo(gx1, gy);
    ctx.stroke();
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k <= 100; k++) {
      const p = phase - (1 - k / 100) * 4 * Math.PI;
      const px = gx0 + (k / 100) * (gx1 - gx0);
      const py = gy + amp * Math.cos(p);
      if (k) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.stroke();
    drawLabel(ctx, gx0, 50, tr("Farten mot oss og bort", "Speed towards us and away"), "#cbd5e1");
    // The line, bottom right, moving blue and red.
    const ly = h - 80;
    const lh = 40;
    for (let px = gx0; px < gx1; px++) {
      ctx.fillStyle = spectralColour(620 + ((px - gx0) / (gx1 - gx0)) * 70);
      ctx.fillRect(px, ly, 1.5, lh);
    }
    const mid = (gx0 + gx1) / 2;
    const lineX = mid - towards * (gx1 - gx0) * 0.18;
    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.fillRect(lineX - 2, ly, 4, lh);
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(mid, ly - 6);
    ctx.lineTo(mid, ly + lh + 6);
    ctx.stroke();
    ctx.setLineDash([]);
    drawLabel(
      ctx,
      gx0,
      ly - 10,
      tr("Hydrogenlinja (forstørret)", "The hydrogen line (magnified)"),
      "#cbd5e1",
    );
  },
  controls:
    () => `<div class="seg" role="group" aria-label="${tr("System", "System")}">${SYSTEMS.map(
      ([key, no, en], k) =>
        `<button type="button" data-system="${key}" aria-pressed="${k === system}">${tr(no, en)}</button>`,
    ).join("")}</div>
    <label class="roche-slider">${tr("Massen til planeten", "The planet's mass")}
    <input type="range" min="-1" max="3.7" step="0.01" value="${logEarths}" data-earths
      aria-valuetext="${sig3.format(10 ** logEarths)} ${tr("jordmasser", "Earth masses")}"></label>
    <label class="roche-slider">${tr("Tiden rundt", "Time round")}
    <input type="range" min="0" max="4" step="0.01" value="${logDays}" data-days
      aria-valuetext="${sig3.format(10 ** logDays)} ${tr("døgn", "days")}"></label>
    <p class="note" aria-live="polite" data-out>${dopplerText()}</p>`,
  act(el, article) {
    const earths = article.querySelector<HTMLInputElement>("[data-earths]");
    const days = article.querySelector<HTMLInputElement>("[data-days]");
    if (el.dataset.system) {
      system = Math.max(
        0,
        SYSTEMS.findIndex(([key]) => key === el.dataset.system),
      );
      logEarths = Math.log10(SYSTEMS[system][3]);
      logDays = Math.log10(SYSTEMS[system][5]);
      if (earths) earths.value = String(logEarths);
      if (days) days.value = String(logDays);
      pressOne(article, "data-system", el.dataset.system);
    } else if (el === earths) {
      logEarths = Number(earths.value);
    } else if (el === days) {
      logDays = Number(days.value);
    } else return;
    earths?.setAttribute(
      "aria-valuetext",
      `${sig3.format(10 ** logEarths)} ${tr("jordmasser", "Earth masses")}`,
    );
    days?.setAttribute("aria-valuetext", `${sig3.format(10 ** logDays)} ${tr("døgn", "days")}`);
    output(article, dopplerText());
  },
};

export const LINE_CARDS: readonly Card[] = [barcodeCard, mysteryCard, dopplerCard];
