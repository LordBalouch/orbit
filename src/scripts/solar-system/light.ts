/* ORBIT, level 2: follow a beam of light. Light leaves the Sun at 299,792 km a second and still
   takes 8 minutes 20 seconds to reach us, over four hours to reach Neptune. Played at its true
   speed, or a thousand times faster, a ring of light spreads from the Sun and the planets tick
   off as it passes them. */

import { LOCALE, tr } from "../shared/language.ts";

/** Seconds light takes to cross one AU. */
export const AU_LIGHT_S = 499.004784;

const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** A light time in words: "8 min 19 s", "4 t 10 min". */
export function lightWords(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  if (h) return tr(`${h} t ${m} min`, `${h} h ${m} min`);
  if (m) return `${m} min ${sec} s`;
  return `${nf0.format(sec)} s`;
}

export interface Beam {
  /** Light seconds since it left the Sun. */
  t: number;
  /** How many times faster than light it is played. */
  speed: number;
}

/** The section «Følg en lysstråle»: each planet with how long light takes to reach it now,
    ticked off once the beam has passed. `beam` is null when none is under way. */
export function lightHtml(rows: readonly { name: string; r: number }[], beam: Beam | null): string {
  const list = rows
    .map((p) => {
      const s = p.r * AU_LIGHT_S;
      const past = beam !== null && beam.t >= s;
      return `<li class="${past ? "lit" : ""}"><span>${past ? "✓ " : ""}${p.name}</span><small>${lightWords(s)}</small></li>`;
    })
    .join("");
  const clock = beam
    ? `<p class="finds-year"><b>${lightWords(beam.t)}</b> · ${nf1.format(beam.t / AU_LIGHT_S)} AU${beam.speed > 1 ? ` · ${tr(`${nf0.format(beam.speed)} ganger fortere enn lyset`, `${nf0.format(beam.speed)} times faster than light`)}` : ""}</p>`
    : "";
  const button = (speed: number, no: string, en: string) =>
    `<button type="button" class="btn" data-act="beam" data-speed="${speed}" aria-pressed="${beam?.speed === speed}">${tr(no, en)}</button>`;
  return `<div class="kicker" style="margin-top:16px">${tr("Følg en lysstråle", "Follow a beam of light")}</div>
    <p>${tr(
      "Lyset går 300 000 km i sekundet, men solsystemet er stort. Sollyset som treffer deg nå, dro fra sola for over åtte minutter siden. Send ut en lysring fra sola og se når den når hver planet.",
      "Light goes 300,000 km a second, but the solar system is big. The sunlight that falls on you now left the Sun over eight minutes ago. Send a ring of light out from the Sun and see when it reaches each planet.",
    )}</p>
    ${clock}
    <ul class="list light">${list}</ul>
    <div class="stand-row">${button(1, "I lysets fart", "At light speed")}${button(1000, "1000 ganger fortere", "1000 times faster")}</div>`;
}
