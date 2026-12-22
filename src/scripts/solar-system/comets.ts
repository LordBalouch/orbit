/* ORBIT, level 2: the comets near the Sun now. Where each is today, from its elements, and how
   bright it looks from the Earth: m = M1 + 5 log Δ + K1 log r, with r its distance from the Sun
   and Δ from the Earth (AU). Comets are moody, and the formula is JPL's best guess: one may
   flare up or fall apart. */

import { escapeHtml as esc } from "../shared/explorer.ts";
import { LOCALE, tr } from "../shared/language.ts";
import type { CometsFile } from "./data.ts";
import type { Vector } from "./kepler.ts";

type Comet = CometsFile["comets"][number];
const DEG = Math.PI / 180;
/** Gauss's constant: the Sun's pull in AU and days. */
const K = 0.01720209895;

/** Distance from the Sun and the true anomaly at Julian day jd, for any eccentricity. */
function polar(c: Comet, jd: number): [number, number] {
  const t = jd - c.tp;
  if (Math.abs(c.e - 1) < 1e-4) {
    // Barker's equation for a parabola: s³ + 3s = W.
    const W = (3 * K * t) / Math.sqrt(2 * c.q ** 3);
    const y = Math.cbrt(W / 2 + Math.sqrt((W * W) / 4 + 1));
    const s = y - 1 / y;
    return [c.q * (1 + s * s), 2 * Math.atan(s)];
  }
  if (c.e < 1) {
    const a = c.q / (1 - c.e);
    const M = (K / a ** 1.5) * t;
    let E = M + c.e * Math.sin(M);
    for (let k = 0; k < 50; k++) {
      const d = (E - c.e * Math.sin(E) - M) / (1 - c.e * Math.cos(E));
      E -= d;
      if (Math.abs(d) < 1e-12) break;
    }
    const nu =
      2 * Math.atan2(Math.sqrt(1 + c.e) * Math.sin(E / 2), Math.sqrt(1 - c.e) * Math.cos(E / 2));
    return [a * (1 - c.e * Math.cos(E)), nu];
  }
  const a = c.q / (c.e - 1);
  const M = (K / a ** 1.5) * t;
  let H = Math.asinh(M / c.e);
  for (let k = 0; k < 50; k++) {
    const d = (c.e * Math.sinh(H) - H - M) / (c.e * Math.cosh(H) - 1);
    H -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  const nu = 2 * Math.atan(Math.sqrt((c.e + 1) / (c.e - 1)) * Math.tanh(H / 2));
  return [a * (c.e * Math.cosh(H) - 1), nu];
}

/** Heliocentric ecliptic position (AU) at Julian day jd. */
export function cometAt(c: Comet, jd: number): Vector {
  const [r, nu] = polar(c, jd);
  const [O, w, i] = [c.node * DEG, c.peri * DEG, c.i * DEG];
  const u = w + nu;
  return [
    r * (Math.cos(O) * Math.cos(u) - Math.sin(O) * Math.sin(u) * Math.cos(i)),
    r * (Math.sin(O) * Math.cos(u) + Math.cos(O) * Math.sin(u) * Math.cos(i)),
    r * Math.sin(u) * Math.sin(i),
  ];
}

/** How bright it looks (magnitude) from `earth` at Julian day jd. */
export function magnitude(c: Comet, jd: number, earth: Vector): number {
  const p = cometAt(c, jd);
  const r = Math.hypot(p[0], p[1], p[2]);
  const d = Math.hypot(p[0] - earth[0], p[1] - earth[1], p[2] - earth[2]);
  return c.M1 + 5 * Math.log10(d) + c.K1 * Math.log10(r);
}

/** Its path from `before` days before perihelion to `after` days after, as x, y, z triples. */
export function cometPath(c: Comet, before = 300, after = 300, n = 240): Float32Array {
  const out = new Float32Array(n * 3);
  for (let k = 0; k < n; k++)
    out.set(cometAt(c, c.tp - before + ((before + after) * k) / (n - 1)), k * 3);
  return out;
}

/** The brightest now, brightest first: [index, magnitude], those fainter than `limit` left out. */
export function brightest(
  list: readonly Comet[],
  jd: number,
  earth: Vector,
  limit = 16,
): [number, number][] {
  return list
    .map((c, k) => [k, magnitude(c, jd, earth)] as [number, number])
    .filter(([, m]) => Number.isFinite(m) && m < limit)
    .sort((a, b) => a[1] - b[1]);
}

/** What it takes to see a comet of magnitude m. */
export function howToSee(m: number): string {
  if (m < 5) return tr("med blotte øyet", "with the naked eye");
  if (m < 8) return tr("med kikkert", "with binoculars");
  if (m < 11) return tr("med et lite teleskop", "with a small telescope");
  return tr("med et stort teleskop", "with a large telescope");
}

const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", year: "numeric" });
const msOf = (jd: number) => (jd - 2440587.5) * 86400000;

/** The section «Kometer nå» in the overview: the brightest few, with a button each. */
export function cometsHtml(
  file: CometsFile | null,
  jd: number,
  earth: Vector,
  shown: number,
): string {
  if (!file) return "";
  const top = brightest(file.comets, jd, earth).slice(0, 6);
  const rows = top
    .map(([k, m]) => {
      const c = file.comets[k];
      const p = cometAt(c, jd);
      const r = Math.hypot(p[0], p[1], p[2]);
      return `<li><button type="button" data-act="comet" data-k="${k}" aria-pressed="${k === shown}"><span>${esc(c.name)}</span><small>${tr("lysstyrke", "magnitude")} ${nf1.format(m)} · ${howToSee(m)} · ${nf2.format(r)} AU ${tr("fra sola", "from the Sun")} · ${tr("nærmest sola", "closest to the Sun")} ${date.format(msOf(c.tp))}</small></button></li>`;
    })
    .join("");
  return `<div class="kicker" style="margin-top:16px">${tr("Kometer nå", "Comets now")}</div>
    <p class="muted">${
      top.length
        ? tr(
            "De klareste kometene på himmelen i dag, etter JPLs formel for hvor lyse de blir. Trykk for å se banen.",
            "The brightest comets in the sky today, by JPL's formula for how bright they get. Tap to see the path.",
          )
        : tr("Ingen kometer er klare nok til å se nå.", "No comets are bright enough to see now.")
    }</p>
    <ul class="list">${rows}</ul>
    <p class="note">${tr(
      `Lavere tall er klarere; stjernene du ser fra en by er rundt 3. Kometer kan blusse opp eller gå i oppløsning. Data fra JPL, ${esc(file.fetched.slice(0, 10))}.`,
      `Lower numbers are brighter; the stars you see from a town are about 3. Comets may flare up or break apart. Data from JPL, ${esc(file.fetched.slice(0, 10))}.`,
    )}</p>`;
}
