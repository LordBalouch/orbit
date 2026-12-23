/* ORBIT level 6: «Lag ditt eget univers». Three sliders: how much matter, how much dark
   energy (a cosmological constant) and how fast it grows today (the Hubble constant). The
   Friedmann equations (theories/physics.ts) give the rest: how old it is, whether it was ever a
   Big Bang, its shape, how it ends, and whether there is time for stars. The curve shows its
   size against time beside ours (Planck 2018). */

import { LOCALE, tr } from "../shared/language.ts";
import { cosmicFate, type Fate } from "../theories/physics.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

export interface Universe {
  matter: number;
  lambda: number;
  hubble: number;
}
export const OURS: Universe = { matter: 0.315, lambda: 0.685, hubble: 67.4 };
const RADIATION = 9.1e-5;
const FROM = -30;
const UNTIL = 60;
/** Stars need about a billion years to form and shine. */
const STARS_NEED = 1;

const PRESETS: readonly [string, string, Universe][] = [
  ["Vårt", "Ours", OURS],
  ["Bare stoff", "Matter only", { matter: 1, lambda: 0, hubble: 67.4 }],
  ["Mye stoff", "Lots of matter", { matter: 3, lambda: 0, hubble: 67.4 }],
  ["Mye mørk energi", "Lots of dark energy", { matter: 0.3, lambda: 2.2, hubble: 67.4 }],
];

export function fateOf(u: Universe): Fate {
  return cosmicFate({
    hubble: u.hubble,
    components: [
      { omega: u.matter, w: 0 },
      { omega: RADIATION, w: 1 / 3 },
      { omega: u.lambda, w: -1 },
    ],
    from: FROM,
    until: UNTIL,
    step: 0.02,
  });
}

/** The shape of space from what is left over: Ωk = 1 − Ωm − ΩΛ. */
export function shapeOf(u: Universe): "flat" | "open" | "closed" {
  const k = 1 - u.matter - u.lambda - RADIATION;
  if (Math.abs(k) < 0.02) return "flat";
  return k > 0 ? "open" : "closed";
}

/** Slider positions: matter 0–3, dark energy −1–3, Hubble 40–100. */
const RANGES: Readonly<Record<keyof Universe, [number, number]>> = {
  matter: [0.01, 3],
  lambda: [-1, 3],
  hubble: [40, 100],
};
export const valueOf = (key: keyof Universe, s: number): number => {
  const [low, high] = RANGES[key];
  return low + ((high - low) * s) / 1000;
};
export const sliderOf = (key: keyof Universe, v: number): number => {
  const [low, high] = RANGES[key];
  return Math.round(((v - low) / (high - low)) * 1000);
};

// The picture: size (a) against time, from 30 billion years ago to 60 ahead.
const W = 300;
const H = 150;
const x = (t: number) => 26 + ((t - FROM) / (UNTIL - FROM)) * (W - 34);
const y = (a: number) => H - 16 - (Math.min(a, 4) / 4) * (H - 26);
const curve = (f: Fate) =>
  f.points
    .filter(([, a], k) => k % 4 === 0 && a <= 4)
    .map(([t, a], k) => `${k ? "L" : "M"}${x(t).toFixed(1)},${y(a).toFixed(1)}`)
    .join("");

function picture(yours: Fate, ours: Fate): string {
  const ticks = [-20, 0, 20, 40, 60]
    .map(
      (t) =>
        `<text x="${x(t)}" y="${H - 3}" class="ou-tick" text-anchor="middle">${t === 0 ? tr("nå", "now") : fmt.format(t)}</text>`,
    )
    .join("");
  return `<svg class="own-universe" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Størrelsen mot tiden", "Size against time")}">
    <line x1="${x(0)}" x2="${x(0)}" y1="6" y2="${H - 16}" class="ou-now"/>
    <line x1="${x(FROM)}" x2="${x(UNTIL)}" y1="${y(1)}" y2="${y(1)}" class="ou-now"/>
    <path d="${curve(ours)}" class="ou-ours"/><path d="${curve(yours)}" class="ou-yours"/>
    <text x="28" y="12" class="ou-tick">${tr("størrelse (i dag = 1)", "size (today = 1)")}</text>
    <text x="28" y="26" class="ou-key">${tr("ditt", "yours")}</text>
    <text x="28" y="38" class="ou-key ours">${tr("vårt", "ours")}</text>${ticks}</svg>`;
}

