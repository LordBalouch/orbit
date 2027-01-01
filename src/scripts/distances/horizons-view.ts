/* ORBIT, theme: the distance ladder, «The horizons» in the tab «How far?». The three limits as
   rings to scale round us, a dot for each far thing, and what each limit means for the one you
   pick. */

import { EN, tr } from "../shared/language.ts";
import type { Bilingual } from "../shared/pages.ts";
import { EVENT_HORIZON, FAR_THINGS, HUBBLE_SPHERE, SEEN, speedNow } from "./horizons.ts";
import { fmt, shortLightYears } from "./format.ts";

const pick = (words: Bilingual) => words[EN ? 1 : 0];
const R = 190;
const scale = (gly: number) => (gly / SEEN) * R;

const ring = (gly: number, cls: string, label: string, dy: number) =>
  `<circle class="${cls}" r="${scale(gly)}"/><text class="hor-name" x="0" y="${-scale(gly) + dy}" text-anchor="middle">${label}</text>`;

export function setupHorizons(): void {
  const choose = document.querySelector("#hor-pick");
  const svg = document.querySelector("#hor-svg");
  const out = document.querySelector("#hor-out");
  if (!choose || !svg || !out) return;
  const rings =
    ring(SEEN, "hor-seen", tr("det vi kan se", "what we can see"), 14) +
    ring(EVENT_HORIZON, "hor-event", tr("hendelseshorisonten", "the event horizon"), -5) +
    ring(
      HUBBLE_SPHERE,
      "hor-hubble",
      tr("Hubble-sfæren", "the Hubble sphere"),
      2 * scale(HUBBLE_SPHERE) + (scale(EVENT_HORIZON) - scale(HUBBLE_SPHERE)) + 14,
    ) +
    `<circle class="hor-us" r="3"/>`;

  function show(key: string): void {
    const it = FAR_THINGS.find((f) => f.key === key) ?? FAR_THINGS[4];
    for (const b of choose?.querySelectorAll("[data-hor]") ?? [])
      b.setAttribute("aria-pressed", String((b as HTMLElement).dataset.hor === it.key));
    const dots = FAR_THINGS.map((f, k) => {
      const angle = -0.5 + k * 0.62;
      const r = scale(f.gly);
      const on = f.key === it.key;
      return `<circle class="hor-dot${on ? " on" : ""}" r="${on ? 6 : 4}" cx="${(r * Math.cos(angle)).toFixed(1)}" cy="${(r * Math.sin(angle)).toFixed(1)}"/>`;
    }).join("");
    if (svg) svg.innerHTML = rings + dots;
    const v = speedNow(it.gly);
    const speed =
      v < 0.001
        ? tr(
            "Den fjerner seg ikke i det hele tatt: tyngden holder den.",
            "It does not move away at all: gravity holds it.",
          )
        : v < 1
          ? tr(
              `Den fjerner seg med ${fmt.format(v * 100)} % av lysfarten.`,
              `It moves away at ${fmt.format(v * 100)} % of the speed of light.`,
            )
          : tr(
              `Den fjerner seg ${fmt.format(v)} ganger fortere enn lyset.`,
              `It moves away ${fmt.format(v)} times faster than light.`,
            );
    const reach =
      it.gly < EVENT_HORIZON
        ? tr("Lys vi sender i dag, kommer fram en gang.", "Light we send today gets there one day.")
        : tr("Lys vi sender i dag, kommer aldri fram.", "Light we send today never gets there.");
    if (out)
      out.innerHTML = `<b>${pick(it.name)}</b>: ${shortLightYears(it.gly * 1e9)} ${tr("unna nå", "away now")}. ${speed} ${reach}`;
  }

  choose.innerHTML = FAR_THINGS.map(
    (f) =>
      `<button type="button" data-hor="${f.key}" aria-pressed="false">${pick(f.name)}</button>`,
  ).join("");
  choose.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-hor]");
    if (button?.dataset.hor) show(button.dataset.hor);
  });
  show("z16");
}
