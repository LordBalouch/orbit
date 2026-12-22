/* ORBIT, level 2: the panel for the small planets. What there is, the records among them,
   and the view that turns with Jupiter, where Jupiter's pull shows: the Trojans gather in two
   swarms 60° ahead of and behind it, and the Hildas, which go round three times while Jupiter
   goes round twice, make a triangle with a corner at each swarm and one opposite Jupiter. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./kepler.ts";

interface Columns {
  name: readonly string[];
  a: readonly number[];
  e: readonly number[];
  i: readonly number[];
  diameter: readonly (number | null)[];
  dwarf: readonly number[];
}

interface Record_ {
  no: string;
  en: string;
  index: number;
  value: string;
}

const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const nf4 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 4 });

/** The index with the largest score, skipping those where it is NaN. */
function best(n: number, score: (i: number) => number, ok: readonly boolean[]): number {
  let at = -1;
  let top = -Infinity;
  for (let i = 0; i < n; i++) {
    if (!ok[i]) continue;
    const s = score(i);
    if (s > top) {
      top = s;
      at = i;
    }
  }
  return at;
}

/** The records among the small bodies: the biggest, the smallest measured, the farthest out
    on average, the one that comes nearest the Sun, the most tilted, one going round the wrong
    way, and the most stretched orbit that still goes round. */
export function records(d: Columns): Record_[] {
  const n = d.a.length;
  // «A/» objects have orbits like comets but no tail and are poorly known; they are left out.
  const ok = d.name.map((x) => !x.startsWith("A/"));
  const size = (i: number) => d.diameter[i] ?? NaN;
  const out: Record_[] = [];
  const add = (no: string, en: string, index: number, value: string) => {
    if (index >= 0) out.push({ no, en, index, value });
  };
  const big = best(n, size, ok);
  add("Størst", "Biggest", big, `${nf0.format(size(big))} km`);
  const small = best(n, (i) => -size(i), ok);
  add("Minst målt", "Smallest measured", small, `${nf0.format(size(small) * 1000)} m`);
  // Only orbits that are well rounded, as the most stretched have the least sure sizes.
  const far = best(n, (i) => (d.e[i] < 0.9 ? d.a[i] : NaN), ok);
  add("Lengst ute", "Farthest out", far, `${nf0.format(d.a[far])} AU`);
  const near = best(n, (i) => (d.e[i] < 1 ? -d.a[i] * (1 - d.e[i]) : NaN), ok);
  add("Nærmest sola", "Nearest the Sun", near, `${nf2.format(d.a[near] * (1 - d.e[near]))} AU`);
  const tilt = best(n, (i) => (d.i[i] < 90 ? d.i[i] : NaN), ok);
  add("Mest skrå", "Most tilted", tilt, `${nf0.format(d.i[tilt])}°`);
  const back = best(n, (i) => (d.i[i] >= 90 ? (d.diameter[i] ?? 0) : NaN), ok);
  add("Går baklengs", "Goes backwards", back, `${nf0.format(d.i[back])}°`);
  const long = best(n, (i) => (d.e[i] < 1 ? d.e[i] : NaN), ok);
  add("Mest avlang", "Most stretched", long, `e = ${nf4.format(d.e[long])}`);
  return out;
}

/** The section «Rekordene»: a button for each, which flies there. */
export function recordsHtml(rows: readonly Record_[], name: (i: number) => string): string {
  return `<div class="kicker" style="margin-top:16px">${tr("Rekordene", "The records")}</div>
    <p>${tr(
      "De mest ytterliggående av småplanetene i kartet. Klikk for å låse kameraet på den og se banen, og «Fly hit» for å komme nær.",
      "The most extreme of the small planets on the map. Click to lock the camera on it and see the orbit, and «Fly here» to come close.",
    )}</p>
    <ul class="list">${rows
      .map(
        (r) =>
          `<li><button type="button" data-pick="small:${r.index}"><span><b>${tr(r.no, r.en)}</b> · ${name(r.index)}</span><small>${r.value}</small></button></li>`,
      )
      .join("")}</ul>`;
}