const SHAPES = {
  flat: tr("flatt, som et ark", "flat, like a sheet"),
  open: tr("åpent, som en sal", "open, like a saddle"),
  closed: tr("lukket, som en kule", "closed, like a ball"),
};

/** The part that changes with the sliders. */
export function universeOut(u: Universe, ours: Fate = fateOf(OURS)): string {
  const f = fateOf(u);
  const age = f.age;
  const lines: string[] = [];
  lines.push(
    age === null
      ? tr(
          "<b>Ingen Big Bang.</b> Så mye mørk energi at universet aldri var lite: det krympet en gang og spratt ut igjen.",
          "<b>No Big Bang.</b> So much dark energy that the universe was never small: it once shrank and bounced out again.",
        )
      : tr(
          `<b>${fmt1.format(age)} milliarder år gammelt</b> (vårt: ${fmt1.format(ours.age ?? 0)}).`,
          `<b>${fmt1.format(age)} billion years old</b> (ours: ${fmt1.format(ours.age ?? 0)}).`,
        ),
  );
  lines.push(tr(`Rommet er ${SHAPES[shapeOf(u)]}.`, `Space is ${SHAPES[shapeOf(u)]}.`));
  if (f.ending === "crunch") {
    const life = (age ?? 0) + (f.endsIn ?? 0);
    lines.push(
      tr(
        `Det faller sammen i et <b>Big Crunch</b> om ${fmt1.format(f.endsIn ?? 0)} milliarder år.`,
        `It falls back in a <b>Big Crunch</b> in ${fmt1.format(f.endsIn ?? 0)} billion years.`,
      ),
    );
    if (life < STARS_NEED)
      lines.push(
        tr(
          `Hele livet varer ${fmt2.format(life)} milliarder år: ikke nok til at stjerner rekker å tennes. Ingen planeter, ingen oss.`,
          `Its whole life lasts ${fmt2.format(life)} billion years: not enough for stars to light up. No planets, no us.`,
        ),
      );
  } else if (u.lambda > 0.05)
    lines.push(
      tr(
        "Det vokser for alltid, fortere og fortere, mot <b>varmedøden</b>.",
        "It grows forever, faster and faster, towards the <b>heat death</b>.",
      ),
    );
  else
    lines.push(
      tr(
        "Det vokser for alltid, men saktere og saktere.",
        "It grows forever, but slower and slower.",
      ),
    );
  return `${picture(f, ours)}${lines.map((l) => `<p>${l}</p>`).join("")}`;
}

/** The box. */
export function universeHtml(u: Universe): string {
  const slider = (key: keyof Universe, label: string, value: string) =>
    `<label class="roche-slider"><span>${label} <b data-ou-value="${key}">${value}</b></span><input type="range" min="0" max="1000" step="1" data-ou="${key}" value="${sliderOf(key, u[key])}"/></label>`;
  return `<div class="kicker spaced">${tr("Lag ditt eget univers", "Make your own universe")}</div>
    <p class="muted">${tr(
      "Hvor mye stoff, hvor mye mørk energi og hvor fort det vokser i dag bestemmer alt annet. Dra og se hva slags univers du får. Tallene er andeler av den kritiske tettheten, som Planck måler.",
      "How much matter, how much dark energy and how fast it grows today decide everything else. Drag and see what kind of universe you get. The numbers are shares of the critical density, as Planck measures them.",
    )}</p>
    ${slider("matter", tr("Stoff (vanlig og mørkt)", "Matter (ordinary and dark)"), fmt2.format(u.matter))}
    ${slider("lambda", tr("Mørk energi", "Dark energy"), fmt2.format(u.lambda))}
    ${slider("hubble", tr("Hubble-konstanten", "The Hubble constant"), fmt1.format(u.hubble))}
    <div class="row life-presets">${PRESETS.map(([no, en], k) => `<button type="button" class="btn ghost" data-act="ou-preset" data-k="${k}">${tr(no, en)}</button>`).join("")}</div>
    <div data-ou-out>${universeOut(u)}</div>
    <p class="note">${tr("Regnet med Friedmann-likningene, som kortet om universets skjebne på Teorier. Mørk energi er her en konstant (w = −1).", "Worked out with the Friedmann equations, as on the fate card on Theories. Dark energy here is a constant (w = −1).")}</p>`;
}

export const presetOf = (k: number): Universe => PRESETS[k]?.[2] ?? OURS;
export const valueText = (key: keyof Universe, v: number): string =>
  key === "hubble" ? fmt1.format(v) : fmt2.format(v);
