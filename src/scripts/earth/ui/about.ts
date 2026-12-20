/* The dates on the page: when the orbital data and the picture of the Earth are from. */

import { tr, LOCALE } from "../../shared/language.ts";
import { $, nf } from "../format.ts";
import type { EarthMeta } from "../data.ts";

export function showDates(meta: EarthMeta) {
  fetch("data/earth/yesterday.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      if (j)
        $("#earth-date").textContent =
          ` · ${tr("Jorda fra", "The Earth from")} ${new Date(`${j.date}T12:00:00Z`).toLocaleDateString(LOCALE, { day: "numeric", month: "short" })} (${j.satellite})`;
    })
    .catch(() => {});
  const fetched = new Date(meta.fetched);
  $("#data-date").textContent = fetched.toLocaleString(LOCALE, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  // The data is refreshed twice a day. If it is days old, the refresh has stopped, and the
  // positions drift: say so instead of showing them as if they were exact.
  const ageDays = (Date.now() - fetched.getTime()) / 86400000;
  if (ageDays >= 3) {
    const old = $("#data-old");
    old.hidden = false;
    old.textContent = tr(
      `Banedataene er ${Math.floor(ageDays)} dager gamle, så posisjonene kan være merkbart feil.`,
      `The orbital data is ${Math.floor(ageDays)} days old, so the positions may be noticeably off.`,
    );
  }
  $("#about-date").textContent = fetched.toLocaleString(LOCALE, {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  $("#about-count").textContent = nf.format(meta.count);
  $("#about-active").textContent = nf.format(meta.active);
}
