/* ORBIT, theme: the distance ladder, «The ant on the rubber band» in the tab «How far?». The
   photon's distance from us and the galaxy's, against time since the Big Bang, with a slider
   (and a play button) to follow the trip. */

import { AGE } from "../cosmos/cosmology.ts";
import { PREFERS_STILL } from "../shared/environment.ts";
import { EN, tr } from "../shared/language.ts";
import type { Bilingual } from "../shared/pages.ts";
import { SOURCES, trip, turning } from "./stretch.ts";
import { fmt, shortLightYears } from "./format.ts";

const pick = (words: Bilingual) => words[EN ? 1 : 0];
const W = 600;
const H = 260;
const LEFT = 44;
const RIGHT = 12;
const TOP = 12;
const BOTTOM = 226;
/** The plot reaches 16 billion light years; the galaxies beyond run off the top. */
const TOP_GLY = 16;
const px = (t: number) => LEFT + (t / AGE) * (W - LEFT - RIGHT);
const py = (gly: number) => BOTTOM - (Math.min(gly, TOP_GLY * 2) / TOP_GLY) * (BOTTOM - TOP);
const years = (gyr: number) =>
  gyr < 1
    ? tr(`${fmt.format(gyr * 1000)} mill. år`, `${fmt.format(gyr * 1000)} million years`)
    : tr(`${fmt.format(gyr)} mrd. år`, `${fmt.format(gyr)} billion years`);

function element<T extends Element = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

