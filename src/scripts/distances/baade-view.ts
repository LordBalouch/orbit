/* ORBIT, theme: the distance ladder, «Baade's button» in the tab «History». One button that
   makes the Cepheids 1.5 magnitudes brighter, and three bars that change with it: the distance
   to Andromeda, the age of the universe and the age of the Earth as it was known in 1952. */

import { tr } from "../shared/language.ts";
import { BEFORE, BRIGHTER, TODAY, baadeFactor, hubbleAgeGyr } from "./baade.ts";
import { fmt, fmt0, fmt1, shortLightYears } from "./format.ts";

function bar(name: string, value: string, share: number, mark: number, markName: string): string {
  const tick = markName ? `<b style="left:${mark * 100}%"></b>` : "";
  return `<li><span><b>${name}</b>${markName ? ` <span class="mono">| ${markName}</span>` : ""}</span><div class="ped-track" aria-hidden="true"><i style="width:${Math.min(1, share) * 100}%"></i>${tick}</div><em class="mono">${value}</em></li>`;
}

export function setupBaade(): void {
  const button = document.querySelector<HTMLButtonElement>("#baade-press");
  const rows = document.querySelector("#baade-rows");
  const out = document.querySelector("#baade-out");
  if (!button || !rows || !out) return;
  let after = false;

  function show(): void {
    const factor = after ? baadeFactor() : 1;
    const andromeda = BEFORE.andromedaLy * factor;
    const h0 = BEFORE.h0 / factor;
    const age = hubbleAgeGyr(h0);
    button?.setAttribute("aria-pressed", String(after));
    if (rows)
      rows.innerHTML = [
        bar(
          tr("Avstanden til Andromeda", "The distance to Andromeda"),
          shortLightYears(andromeda),
          andromeda / 2.6e6,
          TODAY.andromedaLy / 2.6e6,
          tr("strek: i dag", "line: today"),
        ),
        bar(
          tr("Universets alder (1 / H0)", "The age of the universe (1 / H0)"),
          tr(`${fmt1.format(age)} mrd. år`, `${fmt1.format(age)} billion years`),
          age / 14,
          BEFORE.earthGyr / 14,
          tr("strek: Jorda", "line: the Earth"),
        ),
        bar(
          tr("Jordas alder, kjent i 1952", "The Earth's age, as known in 1952"),
          tr(
            `${fmt1.format(BEFORE.earthGyr)} mrd. år`,
            `${fmt1.format(BEFORE.earthGyr)} billion years`,
          ),
          BEFORE.earthGyr / 14,
          BEFORE.earthGyr / 14,
          "",
        ),
      ].join("");
    if (out)
      out.innerHTML = after
        ? tr(
            `Cefeidene er ${fmt.format(10 ** (0.4 * BRIGHTER))} ganger lysere enn man trodde, så alt utenfor Melkeveien er ${fmt.format(factor)} ganger lenger unna. Hubble-konstanten faller til ${fmt0.format(h0)}, og universet blir ${fmt1.format(age)} milliarder år: endelig eldre enn Jorda. <span class="muted">I dag: Andromeda ${shortLightYears(TODAY.andromedaLy)}, universet ${fmt1.format(TODAY.ageGyr)} og Jorda ${fmt.format(TODAY.earthGyr)} milliarder år.</span>`,
            `The Cepheids are ${fmt.format(10 ** (0.4 * BRIGHTER))} times brighter than thought, so everything beyond the Milky Way is ${fmt.format(factor)} times further away. The Hubble constant falls to ${fmt0.format(h0)}, and the universe becomes ${fmt1.format(age)} billion years old: older than the Earth at last. <span class="muted">Today: Andromeda ${shortLightYears(TODAY.andromedaLy)}, the universe ${fmt1.format(TODAY.ageGyr)} and the Earth ${fmt.format(TODAY.earthGyr)} billion years.</span>`,
          )
        : tr(
            `Før 1952: Hubble-konstanten er ${fmt0.format(h0)} km/s per Mpc, og universet blir bare ${fmt1.format(age)} milliarder år gammelt, yngre enn steinene på Jorda. Noe var galt.`,
            `Before 1952: the Hubble constant is ${fmt0.format(h0)} km/s per Mpc, and the universe comes out only ${fmt1.format(age)} billion years old, younger than the rocks on the Earth. Something was wrong.`,
          );
  }
  button.addEventListener("click", () => {
    after = !after;
    show();
  });
  show();
}
