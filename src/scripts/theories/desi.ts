/* ORBIT, theme: theories. A button on the fate card: the universe as DESI's 2025 measurements
   describe it, with dark energy that changes over time (w0, wa), followed into the future by
   the same Friedmann equations as the other curves. */

import { LOCALE, tr } from "../shared/language.ts";
import { cosmicFate, type Fate } from "./physics.ts";

/** DESI DR2 BAO with the CMB and the DES 5-year supernovae (arXiv:2503.14738). */
const DESI = { w0: -0.752, wa: -0.86, matter: 0.3191, hubble: 66.74, sigma: 4.2 };

export const DESI_FATE: Fate = cosmicFate({
  hubble: DESI.hubble,
  components: [
    { omega: DESI.matter, w: 0 },
    { omega: 1 - DESI.matter, w: DESI.w0, wa: DESI.wa },
  ],
  from: -16,
  until: 60,
});

/** The scale factor when w crossed −1: the dark energy was densest then. */
export function crossing(): number {
  return 1 - (-1 - DESI.w0) / DESI.wa;
}

/** Billions of years from now until the expansion stops speeding up, or null if it never does. */
export function speedingStops(fate: Fate): number | null {
  const future = fate.points.filter(([t]) => t >= 0);
  for (let k = 1; k + 1 < future.length; k++) {
    const [t0, a0] = future[k - 1];
    const [t1, a1] = future[k];
    const [t2, a2] = future[k + 1];
    const before = (a1 - a0) / (t1 - t0);
    const after = (a2 - a1) / (t2 - t1);
    if (after < before) return t1;
  }
  return null;
}

/** How big the universe is at time t (billions of years from now), today = 1. */
export function sizeAt(fate: Fate, t: number): number {
  return fate.points.find(([time]) => time >= t)?.[1] ?? Number.NaN;
}

let shown = false;
export const desiShown = (): boolean => shown;

const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** What the green curve says, against the constant (the cyan curve). */
function desiText(constant: Fate): string {
  const stops = speedingStops(DESI_FATE);
  const a = crossing();
  const z = 1 / a - 1;
  const when = stops === null ? "" : fmt1.format(stops);
  return tr(
    `Grønn: DESI 2025 sammen med bakgrunnsstrålingen og supernovaene fra DES. Der er w0 = −${fmt2.format(-DESI.w0)} og wa = −${fmt2.format(-DESI.wa)}, ${fmt1.format(DESI.sigma)} σ fra en konstant. Den mørke energien vokste fram til universet var ${Math.round(a * 100)} % av dagens størrelse (z ≈ ${fmt1.format(z)}), der w krysset −1, og har svekket seg siden. Følger vi formelen videre, slutter utvidelsen å gå fortere om ${when} milliarder år, og om 60 milliarder år er universet ${fmt1.format(sizeAt(DESI_FATE, 59.9))} ganger så stort som i dag, mot ${fmt1.format(sizeAt(constant, 59.9))} med en konstant. Men formelen er laget for å beskrive fortiden. Framtiden den gir, er en gjetning.`,
    `Green: DESI 2025 together with the background radiation and the DES supernovae. There w0 = −${fmt2.format(-DESI.w0)} and wa = −${fmt2.format(-DESI.wa)}, ${fmt1.format(DESI.sigma)} σ from a constant. The dark energy grew until the universe was ${Math.round(a * 100)} % of its size today (z ≈ ${fmt1.format(z)}), where w crossed −1, and has weakened since. If we follow the formula on, the expansion stops speeding up in ${when} billion years, and in 60 billion years the universe is ${fmt1.format(sizeAt(DESI_FATE, 59.9))} times as big as today, against ${fmt1.format(sizeAt(constant, 59.9))} with a constant. But the formula was made to describe the past. The future it gives is a guess.`,
  );
}

let against: Fate | undefined;

export function desiControls(constant: Fate): () => string {
  against = constant;
  return () => `<div class="th-drake">
    <button type="button" class="btn" data-desi aria-pressed="${shown}">${tr("Vis DESI 2025", "Show DESI 2025")}</button>
    <p class="note" data-desi-out aria-live="polite">${shown ? desiText(constant) : ""}</p></div>`;
}

export function desiAct(el: HTMLElement, article: HTMLElement): void {
  if (!el.hasAttribute("data-desi")) return;
  shown = !shown;
  el.setAttribute("aria-pressed", String(shown));
  const out = article.querySelector("[data-desi-out]");
  if (out) out.innerHTML = shown && against ? desiText(against) : "";
}
