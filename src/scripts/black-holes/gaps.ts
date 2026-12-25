/* ORBIT, black holes: «Massegapene». The masses of every hole and neutron star in the mergers
   LIGO, Virgo and KAGRA have measured, as a histogram on a log scale, before the merger (both
   partners) or after (what was left). Two places are almost empty:

   - the lower gap, 2.5 to 5 solar masses: heavier than any neutron star, lighter than the holes
     weighed in X-ray binaries;
   - the upper gap, about 60 to 130 solar masses (where it starts is uncertain, 45 to 70): a star
     that would leave such a hole blows itself apart completely (pair-instability supernova), so
     holes there are thought to come from earlier mergers. The data show not none, but a steep
     fall: far fewer than between 30 and 40.

   The counts are made from the data on the page, so they follow the daily fetch. */

import { LOCALE, tr } from "../shared/language.ts";
import { escapeHtml } from "../shared/explorer.ts";
import type { MergerColumns } from "./data.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

/** The gaps, in solar masses. */
const LOWER_GAP: [number, number] = [2.5, 5];
const UPPER_GAP: [number, number] = [60, 130];

const LOW = 1;
const HIGH = 300;
const BINS = 36;
const STEP = Math.log10(HIGH / LOW) / BINS;

export type GapView = "before" | "after";

/** The masses to count: both partners before, or what was left after. */
export function massesOf(e: MergerColumns, view: GapView): number[] {
  if (view === "before") return e.mass1.concat(e.mass2);
  return e.finalMass.filter((m): m is number => m !== null);
}

/** Counts in each bin, log-spaced from 1 to 300 solar masses. */
export function binsOf(masses: number[]): number[] {
  const bins: number[] = Array.from({ length: BINS }, () => 0);
  for (const m of masses) {
    const k = Math.floor(Math.log10(m / LOW) / STEP);
    if (k >= 0 && k < BINS) bins[k] += 1;
  }
  return bins;
}

const inside = (m: number, [a, b]: [number, number]) => m >= a && m < b;

/** How many masses fall in each gap. */
export function gapCounts(masses: number[]): { lower: number; upper: number } {
  return {
    lower: masses.filter((m) => inside(m, LOWER_GAP)).length,
    upper: masses.filter((m) => inside(m, UPPER_GAP)).length,
  };
}

// The picture.
const W = 320;
const H = 170;
const LEFT = 26;
const RIGHT = 8;
const TOP = 16;
const BOTTOM = 22;
const xOf = (m: number) =>
  LEFT + ((W - LEFT - RIGHT) * Math.log10(m / LOW)) / Math.log10(HIGH / LOW);
const TICKS = [1, 2, 5, 10, 20, 50, 100, 200];

export function gapsSvg(e: MergerColumns, view: GapView, chosen: number): string {
  const bins = binsOf(massesOf(e, view));
  const most = Math.max(...bins, 1);
  const yOf = (n: number) => H - BOTTOM - ((H - BOTTOM - TOP) * n) / most;
  const band = ([a, b]: [number, number], label: string) =>
    `<rect x="${xOf(a).toFixed(1)}" y="${TOP - 10}" width="${(xOf(b) - xOf(a)).toFixed(1)}" height="${H - BOTTOM - TOP + 10}" class="gp-gap"/><text x="${((xOf(a) + xOf(b)) / 2).toFixed(1)}" y="${TOP - 1}" class="gp-label">${label}</text>`;
  const bars = bins
    .map((n, k) => {
      if (!n) return "";
      const from = LOW * 10 ** (k * STEP);
      const to = LOW * 10 ** ((k + 1) * STEP);
      const cls = to <= LOWER_GAP[0] ? "gp-bar ns" : "gp-bar";
      return `<rect x="${(xOf(from) + 0.5).toFixed(1)}" y="${yOf(n).toFixed(1)}" width="${(xOf(to) - xOf(from) - 1).toFixed(1)}" height="${(H - BOTTOM - yOf(n)).toFixed(1)}" class="${cls}"/>`;
    })
    .join("");
  const marks = (
    view === "before" ? [e.mass1[chosen], e.mass2[chosen]] : [e.finalMass[chosen]]
  ).filter((m): m is number => typeof m === "number");
  const pins = marks
    .map(
      (m) =>
        `<path d="M${xOf(m).toFixed(1)},${H - BOTTOM + 1}l-4,7h8z" class="gp-pin"><title>${escapeHtml(e.name[chosen])}: ${fmt.format(m)}</title></path>`,
    )
    .join("");
  const ticks = TICKS.map(
    (t) =>
      `<line x1="${xOf(t).toFixed(1)}" y1="${H - BOTTOM}" x2="${xOf(t).toFixed(1)}" y2="${H - BOTTOM + 3}" class="gp-axis"/><text x="${xOf(t).toFixed(1)}" y="${H - 4}" class="gp-tick">${t}</text>`,
  ).join("");
  return `<svg class="bh-gaps" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Massene til hullene og nøytronstjernene", "The masses of the holes and neutron stars")}">
    ${band(LOWER_GAP, tr("nedre gap", "lower gap"))}${band(UPPER_GAP, tr("øvre gap", "upper gap"))}
    ${bars}
    <line x1="${LEFT}" y1="${H - BOTTOM}" x2="${W - RIGHT}" y2="${H - BOTTOM}" class="gp-axis"/>
    ${ticks}${pins}
    <text x="${LEFT - 4}" y="${TOP + 8}" class="gp-tick end">${most}</text>
    <text x="${W - RIGHT}" y="${TOP + 10}" class="gp-tick end">${tr("solmasser", "solar masses")}</text></svg>`;
}

