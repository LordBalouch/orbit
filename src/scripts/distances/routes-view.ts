/* ORBIT, theme: the distance ladder, the tab «Other routes»: what each method gives for the
   expansion rate, on one line with Planck and the ladder, and a card for each with its picture. */

import { EN, tr } from "../shared/language.ts";
import type { Bilingual } from "../shared/pages.ts";
import { H0_LADDER, H0_PLANCK } from "./ladder.ts";
import { ROUTES } from "./routes.ts";
import type { RungPicture } from "./pictures.ts";
import { fmt1, shortLightYears } from "./format.ts";

const pick = (words: Bilingual) => words[EN ? 1 : 0];
const LOW = 58;
const HIGH = 86;
const at = (h0: number) => `${(100 * (Math.min(HIGH, Math.max(LOW, h0)) - LOW)) / (HIGH - LOW)}%`;

function row(name: string, value: number, below: number, above: number, kind: string): string {
  const width = (100 * (below + above)) / (HIGH - LOW);
  return `<li class="${kind}"><span>${name}</span><div class="routes-track"><i style="left:${at(value - below)};width:${width}%"></i><b style="left:${at(value)}"></b></div><em>${fmt1.format(value)}</em></li>`;
}

export function setupRoutes(openPicture: (p: RungPicture) => void): void {
  const chart = document.querySelector("#routes-h0");
  const grid = document.querySelector("#routes-grid");
  if (!chart || !grid) return;
  const rows = [
    row(
      tr("Planck: bakgrunnsstrålingen", "Planck: the background radiation"),
      H0_PLANCK[0],
      H0_PLANCK[1],
      H0_PLANCK[1],
      "r-early",
    ),
    row(
      tr("Stigen: cefeider og supernovaer", "The ladder: Cepheids and supernovae"),
      H0_LADDER[0],
      H0_LADDER[1],
      H0_LADDER[1],
      "r-ladder",
    ),
    ...ROUTES.map((r) => row(pick(r.name), r.h0[0], r.h0[1], r.h0[2], "r-route")),
  ];
  const ticks = [60, 65, 70, 75, 80, 85]
    .map((v) => `<span style="left:${at(v)}">${v}</span>`)
    .join("");
  chart.innerHTML = `<ul>${rows.join("")}</ul><div class="routes-axis">${ticks}</div>`;
  grid.innerHTML = ROUTES.map(
    (r, k) => `<article class="routes-card">
      <button type="button" class="lad-pic" data-route="${k}" aria-label="${pick(r.picture.caption)} ${tr("Åpne bildet stort, med kreditering.", "Open the picture large, with credit.")}"><img alt="" src="${new URL(`img/${r.picture.file}`, document.baseURI).href}" loading="lazy"></button>
      <h3>${pick(r.name)}</h3>
      <div class="sz-size mono">${shortLightYears(r.near)} – ${shortLightYears(r.far)} · ${r.onLadder ? tr("står på stigen", "stands on the ladder") : tr("uten stigen", "without the ladder")}</div>
      <p>${pick(r.text)}</p>
      <p class="mono routes-value">${fmt1.format(r.h0[0])} km/s per Mpc <span class="muted">(${r.h0[3]})</span></p>
    </article>`,
  ).join("");
  grid.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-route]");
    if (button) openPicture(ROUTES[Number(button.dataset.route)].picture);
  });
}