export function setupStretch(): void {
  const choose = element("#stretch-pick");
  const svg = element("#stretch-svg");
  const slider = element<HTMLInputElement>("#stretch-time");
  const play = element<HTMLButtonElement>("#stretch-play");
  const now = element("#stretch-now");
  const note = element("#stretch-note");
  let moments = trip(SOURCES[2].z);
  let playing = 0;

  const axes = [
    `<line class="fold-axis" x1="${LEFT}" y1="${TOP}" x2="${LEFT}" y2="${BOTTOM}"/>`,
    `<line class="fold-axis" x1="${LEFT}" y1="${BOTTOM}" x2="${W - RIGHT}" y2="${BOTTOM}"/>`,
    ...[0, 2, 4, 6, 8, 10, 12].map(
      (t) =>
        `<text class="fold-label" x="${px(t)}" y="${BOTTOM + 14}" text-anchor="middle">${t}</text>`,
    ),
    `<text class="fold-label" x="${W - RIGHT}" y="${H - 4}" text-anchor="end">${tr("mrd. år etter Big Bang", "billion years after the Big Bang")}</text>`,
    ...[5, 10, 15].map(
      (d) =>
        `<line class="stretch-grid" x1="${LEFT}" y1="${py(d)}" x2="${W - RIGHT}" y2="${py(d)}"/><text class="fold-label" x="${LEFT - 6}" y="${py(d) + 4}" text-anchor="end">${d}</text>`,
    ),
    `<text class="fold-label" x="${LEFT + 6}" y="${TOP + 12}">${tr("mrd. lysår fra oss", "billion light years from us")}</text>`,
  ].join("");

  const path = (key: "photon" | "galaxy") =>
    moments
      .map((m, k) => `${k ? "L" : "M"}${px(m.t).toFixed(1)} ${py(m[key]).toFixed(1)}`)
      .join("");

  function draw(): void {
    const k = Number(slider.value);
    const m = moments[Math.min(moments.length - 1, k)];
    const last = moments[moments.length - 1];
    const off = last.galaxy > TOP_GLY;
    svg.innerHTML = `${axes}<clipPath id="stretch-clip"><rect x="${LEFT}" y="${TOP}" width="${W - LEFT - RIGHT}" height="${BOTTOM - TOP}"/></clipPath><g clip-path="url(#stretch-clip)"><path class="stretch-galaxy" d="${path("galaxy")}"/><path class="stretch-photon" d="${path("photon")}"/><line class="stretch-cursor" x1="${px(m.t)}" y1="${TOP}" x2="${px(m.t)}" y2="${BOTTOM}"/><circle class="stretch-g" r="5" cx="${px(m.t)}" cy="${py(m.galaxy)}"/><circle class="stretch-p" r="5" cx="${px(m.t)}" cy="${py(m.photon)}"/></g>${
      off
        ? `<text class="fold-label" x="${W - RIGHT - 4}" y="${TOP + 24}" text-anchor="end">${tr("galaksen i dag:", "the galaxy today:")} ${shortLightYears(last.galaxy * 1e9)} ↑</text>`
        : ""
    }`;
    const travelled = m.t - moments[0].t;
    const here = m.photon < 1e-6;
    now.textContent = tr(
      `${years(m.t)} etter Big Bang. ${here ? "Fotonet er her" : `Fotonet er ${shortLightYears(m.photon * 1e9)} fra oss`}, galaksen ${shortLightYears(m.galaxy * 1e9)}. Lyset har vært underveis i ${years(travelled)}.`,
      `${years(m.t)} after the Big Bang. ${here ? "The photon is here" : `The photon is ${shortLightYears(m.photon * 1e9)} from us`}, the galaxy ${shortLightYears(m.galaxy * 1e9)}. The light has been on its way for ${years(travelled)}.`,
    );
    slider.setAttribute("aria-valuetext", years(m.t));
  }

  function choosePick(key: string): void {
    const source = SOURCES.find((s) => s.key === key) ?? SOURCES[2];
    for (const b of choose.querySelectorAll("[data-stretch]"))
      b.setAttribute("aria-pressed", String((b as HTMLElement).dataset.stretch === source.key));
    moments = trip(source.z);
    slider.max = String(moments.length - 1);
    slider.value = "0";
    const top = turning(moments);
    const first = moments[0];
    note.textContent =
      top.photon > first.photon * 1.01
        ? tr(
            `Rommet vokste fortere enn lyset kom fram, så fotonet ble båret bort fra oss til det var ${shortLightYears(top.photon * 1e9)} unna, ${years(top.t)} etter Big Bang. Først da begynte det å vinne. Alt lys fra lenger ute enn z ≈ 1,6 snudde på samme sted.`,
            `Space grew faster than the light made headway, so the photon was carried away from us until it was ${shortLightYears(top.photon * 1e9)} off, ${years(top.t)} after the Big Bang. Only then did it start to gain. All light from beyond z ≈ 1.6 turned at the same place.`,
          )
        : tr(
            "Så nær at lyset vinner over utvidelsen hele veien og bare kommer nærmere.",
            "So near that the light beats the expansion all the way and only comes closer.",
          );
    draw();
  }

  function stop(): void {
    cancelAnimationFrame(playing);
    playing = 0;
    play.textContent = tr("Spill av", "Play");
  }
  play.addEventListener("click", () => {
    if (playing) return stop();
    if (PREFERS_STILL) {
      slider.value = slider.max;
      draw();
      return;
    }
    if (Number(slider.value) >= Number(slider.max)) slider.value = "0";
    play.textContent = tr("Stopp", "Stop");
    const from = performance.now() - (Number(slider.value) / Number(slider.max)) * 8000;
    const step = () => {
      const share = Math.min(1, (performance.now() - from) / 8000);
      slider.value = String(Math.round(share * Number(slider.max)));
      draw();
      if (share < 1) playing = requestAnimationFrame(step);
      else stop();
    };
    playing = requestAnimationFrame(step);
  });
  slider.addEventListener("input", () => {
    if (playing) stop();
    draw();
  });
  choose.innerHTML = SOURCES.map(
    (s) =>
      `<button type="button" data-stretch="${s.key}" aria-pressed="false">${pick(s.name)}</button>`,
  ).join("");
  choose.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-stretch]");
    if (button?.dataset.stretch) {
      stop();
      choosePick(button.dataset.stretch);
    }
  });
  choosePick("gnz11");
}
