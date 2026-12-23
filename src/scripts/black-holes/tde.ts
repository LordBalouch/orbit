/* ORBIT, black holes: «En stjerne blir revet i stykker». A star that comes too close to a big
   black hole is pulled apart by the difference in pull across it, a tidal disruption event.
   About half of it falls back and lights up for months, fading as time^(−5/3), the other half is
   flung out. The tidal radius is R* (M/m*)^(1/3); above about 100 million suns the horizon is
   bigger than that for a star like the Sun, and the hole swallows it whole, without a flash. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const SUN_KM = 696_000;
const RS_KM_PER_SUN = 2.953;
const AU_KM = 1.496e8;

interface Star {
  name: [string, string];
  mass: number; // suns
  radius: number; // suns
}
const STARS: readonly Star[] = [
  { name: ["en rød dverg", "a red dwarf"], mass: 0.3, radius: 0.3 },
  { name: ["en stjerne som sola", "a star like the Sun"], mass: 1, radius: 1 },
  { name: ["en rød kjempe", "a red giant"], mass: 1, radius: 100 },
];

/** Tidal radius and horizon, in km. */
export const tidalRadius = (hole: number, star: Star = STARS[1]): number =>
  star.radius * SUN_KM * (hole / star.mass) ** (1 / 3);
export const horizon = (hole: number): number => RS_KM_PER_SUN * hole;
export const swallowed = (hole: number, star: Star = STARS[1]): boolean =>
  tidalRadius(hole, star) < horizon(hole);

/** The largest hole that still tears the star apart outside the horizon. */
export const largestTearing = (star: Star = STARS[1]): number =>
  ((star.radius * SUN_KM) / RS_KM_PER_SUN) ** 1.5 / Math.sqrt(star.mass);

/** Slider: hole mass 10⁴–10¹⁰ suns, on a log scale. */
export const holeOf = (s: number): number => 10 ** (4 + (6 * s) / 1000);
const sliderOfHole = (m: number): number => Math.round(((Math.log10(m) - 4) / 6) * 1000);

const km = (x: number) =>
  x > 0.1 * AU_KM
    ? tr(`${fmt1.format(x / AU_KM)} AU`, `${fmt1.format(x / AU_KM)} AU`)
    : tr(`${fmt.format(x / 1e6)} millioner km`, `${fmt.format(x / 1e6)} million km`);

const massText = (m: number) =>
  m >= 1e9
    ? tr(`${fmt1.format(m / 1e9)} milliarder`, `${fmt1.format(m / 1e9)} billion`)
    : tr(`${fmt1.format(m / 1e6)} millioner`, `${fmt1.format(m / 1e6)} million`);

/** The picture: the hole, the tidal radius, and the star stretched into a stream or not. */
function picture(hole: number, star: Star): string {
  const rt = tidalRadius(hole, star);
  const rs = horizon(hole);
  const big = Math.max(rt, rs) * 1.25;
  const scale = 70 / big;
  const torn = !swallowed(hole, star);
  const stream = torn
    ? `<path d="M${(150 + rt * scale).toFixed(1)},70 C${(150 + rt * scale * 1.8).toFixed(1)},40 230,22 290,14" class="td-stream"/>
       <path d="M${(150 + rt * scale).toFixed(1)},70 C${(150 + rt * scale * 1.3).toFixed(1)},88 ${(150 + rs * scale * 1.6).toFixed(1)},84 ${(150 + rs * scale).toFixed(1)},72" class="td-fall"/>
       <ellipse cx="${(150 + rt * scale).toFixed(1)}" cy="70" rx="9" ry="3.5" transform="rotate(-35 ${(150 + rt * scale).toFixed(1)} 70)" class="td-star"/>`
    : `<circle cx="${(150 + rs * scale + 3).toFixed(1)}" cy="70" r="3" class="td-star"/>`;
  return `<svg class="tde" viewBox="0 0 300 140" role="img" aria-label="${tr("Stjernen og hullet", "The star and the hole")}">
    <circle cx="150" cy="70" r="${(rt * scale).toFixed(1)}" class="td-tidal"/>
    <circle cx="150" cy="70" r="${Math.max(1.5, rs * scale).toFixed(1)}" class="td-hole"/>${stream}
    <text x="8" y="132" class="td-key tidal">${tr("tidevannsradien", "tidal radius")}</text>
    <text x="292" y="132" class="td-key" text-anchor="end">${tr("hendelseshorisonten", "event horizon")}</text></svg>`;
}

