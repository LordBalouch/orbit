/* ORBIT, theme: the distance ladder, the exercise «An error carried up». Two sliders put an error
   in the parallaxes or in the true brightness of the Cepheids; every distance above it, and the
   expansion rate at the top, move with it. */

import { EN, tr } from "../shared/language.ts";
import { H0_LADDER, H0_PLANCK } from "./ladder.ts";
import { CARRIED, distanceFactor, factorForPlanck, h0With } from "./carry.ts";
import { fmt1, fmt2, shortLightYears } from "./format.ts";

const LOW = 62;
const HIGH = 80;
const at = (h0: number) => `${(100 * (Math.min(HIGH, Math.max(LOW, h0)) - LOW)) / (HIGH - LOW)}%`;

function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

const signed = (percent: number) =>
  `${percent > 0 ? "+" : percent < 0 ? "−" : "±"}${fmt1.format(Math.abs(percent))} %`;

export function setupCarry(): { show: () => void; hide: () => void } {
  const parallax = element<HTMLInputElement>("#carry-parallax");
  const magnitude = element<HTMLInputElement>("#carry-mag");
  const steps = element("#carry-steps");
  const line = element("#carry-line");
  const you = element("#carry-you");
  const out = element("#carry-out");

  // The two measured values on the line, placed once.
  for (const [value, error, name] of [
    [H0_PLANCK[0], H0_PLANCK[1], "planck"],
    [H0_LADDER[0], H0_LADDER[1], "ladder"],
  ] as const) {
    const band = line.querySelector<HTMLElement>(`[data-band="${name}"]`);
    if (!band) continue;
    band.style.left = at(value - error);
    band.style.width = `${(100 * 2 * error) / (HIGH - LOW)}%`;
  }

  function update(): void {
    const p = Number(parallax.value) / 100;
    const m = Number(magnitude.value);
    const factor = distanceFactor(p, m);
    steps.innerHTML = CARRIED.map((step) => {
      const f = step.onCepheids ? factor : 1 + p;
      const change = (f - 1) * 100;
      return `<li><span>${EN ? step.en : step.no}</span><b>${shortLightYears(step.ly * f)}</b><i class="${Math.abs(change) < 0.05 ? "" : change > 0 ? "up" : "down"}">${signed(change)}</i></li>`;
    }).join("");
    const h0 = h0With(factor);
    you.style.left = at(h0);
    you.textContent = fmt1.format(h0);
    const planck = factorForPlanck();
    const sigma = Math.abs(h0 - H0_PLANCK[0]) / Math.hypot(H0_LADDER[1], H0_PLANCK[1]);
    out.innerHTML =
      tr(
        `Alle avstandene over feilen blir <b>${signed((factor - 1) * 100)}</b>, og universet vokser med <b>${fmt1.format(h0)} km/s per Mpc</b>.`,
        `Every distance above the error changes by <b>${signed((factor - 1) * 100)}</b>, and the universe grows at <b>${fmt1.format(h0)} km/s per Mpc</b>.`,
      ) +
      `<br><span class="muted">${tr(
        `Det er ${fmt1.format(sigma)} standardavvik fra Planck. For å treffe Planck må avstandene være ${fmt1.format((planck - 1) * 100)} % lengre: parallaksene ${fmt1.format((planck - 1) * 100)} % for store, eller cefeidene ${fmt2.format(5 * Math.log10(planck))} størrelsesklasser sterkere enn vi tror. Gaia måler parallaksene bedre enn det.`,
        `That is ${fmt1.format(sigma)} standard deviations from Planck. To meet Planck every distance must be ${fmt1.format((planck - 1) * 100)} % longer: parallaxes ${fmt1.format((planck - 1) * 100)} % too large, or Cepheids ${fmt2.format(5 * Math.log10(planck))} magnitudes brighter than we think. Gaia measures the parallaxes better than that.`,
      )}</span>`;
    element("#carry-p-out").textContent = signed(Number(parallax.value));
    element("#carry-m-out").textContent =
      `${Number(magnitude.value) > 0 ? "+" : ""}${fmt2.format(Number(magnitude.value))} mag`;
  }

  parallax.addEventListener("input", update);
  magnitude.addEventListener("input", update);
  element("#carry-planck").addEventListener("click", () => {
    parallax.value = String(Math.round((factorForPlanck() - 1) * 1000) / 10);
    magnitude.value = "0";
    update();
  });
  element("#carry-reset").addEventListener("click", () => {
    parallax.value = "0";
    magnitude.value = "0";
    update();
  });

  return {
    show: update,
    hide() {},
  };
}
