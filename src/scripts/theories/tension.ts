/* ORBIT, theme: theories. «Prøv Hubble-spenningen selv»: two knobs on the Hubble tension card,
   the two most talked-about ways out. Early dark energy, a few per cent of the energy just before
   the background radiation was set free, would shrink the sound horizon and push the values from
   the early universe up (roughly 0.4 km/s/Mpc per per cent, after Poulin et al. 2019). A
   mistake in how bright the Cepheids are would move the distance ladder: H0 scales as
   10^(0.2 Δm). The card says how many standard deviations apart Planck and SH0ES then are. Both
   knobs are rough sketches of the idea, not fits. */

import { LOCALE, tr } from "../shared/language.ts";
import { HUBBLE_MEASUREMENTS } from "./physics.ts";

const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const EDE_PER_PERCENT = 0.4;

interface Tweak {
  /** Early dark energy, per cent of the energy at its peak (0–15). */
  ede: number;
  /** How much fainter the Cepheids really are than thought, magnitudes (−0.2–0.2). */
  cepheid: number;
}
let tweak: Tweak = { ede: 0, cepheid: 0 };

type Measurement = (typeof HUBBLE_MEASUREMENTS)[number];

/** A measurement with the knobs applied. */
export function adjusted(m: Measurement, t: Tweak = tweak): { value: number; error: number } {
  if (m.early)
    return { value: m.value + EDE_PER_PERCENT * t.ede, error: m.error * (1 + t.ede / 10) };
  if (m.key === "shoes") return { value: m.value * 10 ** (0.2 * t.cepheid), error: m.error };
  return { value: m.value, error: m.error };
}

/** How far apart Planck and SH0ES are, in standard deviations. */
export function sigmaApart(t: Tweak = tweak): number {
  const [planck, shoes] = ["planck", "shoes"].map((key) =>
    adjusted(HUBBLE_MEASUREMENTS.find((m) => m.key === key) as Measurement, t),
  );
  return Math.abs(shoes.value - planck.value) / Math.hypot(shoes.error, planck.error);
}

export function tensionOut(t: Tweak = tweak): string {
  const s = sigmaApart(t);
  const verdict =
    s < 2
      ? tr("Nå er de enige innenfor usikkerheten.", "Now they agree within the uncertainty.")
      : s < 3
        ? tr("Nesten enige, men ikke helt.", "Almost agreeing, but not quite.")
        : tr(
            "Fortsatt uenige: fysikere kaller over 5 σ en oppdagelse.",
            "Still at odds: physicists call over 5 σ a discovery.",
          );
  const costs: string[] = [];
  if (t.ede > 7)
    costs.push(
      tr(
        "Prisen: så mye tidlig mørk energi gjør at galaksene klumper seg mer enn det vi ser.",
        "The cost: that much early dark energy makes the galaxies clump more than we see.",
      ),
    );
  if (Math.abs(t.cepheid) > 0.05)
    costs.push(
      tr(
        "Prisen: en så stor feil i cefeidene er mye større enn det JWST har funnet når de har sjekket dem.",
        "The cost: an error that big in the Cepheids is far larger than JWST found when it checked them.",
      ),
    );
  return `<p class="th-status">${tr("Planck og SH0ES er", "Planck and SH0ES are")} ${fmt1.format(s)} σ ${tr("fra hverandre", "apart")}. ${verdict}</p>${costs.map((c) => `<p class="note">${c}</p>`).join("")}`;
}

export function tensionControls(): string {
  return `<div class="th-drake">
    <label class="roche-slider"><span>${tr("Tidlig mørk energi", "Early dark energy")} <b data-tension-value="ede">${fmt1.format(tweak.ede)} %</b></span><input type="range" min="0" max="1000" step="1" data-tension="ede" value="${Math.round((tweak.ede / 15) * 1000)}"/></label>
    <label class="roche-slider"><span>${tr("Feil i lysstyrken til cefeidene", "Error in how bright the Cepheids are")} <b data-tension-value="cepheid">${fmt2.format(tweak.cepheid)} mag</b></span><input type="range" min="0" max="1000" step="1" data-tension="cepheid" value="${Math.round(((tweak.cepheid + 0.2) / 0.4) * 1000)}"/></label>
    <div data-tension-out>${tensionOut()}</div></div>`;
}

export function tensionAct(el: HTMLElement, article: HTMLElement): void {
  if (!(el instanceof HTMLInputElement) || !el.dataset.tension) return;
  const s = Number(el.value) / 1000;
  tweak =
    el.dataset.tension === "ede"
      ? { ...tweak, ede: 15 * s }
      : { ...tweak, cepheid: -0.2 + 0.4 * s };
  const ede = article.querySelector('[data-tension-value="ede"]');
  if (ede) ede.textContent = `${fmt1.format(tweak.ede)} %`;
  const cep = article.querySelector('[data-tension-value="cepheid"]');
  if (cep) cep.textContent = `${fmt2.format(tweak.cepheid)} mag`;
  const out = article.querySelector("[data-tension-out]");
  if (out) out.innerHTML = tensionOut();
}