/** The light curve: up in weeks, down as t^(−5/3). */
const curve = () => {
  const pts = Array.from({ length: 60 }, (_, k) => {
    const t = 0.15 + k * 0.1;
    const l = t < 0.6 ? (t / 0.6) ** 2 : (t / 0.6) ** (-5 / 3);
    return `${k ? "L" : "M"}${(10 + k * 4.6).toFixed(1)},${(52 - l * 42).toFixed(1)}`;
  }).join("");
  return `<svg class="tde-curve" viewBox="0 0 300 60" role="img" aria-label="${tr("Lyskurven", "The light curve")}"><path d="${pts}" class="td-light"/><text x="292" y="12" class="td-key" text-anchor="end">${tr("lyset, måneder", "the light, months")}</text></svg>`;
};

/** The part that changes. */
export function tdeOut(hole: number, k: number): string {
  const star = STARS[k] ?? STARS[1];
  const rt = tidalRadius(hole, star);
  const rs = horizon(hole);
  const name = tr(...star.name);
  const text = swallowed(hole, star)
    ? tr(
        `Et hull på ${massText(hole)} solmasser har horisonten ${km(rs)} ut, men ville først revet ${name} i stykker ${km(rt)} ut, innenfor horisonten. Stjernen forsvinner hel, uten et glimt.`,
        `A hole of ${massText(hole)} suns has its horizon ${km(rs)} out, but would only tear ${name} apart ${km(rt)} out, inside the horizon. The star vanishes whole, without a flash.`,
      )
    : tr(
        `Et hull på ${massText(hole)} solmasser river ${name} i stykker ${km(rt)} ut, ${fmt1.format(rt / rs)} ganger lenger ut enn horisonten. Halve stjernen faller tilbake og lyser opp i måneder, den andre halvdelen slynges ut.`,
        `A hole of ${massText(hole)} suns tears ${name} apart ${km(rt)} out, ${fmt1.format(rt / rs)} times further out than the horizon. Half the star falls back and lights up for months, the other half is flung out.`,
      );
  return `${picture(hole, star)}<p>${text}</p>${swallowed(hole, star) ? "" : curve()}`;
}

/** The box. */
export function tdeHtml(hole: number, k: number): string {
  return `<div class="kicker spaced">${tr("En stjerne blir revet i stykker", "A star torn apart")}</div>
    <p class="muted">${tr(
      "Kommer en stjerne for nær et stort svart hull, drar hullet hardere i siden som er nærmest. Stjernen strekkes til en lang strøm, og det vi ser er et glimt som kan lyse sterkere enn hele galaksen. Teleskopene fanger noen titalls i året.",
      "If a star comes too close to a big black hole, the hole pulls harder on the near side. The star is stretched into a long stream, and what we see is a flash that can outshine the whole galaxy. Telescopes catch a few dozen a year.",
    )}</p>
    <label class="roche-slider"><span>${tr("Hullets masse", "The hole's mass")}</span><input type="range" min="0" max="1000" step="1" data-tde value="${sliderOfHole(hole)}"/></label>
    <div class="row life-presets">${STARS.map((s, j) => `<button type="button" class="btn ghost" data-act="tde-star" data-k="${j}" aria-pressed="${j === k}">${tr(...s.name)}</button>`).join("")}</div>
    <div data-tde-out>${tdeOut(hole, k)}</div>
    <p class="note">${tr(
      `For en stjerne som sola er grensen ${massText(largestTearing())} solmasser. Over den slukes den hel. En rød kjempe er så stor at selv de største hullene river den i stykker. Kjente eksempler: ASASSN-14li og AT2019qiz.`,
      `For a star like the Sun the limit is ${massText(largestTearing())} suns. Above it the star is swallowed whole. A red giant is so big that even the biggest holes tear it apart. Known examples: ASASSN-14li and AT2019qiz.`,
    )}</p>`;
}