/** The mergers with a mass in a gap, heaviest first. */
function inGap(e: MergerColumns, view: GapView, gap: [number, number]): [number, number][] {
  const out: [number, number][] = [];
  e.name.forEach((_, k) => {
    const ms =
      view === "before" ? [e.mass1[k], e.mass2[k]] : [e.finalMass[k]].filter((m) => m !== null);
    const hit = ms.filter((m): m is number => m !== null && inside(m, gap));
    if (hit.length) out.push([k, Math.max(...hit)]);
  });
  return out.sort((a, b) => b[1] - a[1]);
}

/** The names as buttons, the last one held together with the full stop after it. */
function pick(e: MergerColumns, list: [number, number][], most: number): string {
  const names = list
    .slice(0, most)
    .map(
      ([k]) =>
        `<button type="button" class="linkish" data-merger="${k}">${escapeHtml(e.name[k])}</button>`,
    );
  const last = names.pop();
  return `${names.map((n) => `${n}, `).join("")}<span class="gp-last">${last}.</span>`;
}

/** The numbers and words under the picture. */
export function gapsOut(e: MergerColumns, view: GapView, chosen: number): string {
  const masses = massesOf(e, view);
  const { lower, upper } = gapCounts(masses);
  const common = masses.filter((m) => inside(m, [30, 40])).length;
  const low = inGap(e, view, LOWER_GAP);
  const high = inGap(e, view, UPPER_GAP);
  const what =
    view === "before"
      ? tr(
          `${fmt.format(masses.length)} hull og nøytronstjerner før kollisjonene`,
          `${fmt.format(masses.length)} holes and neutron stars before the mergers`,
        )
      : tr(
          `${fmt.format(masses.length)} hull etter kollisjonene`,
          `${fmt.format(masses.length)} holes after the mergers`,
        );
  const words =
    view === "before"
      ? tr(
          `Av ${what} ligger ${fmt.format(lower)} i det nedre gapet og ${fmt.format(upper)} i det øvre, mot ${fmt.format(common)} mellom 30 og 40 solmasser.`,
          `Of ${what}, ${fmt.format(lower)} lie in the lower gap and ${fmt.format(upper)} in the upper, against ${fmt.format(common)} between 30 and 40 solar masses.`,
        )
      : tr(
          `Av ${what} ligger ${fmt.format(upper)} i det øvre gapet, og ${fmt.format(masses.filter((m) => m >= UPPER_GAP[1]).length)} er tyngre enn 130 solmasser. Kollisjonene fyller gapet som stjernene ikke kan.`,
          `Of ${what}, ${fmt.format(upper)} lie in the upper gap, and ${fmt.format(masses.filter((m) => m >= UPPER_GAP[1]).length)} are heavier than 130 solar masses. The mergers fill the gap that stars cannot.`,
        );
  const lists = [
    low.length && view === "before"
      ? `${tr("I det nedre gapet", "In the lower gap")}: ${pick(e, low, 4)}`
      : "",
    high.length ? `${tr("I det øvre gapet", "In the upper gap")}: ${pick(e, high, 5)}` : "",
  ]
    .filter(Boolean)
    .join(" ");
  const chosenText =
    view === "before"
      ? `${escapeHtml(e.name[chosen])}: ${fmt.format(e.mass1[chosen])} + ${fmt.format(e.mass2[chosen])}`
      : e.finalMass[chosen] === null
        ? ""
        : `${escapeHtml(e.name[chosen])}: ${fmt.format(e.finalMass[chosen]!)}`;
  return `<p>${words} ${lists}</p>${chosenText ? `<p class="muted">▲ ${chosenText} ${tr("solmasser", "solar masses")}</p>` : ""}`;
}

/** The box. */
export function gapsHtml(e: MergerColumns, view: GapView, chosen: number): string {
  const button = (v: GapView, label: string) =>
    `<button type="button" class="btn ghost" data-act="gaps" data-view="${v}" aria-pressed="${v === view}">${label}</button>`;
  return `<div class="kicker spaced">${tr("Massegapene", "The mass gaps")}</div>
    <p class="muted">${tr(
      "Massene til alle hullene og nøytronstjernene i kollisjonene. Mellom 2,5 og 5 solmasser er det nesten tomt, og over omtrent 60 blir det brått færre. Begge deler forteller noe om hvordan stjerner dør.",
      "The masses of all the holes and neutron stars in the mergers. Between 2.5 and 5 solar masses it is almost empty, and above about 60 there are suddenly far fewer. Both tell us something about how stars die.",
    )}</p>
    <div class="row life-presets">${button("before", tr("Før kollisjonene", "Before the mergers"))}${button("after", tr("Etter", "After"))}</div>
    <div data-gaps-out>${gapsSvg(e, view, chosen)}${gapsOut(e, view, chosen)}</div>
    <p class="note">${tr(
      "Det nedre gapet: tyngre enn noen nøytronstjerne, lettere enn hullene som er veid i røntgendobbeltstjerner. Det øvre: en stjerne som skulle etterlatt et slikt hull, sprenger seg selv helt i stykker (par-ustabil supernova), så hullene der kommer trolig fra tidligere kollisjoner, eller fra noe teorien ennå ikke forstår. Hvor gapet begynner, er usikkert (45–70 solmasser). Blått er trolig nøytronstjerner. Massene er midtverdier, og mange er usikre med 20–30 %.",
      "The lower gap: heavier than any neutron star, lighter than the holes weighed in X-ray binaries. The upper: a star that should have left such a hole blows itself apart completely (pair-instability supernova), so the holes there probably come from earlier mergers, or from something the theory does not yet understand. Where the gap starts is uncertain (45–70 solar masses). Blue is probably neutron stars. The masses are middle values, and many are uncertain by 20–30%.",
    )}</p>`;
}
