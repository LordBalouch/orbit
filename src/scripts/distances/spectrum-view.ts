/* ORBIT, theme: the distance ladder, the exercise «Measure the redshift». Pick an object, then
   stretch the lab's lines with the slider until they sit on the lines in its spectrum. */

import { LIGHT_SPEED_KMS } from "../cosmos/cosmology.ts";
import { EN, tr } from "../shared/language.ts";
import type { Bilingual } from "../shared/pages.ts";
import { FROM_NM, SPECTRA, TO_NM, distanceFromZ, missNm, spectrum } from "./spectrum.ts";
import { fmt0, fmt1, shortLightYears } from "./format.ts";

const pick = (words: Bilingual) => words[EN ? 1 : 0];
const W = 600;
const H = 190;
const TOP = 34;
const BOTTOM = 160;
/** How far the slider reaches for each object. */
const REACH: Record<string, number> = { m87: 0.02, ngc4889: 0.05, "3c273": 0.3 };
const x = (nm: number) => ((nm - FROM_NM) / (TO_NM - FROM_NM)) * W;

function element<T extends Element = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}
const zText = (z: number) => z.toFixed(4).replace(".", EN ? "." : ",");

export function setupSpectrum(): { show: () => void; hide: () => void } {
  const choose = element("#spec-pick");
  const svg = element("#spec-svg");
  const slider = element<HTMLInputElement>("#spec-z");
  const zOut = element("#spec-z-out");
  const use = element<HTMLButtonElement>("#spec-use");
  const out = element("#spec-out");
  let target = SPECTRA[1];

  const ticks = [400, 450, 500, 550, 600, 650, 700, 750]
    .map(
      (nm) =>
        `<line class="spec-tick" x1="${x(nm)}" y1="${BOTTOM}" x2="${x(nm)}" y2="${BOTTOM + 4}"/><text class="spec-label" x="${x(nm)}" y="${BOTTOM + 16}" text-anchor="middle">${nm}</text>`,
    )
    .join("");
  // a rainbow under the plot, so the eye knows which end is red
  const rainbow = `<defs><linearGradient id="spec-rainbow"><stop offset="0" stop-color="#7c3aed"/><stop offset="0.2" stop-color="#2563eb"/><stop offset="0.35" stop-color="#06b6d4"/><stop offset="0.5" stop-color="#22c55e"/><stop offset="0.6" stop-color="#eab308"/><stop offset="0.72" stop-color="#f97316"/><stop offset="1" stop-color="#b91c1c"/></linearGradient></defs><rect x="0" y="${BOTTOM - 6}" width="${W}" height="6" fill="url(#spec-rainbow)" opacity="0.7"/>`;

  function draw(): void {
    const z = Number(slider.value);
    const values = spectrum(target);
    const path = values
      .map((v, k) => {
        const px = (k / (values.length - 1)) * W;
        const py = BOTTOM - 8 - v * (BOTTOM - TOP - 8);
        return `${k ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`;
      })
      .join("");
    const lab = target.lines
      .map((l, k) => {
        const lx = x(l.nm * (1 + z));
        const ly = k % 2 ? 11 : 24;
        return `<line class="spec-lab" x1="${lx}" y1="${TOP - 4}" x2="${lx}" y2="${BOTTOM - 6}"/><text class="spec-name" x="${lx}" y="${ly}" text-anchor="middle">${l.name}</text>`;
      })
      .join("");
    svg.innerHTML = `${rainbow}${ticks}<path class="spec-line" d="${path}"/>${lab}<text class="spec-label" x="${W}" y="${H - 2}" text-anchor="end">nm</text>`;
    zOut.textContent = `z = ${zText(z)} · ${tr("bommer med", "off by")} ${fmt1.format(missNm(target, z))} nm`;
    slider.setAttribute("aria-valuetext", zOut.textContent);
  }

  function choosePick(key: string): void {
    target = SPECTRA.find((s) => s.key === key) ?? SPECTRA[1];
    for (const b of choose.querySelectorAll("[data-spec]"))
      b.setAttribute("aria-pressed", String((b as HTMLElement).dataset.spec === target.key));
    const reach = REACH[target.key] ?? 0.05;
    slider.max = String(reach);
    slider.step = String(reach / 1000);
    slider.value = "0";
    out.textContent = "";
    draw();
  }

  choose.innerHTML = SPECTRA.map(
    (s) =>
      `<button type="button" data-spec="${s.key}" aria-pressed="false">${pick(s.name)}</button>`,
  ).join("");
  choose.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-spec]");
    if (button?.dataset.spec) choosePick(button.dataset.spec);
  });
  slider.addEventListener("input", draw);
  use.addEventListener("click", () => {
    const z = Number(slider.value);
    if (z <= 0) {
      out.textContent = tr("Dra linjene mot rødt først.", "Drag the lines towards the red first.");
      return;
    }
    const miss = missNm(target, z);
    const verdict =
      miss < 0.4
        ? tr("Linjene sitter.", "The lines fit.")
        : tr(
            `Linjene bommer fortsatt med ${fmt1.format(miss)} nm.`,
            `The lines are still ${fmt1.format(miss)} nm off.`,
          );
    const end =
      miss < 0.4
        ? tr(
            ` Riktig z er ${zText(target.z)}.<br><span class="muted">${pick(target.note)}</span>`,
            ` The true z is ${zText(target.z)}.<br><span class="muted">${pick(target.note)}</span>`,
          )
        : "";
    out.innerHTML = tr(
      `${verdict} z = ${zText(z)}: farten bort er omtrent ${fmt0.format(z * LIGHT_SPEED_KMS)} km/s, og avstanden nå <b>${shortLightYears(distanceFromZ(z))}</b>.${end}`,
      `${verdict} z = ${zText(z)}: the speed away is about ${fmt0.format(z * LIGHT_SPEED_KMS)} km/s, and the distance now <b>${shortLightYears(distanceFromZ(z))}</b>.${end}`,
    );
  });
  choosePick(target.key);
  return { show: draw, hide: () => undefined };
}
