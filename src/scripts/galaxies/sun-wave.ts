/* ORBIT level 4: «Solas bølgende bane». As the Sun goes round the Milky Way it also bobs up and
   down through the disk, pulled back each time by the stars and gas in it. Today it is about
   20.8 parsecs above the middle of the disk (Bennett and Bovy 2019) and moving upwards at
   7.25 km/s (Schönrich, Binney and Dehnen 2010). Taken as a simple swing with a period of about
   64 million years, that gives how high it goes, when it last crossed the middle and where it
   was at any time. The real pull is not a perfect spring, so estimates of the period run from
   about 60 to 90 million years; it is a sketch, not a timetable. */

import { LOCALE, tr } from "../shared/language.ts";
import { eventAt } from "./words.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const Z_NOW = 20.8; // parsecs above the middle of the disk
const PC_PER_MYR_PER_KMS = 1.0227;
const W_NOW = 7.25 * PC_PER_MYR_PER_KMS; // parsecs per million years, upwards
export const PERIOD = 64; // million years, one full swing
const OMEGA = (2 * Math.PI) / PERIOD;
/** How far above and below the middle the Sun goes, in parsecs. */
export const AMPLITUDE = Math.hypot(Z_NOW, W_NOW / OMEGA);
const PHASE = Math.atan2(Z_NOW * OMEGA, W_NOW);
const LAP = 230; // million years for one round of the galaxy
const DISK = 300; // parsecs, the thickness scale of the thin disk
const FROM = -500;
const TO = 200;

/** Height above the middle of the disk in parsecs, t million years from now (negative: ago). */
export const sunHeight = (t: number): number => AMPLITUDE * Math.sin(OMEGA * t + PHASE);

/** When the Sun last went through the middle of the disk, in million years from now. */
export const lastCrossing = (): number => -PHASE / OMEGA;

/** How many half-swings have begun by time t. */
const halfSwings = (t: number): number => Math.floor((OMEGA * t + PHASE) / Math.PI);

/** How many times the Sun goes through the middle between two times. */
export const crossings = (from: number, to: number): number =>
  Math.abs(halfSwings(to) - halfSwings(from));

function waveSvg(t: number): string {
  const W = 320;
  const H = 150;
  const L = 8;
  const R = W - 8;
  const mid = 70;
  const k = 50 / AMPLITUDE;
  const x = (m: number) => L + ((m - FROM) / (TO - FROM)) * (R - L);
  const y = (pc: number) => mid - pc * k;
  let path = "";
  for (let m = FROM; m <= TO; m += 2) path += `${m === FROM ? "M" : "L"}${x(m)},${y(sunHeight(m))}`;
  const ticks = [-500, -400, -300, -200, -100, 0, 100, 200]
    .map(
      (m) =>
        `<text x="${x(m)}" y="${H - 4}" text-anchor="${m === FROM ? "start" : m === TO ? "end" : "middle"}" class="rc-tick">${m === 0 ? tr("nå", "now") : fmt.format(m)}</text>`,
    )
    .join("");
  const dino = x(-66);
  return `<svg class="sun-wave" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Solas høyde over skiva gjennom tiden", "The Sun's height above the disk through time")}">
    <rect x="${L}" y="${mid - DISK * k * 0.5}" width="${R - L}" height="${DISK * k}" class="sw-disk"/>
    <line x1="${L}" x2="${R}" y1="${mid}" y2="${mid}" class="sw-mid"/>
    <line x1="${dino}" x2="${dino}" y1="12" y2="${H - 18}" class="sw-event"/>
    <text x="${dino}" y="10" text-anchor="middle" class="rc-tick">${tr("dinosaurene dør", "dinosaurs die")}</text>
    <line x1="${x(0)}" x2="${x(0)}" y1="16" y2="${H - 18}" class="sw-now"/>
    <path d="${path}" class="sw-path"/>
    <circle cx="${x(t)}" cy="${y(sunHeight(t))}" r="5" class="sw-sun"/>${ticks}
    <text x="${R}" y="${mid - 4}" text-anchor="end" class="rc-tick">${tr("midt i skiva", "middle of the disk")}</text></svg>`;
}

/** The part that changes with the slider. */
export function sunWaveOut(t: number): string {
  const z = sunHeight(t);
  const when =
    t === 0
      ? tr("i dag", "today")
      : t < 0
        ? tr(`for ${fmt.format(-t)} millioner år siden`, `${fmt.format(-t)} million years ago`)
        : tr(`om ${fmt.format(t)} millioner år`, `in ${fmt.format(t)} million years`);
  const earth = t < -1 ? eventAt(-t) : null;
  const laps = Math.abs(t) / LAP;
  const side =
    Math.abs(z) < 8
      ? tr("midt i skiva", "in the middle of the disk")
      : z > 0
        ? tr(`${fmt.format(z)} parsec over midten`, `${fmt.format(z)} parsecs above the middle`)
        : tr(`${fmt.format(-z)} parsec under midten`, `${fmt.format(-z)} parsecs below the middle`);
  return `${waveSvg(t)}<table class="travel">
    <tr><td>${tr("Når", "When")}</td><td>${when}</td></tr>
    <tr><td>${tr("Sola er", "The Sun is")}</td><td>${side}</td></tr>
    <tr><td>${tr("Runder rundt galaksen", "Laps of the galaxy")}</td><td>${fmt1.format(laps)}</td></tr>
    <tr><td>${tr("Gjennom midten", "Through the middle")}</td><td>${tr(`${crossings(t, 0)} ganger`, `${crossings(t, 0)} times`)}</td></tr></table>
    ${earth ? `<p class="note">${tr("På jorda:", "On Earth:")} ${earth}.</p>` : ""}`;
}

/** The box. */
export function sunWaveHtml(t: number): string {
  return `<div class="kicker spaced">${tr("Solas bølgende bane", "The Sun's wavy path")}</div>
    <p class="muted">${tr(
      `Sola går ikke flatt rundt galaksen. Den vugger opp og ned gjennom skiva, omtrent ${fmt.format(AMPLITUDE)} parsec (${fmt.format(AMPLITUDE * 3.26)} lysår) hver vei, og krysset midten sist for rundt ${fmt.format(-lastCrossing())} millioner år siden. Skiva selv er mye tykkere, så vi er hele tiden inne i den.`,
      `The Sun does not go round the galaxy flat. It bobs up and down through the disk, about ${fmt.format(AMPLITUDE)} parsecs (${fmt.format(AMPLITUDE * 3.26)} light-years) each way, and last crossed the middle about ${fmt.format(-lastCrossing())} million years ago. The disk itself is much thicker, so we are always inside it.`,
    )}</p>
    <label class="roche-slider"><span>${tr("Tid", "Time")}</span><input type="range" min="${FROM}" max="${TO}" step="1" value="${t}" data-sun-wave/></label>
    <div data-sun-wave-out>${sunWaveOut(t)}</div>
    <p class="note">${tr(
      "Noen har lurt på om kryssingene gir flere kometnedslag, fordi tyngden fra skiva kan rokke ved Oortskyen. Det er ikke påvist. Perioden er også usikker, fra 60 til 90 millioner år, så kurven er en skisse.",
      "Some have wondered whether the crossings bring more comet impacts, because the pull of the disk can shake the Oort cloud. It has not been shown. The period is uncertain too, from 60 to 90 million years, so the curve is a sketch.",
    )}</p>`;
}
