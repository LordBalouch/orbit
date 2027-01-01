/* ORBIT, theme: the distance ladder, the tab «The pedigree»: a button for each thing in the sky,
   and the steps its distance stands on, from the ground up, with the error after each step on a
   logarithmic bar. */

import { EN, tr } from "../shared/language.ts";
import type { Bilingual } from "../shared/pages.ts";
import { LIGHT_YEAR_KM, RUNGS, type RungKey } from "./ladder.ts";
import { RUNG_TEXT } from "./rung-text.ts";
import { STEP_COLORS, STEP_NAMES, TARGETS, carried, weakest } from "./pedigree.ts";
import { fmt, shortLightYears } from "./format.ts";

const pick = (words: Bilingual) => words[EN ? 1 : 0];
/** The bars run from one part in 10¹² to 10 %. */
const LOW = -12;
const HIGH = -1;
const at = (error: number) =>
  `${(100 * (Math.min(HIGH, Math.max(LOW, Math.log10(error))) - LOW)) / (HIGH - LOW)}%`;
const isRung = (key: string): key is RungKey => RUNGS.some((r) => r.key === key);

function stepName(key: string): string {
  if (isRung(key)) return pick(RUNG_TEXT[key].name);
  return pick(STEP_NAMES[key as keyof typeof STEP_NAMES]);
}
function stepColor(key: string): string {
  return isRung(key)
    ? (RUNGS.find((r) => r.key === key)?.color ?? "#fff")
    : STEP_COLORS[key as keyof typeof STEP_COLORS];
}

/** An error as a share when it is large, and as a length when it is tiny. */
function errorText(error: number, ly: number): string {
  if (error >= 1e-4) return `${fmt.format(error * 100)} %`;
  const km = error * ly * LIGHT_YEAR_KM;
  if (km < 1e-3) return `${fmt.format(km * 1e6)} mm`;
  if (km < 1) return `${fmt.format(km * 1000)} m`;
  if (km < 1e8) return `${fmt.format(km)} km`;
  return shortLightYears(km / LIGHT_YEAR_KM);
}

export function setupPedigree(openRung: (key: RungKey) => void): void {
  const choose = document.querySelector("#ped-pick");
  const out = document.querySelector("#ped-out");
  const list = document.querySelector("#ped-steps");
  const fact = document.querySelector("#ped-fact");
  if (!choose || !out || !list || !fact) return;
  const marks: [number, string][] = [
    [1e-9, tr("milliarddel", "billionth")],
    [1e-6, tr("milliondel", "millionth")],
    [1e-3, tr("promille", "per mille")],
    [1e-2, "1 %"],
  ];
  const ticks = marks.map(([e]) => `<b style="left:${at(e)}"></b>`).join("");
  const scale = `<li class="ped-scale" aria-hidden="true"><div>${marks
    .map(([e, name]) => `<em style="left:${at(e)}">${name}</em>`)
    .join("")}</div></li>`;

  function show(key: string): void {
    const target = TARGETS.find((t) => t.key === key) ?? TARGETS[0];
    for (const b of choose?.querySelectorAll("[data-ped]") ?? [])
      b.setAttribute("aria-pressed", String((b as HTMLElement).dataset.ped === target.key));
    const after = carried(target.steps);
    const total = after[after.length - 1];
    const count = target.steps.length;
    if (out)
      out.innerHTML = `<b>${pick(target.name)}</b>: <span class="mono">${shortLightYears(target.ly)} ± ${errorText(total, target.ly)}</span><br>${
        count === 1
          ? tr("Står på ett eneste trinn.", "Stands on a single step.")
          : tr(
              `Står på ${count} trinn. Mest usikkert: ${stepName(weakest(target.steps).on).toLowerCase()}.`,
              `Stands on ${count} steps. Least certain: ${stepName(weakest(target.steps).on).toLowerCase()}.`,
            )
      }`;
    if (fact) fact.textContent = pick(target.fact);
    if (!list) return;
    list.innerHTML =
      scale +
      target.steps
        .map((s, k) => {
          const link = isRung(s.on)
            ? `<button type="button" class="btn ped-go" data-rung="${s.on}">${tr("Se trinnet", "See the rung")}</button>`
            : "";
          return `<li style="--c:${stepColor(s.on)}"><div class="ped-head"><span class="ped-chip" aria-hidden="true"></span><b>${k + 1}. ${stepName(s.on)}</b>${link}</div><p>${pick(s.what)}</p><div class="ped-track" aria-hidden="true">${ticks}<i style="width:${at(after[k])}"></i></div><em class="mono">${tr("eget", "own")} ± ${errorText(s.error, target.ly)} · ${tr("samlet", "total")} ± ${errorText(after[k], target.ly)}</em></li>`;
        })
        .join("");
  }

  choose.innerHTML = TARGETS.map(
    (t) =>
      `<button type="button" data-ped="${t.key}" aria-pressed="false">${pick(t.name)}</button>`,
  ).join("");
  choose.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-ped]");
    if (button?.dataset.ped) show(button.dataset.ped);
  });
  list.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-rung]");
    if (button?.dataset.rung && isRung(button.dataset.rung)) openRung(button.dataset.rung);
  });
  show("andromeda");
}