/** The section «Snurr med Jupiter». */
export function spinHtml(on: boolean): string {
  return `<div class="kicker" style="margin-top:16px">${tr("Snurr med Jupiter", "Turn with Jupiter")}</div>
    <p>${tr(
      "Kameraet følger Jupiter rundt sola, så Jupiter står stille og alt annet går rundt. Da synes Jupiters grep: trojanerne samler seg i to svermer 60° foran og bak Jupiter, og Hilda-asteroidene (grønne), som går tre runder mens Jupiter går to, danner en trekant.",
      "The camera follows Jupiter round the Sun, so Jupiter stands still and everything else goes round. Then Jupiter's grip shows: the Trojans gather in two swarms 60° ahead of and behind Jupiter, and the Hilda asteroids (green), which go round three times while Jupiter goes twice, form a triangle.",
    )}</p>
    <button type="button" class="btn" data-act="spin" aria-pressed="${on}">${on ? tr("Stopp", "Stop") : tr("Snurr med Jupiter", "Turn with Jupiter")}</button>`;
}

/** The panel's own heading for the small planets, with the count. */
export function beltHead(count: number): string {
  return `<div class="kicker">${tr("Småplanetene", "The small planets")}</div><h2>${tr(
    `${nf0.format(count)} asteroider, kometer og fjerne isverdener`,
    `${nf0.format(count)} asteroids, comets and distant ice worlds`,
  )}</h2>
    <p>${tr(
      "Hver prikk er en ekte bane fra NASA JPL. De fleste ligger i beltet mellom Mars og Jupiter eller i Kuiperbeltet utenfor Neptun. Velg grupper i lista til høyre, eller klikk en prikk.",
      "Each dot is a real orbit from NASA JPL. Most lie in the belt between Mars and Jupiter or in the Kuiper belt beyond Neptune. Pick groups in the list on the right, or click a dot.",
    )}</p>`;
}

/** A body's path as seen turning with the Earth: each point turned back by as far as the Earth
    has gone round since t0, so the Earth stays where it is at t0 and the body draws its loop
    round it. `days` long, `n` points, ecliptic AU. */
export function inEarthFrame(
  body: (jd: number) => Vector,
  earth: (jd: number) => Vector,
  t0: number,
  days: number,
  n: number,
): Float32Array {
  const out = new Float32Array(n * 3);
  const e0 = earth(t0);
  const l0 = Math.atan2(e0[1], e0[0]);
  for (let k = 0; k < n; k++) {
    const t = t0 + (days * k) / (n - 1);
    const e = earth(t);
    const turn = l0 - Math.atan2(e[1], e[0]);
    const p = body(t);
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    out.set([p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]], k * 3);
  }
  return out;
}

/** The section «Jordas følgesvenn». */
export function companionHtml(on: boolean): string {
  return `<div class="kicker" style="margin-top:16px">${tr("Jordas følgesvenn", "The Earth's companion")}</div>
    <p>${tr(
      "Asteroiden 3753 Cruithne bruker 364 dager rundt sola, nesten akkurat som jorda, men banen er så avlang at den går innenfor Venus og nesten ut til Mars. Sett fra jorda, som om vi sto stille, tegner den en nyreformet løkke hvert år. Løkka kryper langsomt langs jordbanen, og jordas tyngde snur den før den når oss: på omtrent 770 år går den en hestesko rundt sola.",
      "The asteroid 3753 Cruithne takes 364 days round the Sun, nearly the same as the Earth, but its orbit is so stretched that it goes inside Venus and nearly out to Mars. Seen from the Earth, as if we stood still, it draws a kidney-shaped loop each year. The loop creeps slowly along the Earth's orbit, and the Earth's pull turns it back before it reaches us: in about 770 years it traces a horseshoe round the Sun.",
    )}</p>
    <button type="button" class="btn" data-act="companion" aria-pressed="${on}">${on ? tr("Ta bort løkka", "Take the loop away") : tr("Vis årets løkke", "Show this year's loop")}</button>`;
}
