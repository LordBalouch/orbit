/* Debris: the three events that filled the orbits with pieces. */

import { tr } from "../../shared/language.ts";
import { esc, nf, longDate } from "../format.ts";
import { EVENTS, EVENT_WORDS, EVENT_COLORS } from "../words.ts";
import type { App } from "../app.ts";

export function createDebris(app: App) {
  const { state, meta, panel } = app;
  function eventsPanel() {
    panel.hidden = false;
    panel.innerHTML = `<div class="kicker">${tr("Rusk i bane", "Debris in orbit")}</div><h2>${tr("Tre hendelser som fylte banene med rusk", "Three events that filled the orbits with debris")}</h2>
      <p class="muted">${tr("Bitene vises i fargen til hendelsen. Aktive satellitter er dempet. Klikk en hendelse for å vise bare den.", "The pieces show in the colour of their event. Active satellites are dimmed. Click an event to show only that one.")}</p>
      ${EVENTS.map((k) => {
        const e = meta.events[k],
          words = EVENT_WORDS[k];
        return `<button type="button" class="event${state.event === k ? " on" : ""}" data-event="${k}">
          <span class="ev-head"><i style="background:${EVENT_COLORS[k]}"></i>${esc(words.name)}<time>${longDate(e.date)}</time></span>
          <span class="ev-text">${esc(words.text)}</span>
          <span class="ev-stats"><span><b>${nf.format(e.inCatalogue)}</b> ${tr("i katalogen", "in the catalogue")}</span><span><b>${nf.format(e.inOrbit)}</b> ${tr("fortsatt i bane", "still in orbit")}</span><span><b>${nf.format(e.shown)}</b> ${tr("med banedata her", "with orbital data here")}</span></span>
        </button>`;
      }).join("")}
      <p class="note">${tr("«I katalogen» er alle bitene som er sporet fra hendelsen. «Med banedata her» er dem CelesTrak publiserer ferske banedata for nå, og det er dem kloden viser. Noen biter som fortsatt regnes som i bane, mangler det. Små biter under omtrent 10 cm spores ikke og er ikke med.", "«In the catalogue» is every piece tracked from the event. «With orbital data here» is those CelesTrak publishes fresh orbital data for now, and those are what the globe shows. Some pieces still counted as in orbit lack it. Small pieces under about 10 cm are not tracked and are not included.")}</p>`;
  }
  return { panel: eventsPanel };
}
