/* ORBIT level 3: who has heard us? The radio bubble: television strong enough to get out through
   the ionosphere is usually dated to the Berlin Olympics in August 1936, and has gone out at the
   speed of light since. And the messages sent on purpose to other stars (Wikipedia's list of
   interstellar radio messages), each to the star in the data within 2 arcminutes and at about
   the distance given; where there is none (Messier 13, TZ Arietis), at the distance given. */

import { type Label, type Labeller, escapeHtml, fmt, getJson } from "../shared/explorer.ts";
import { EN, tr } from "../shared/language.ts";
import { LY_PER_PC, type StarColumns } from "./catalogue.ts";
import type { MessageFile } from "./data.ts";
import { galacticDirection } from "./sky.ts";
import { LIGHT_YEARS, PLANETS } from "./words.ts";

/** When television first got out. */
export const TELEVISION = 1936.58;

export interface Message {
  name: string;
  target: string;
  wiki: string;
  /** The year sent, and the time as a decimal year. */
  sent: number;
  year: number;
  /** The star it is sent to, or -1 with the place it is sent to (galactic parsecs). */
  star: number;
  fixed: number[] | null;
}

const yearOf = (y: number) => (y > 9999 ? fmt.format(Math.floor(y)) : String(Math.floor(y)));
export const bubbleRadius = (year: number) => Math.max(0, (year - TELEVISION) / LY_PER_PC);

export class Radio {
  readonly messages: Message[];
  /** A label on each star a message is sent to, and on the bubble's edge. */
  readonly labels: Map<number, Label>;
  readonly bubble: Label;
  private shownYear = NaN;
  private readonly starAt: (i: number, out?: number[]) => number[];

  private constructor(
    messages: Message[],
    labeller: Labeller,
    starAt: (i: number, out?: number[]) => number[],
  ) {
    this.messages = messages;
    this.starAt = starAt;
    this.labels = new Map();
    for (const m of messages) {
      if (m.star < 0 || this.labels.has(m.star)) continue;
      const el = labeller.make(m.target, "radio");
      el.hidden = true;
      this.labels.set(m.star, { el });
    }
    this.bubble = { el: labeller.make("", "bubble") };
    this.bubble.el.hidden = true;
  }

  static async load(
    S: StarColumns,
    labeller: Labeller,
    starAt: (i: number, out?: number[]) => number[],
  ): Promise<Radio> {
    const file = await getJson<MessageFile>("stars/messages");
    const near = Math.cos((2 / 60) * (Math.PI / 180));
    const p = S.position;
    const messages = file.messages.map((m): Message => {
      const g = galacticDirection(m.ra, m.dec);
      const [y, month = 1, day = 1] = m.sent.split("-").map(Number);
      let best = -1;
      let closest = near;
      for (let i = 0; i < S.n; i++) {
        const dot = (p[i * 3] * g[0] + p[i * 3 + 1] * g[1] + p[i * 3 + 2] * g[2]) / S.distance[i];
        if (dot > closest) [closest, best] = [dot, i];
      }
      if (best >= 0 && Math.abs((S.distance[best] * LY_PER_PC) / m.lightYears - 1) > 0.25)
        best = -1;
      return {
        name: (EN && m.nameEn) || m.name,
        target: (EN && m.targetEn) || m.target,
        wiki: m.wiki,
        sent: y,
        year: y + (month - 1) / 12 + (day - 1) / 365.25,
        star: best,
        fixed: best < 0 ? g.map((x) => (x * m.lightYears) / LY_PER_PC) : null,
      };
    });
    return new Radio(messages, labeller, starAt);
  }

  targetAt(m: Message, out = [0, 0, 0]): number[] {
    if (m.star >= 0 || !m.fixed) return this.starAt(m.star, out);
    out.splice(0, 3, ...m.fixed);
    return out;
  }

  arrival(m: Message): number {
    return m.year + Math.hypot(...this.targetAt(m)) * LY_PER_PC;
  }

  status(m: Message, year: number): string {
    const a = this.arrival(m);
    if (year < m.year) return tr(`sendes ${m.sent}`, `to be sent in ${m.sent}`);
    return a <= year
      ? tr(`kom fram ${yearOf(a)}`, `arrived ${yearOf(a)}`)
      : tr(`kommer fram ${yearOf(a)}`, `arrives ${yearOf(a)}`);
  }

  /** For each message, where its front is (null when it has arrived) and where it goes. */
  beams(year: number): [number[] | null, number[]][] {
    return this.messages.map((m) => {
      const to = this.targetAt(m);
      const d = Math.hypot(...to);
      const t = Math.max(0, (year - m.year) / LY_PER_PC);
      return [t >= d ? null : to.map((x) => (x * t) / d), to];
    });
  }

  /** The bubble's edge and the stars messages are sent to; not the star selected. */
  putLabels(labeller: Labeller, year: number, selected: number): void {
    const r = bubbleRadius(year);
    if (r > 0) {
      this.bubble.el.textContent = `${tr("Radioboblen", "The radio bubble")} · ${fmt.format(Math.round(r * LY_PER_PC))} ${LIGHT_YEARS}`;
      labeller.put(this.bubble, [0, 0, r], true);
    }
    for (const [i, label] of this.labels) {
      if (i !== selected) {
        const [x, y, z] = this.starAt(i);
        labeller.put(label, [x, y, z]);
      }
    }
  }

  get allLabels(): Label[] {
    return [this.bubble, ...this.labels.values()];
  }

  /** The panel's text. */
  static panel(): string {
    return `<div class="kicker">${tr("Hvem har hørt oss?", "Who has heard us?")}</div><h2 id="radio-h"></h2>
      <div class="live" id="live">${[tr("Boblen", "The bubble"), tr("Stjerner inni", "Stars inside"), tr("Planetsystemer", "Planetary systems")].map((c) => `<div><span>${c}</span><b>–</b></div>`).join("")}</div>
      <p class="muted">${tr(
        "Fjernsyn sterkt nok til å slippe ut gjennom ionosfæren regnes ofte fra OL i Berlin i august 1936. Siden har fjernsyn, radio og radar lekket ut med lysets fart, og boblen vokser med ett lysår i året. Men lekkasjen svekkes med kvadratet av avstanden: med mottakere som våre egne ville den druknet i støy lenge før kanten av boblen.",
        "Television strong enough to get out through the ionosphere is usually dated to the Berlin Olympics in August 1936. Since then television, radio and radar have leaked out at the speed of light, and the bubble grows by a light year every year. But the leak weakens with the square of the distance: with receivers like our own it would drown in noise long before the edge of the bubble.",
      )}</p>
      <p class="muted">${tr("De rettede meldingene er mye sterkere i én retning. Den lyse delen av strekene er så langt de har kommet. Spol tiden for å se dem reise.", "The messages sent on purpose are much stronger in one direction. The bright part of each line is how far it has come. Run time to watch them travel.")}</p>
      <div class="kicker spaced">${tr("Meldinger sendt mot stjerner", "Messages sent to stars")}</div>
      <ul class="list stack" id="radio-list"></ul>
      <p class="note">${tr("Meldingene: Wikipedia, «List of interstellar radio messages». Avstandene er fra stjernekartet; Messier 13 og TZ Arietis er ikke med i det og har avstanden fra Wikipedia.", "The messages: Wikipedia, “List of interstellar radio messages”. The distances are from the star map; Messier 13 and TZ Arietis are not in it and have the distance from Wikipedia.")}</p>`;
  }

  /** The panel's live numbers, and the list of messages once a year (or now, with all). */
  showLive(
    year: number,
    counts: { stars: number; systems: number; planets: number },
    all = false,
  ): void {
    const heading = document.querySelector("#radio-h");
    const live = document.querySelector("#live");
    if (!heading || !live) return;
    const r = bubbleRadius(year);
    const size = `${fmt.format(Math.round(r * LY_PER_PC))} ${LIGHT_YEARS}`;
    heading.textContent =
      year < TELEVISION
        ? tr("Ingen fjernsyn ennå", "No television yet")
        : `${tr("Radioboblen er", "The radio bubble is")} ${size}`;
    const cells = [
      [tr("Boblen", "The bubble"), size],
      [
        tr("Stjerner inni", "Stars inside"),
        r > 100 ? `${tr("alle", "all")} ${fmt.format(counts.stars)}` : fmt.format(counts.stars),
      ],
      [
        tr("Planetsystemer", "Planetary systems"),
        `${fmt.format(counts.systems)} <span class="muted">${fmt.format(counts.planets)} ${PLANETS}</span>`,
      ],
    ];
    live.innerHTML = cells.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
    if (!all && Math.floor(year) === this.shownYear) return;
    this.shownYear = Math.floor(year);
    const list = document.querySelector("#radio-list");
    if (!list) return;
    list.innerHTML = [...this.messages]
      .sort((a, b) => this.arrival(a) - this.arrival(b))
      .map(
        (m) =>
          `<li><button type="button" ${m.star >= 0 ? `data-pick="star:${m.star}"` : "disabled"}><span>${escapeHtml(m.target)}</span><small>${escapeHtml(m.name)}, ${m.sent} · ${this.status(m, year)}</small></button></li>`,
      )
      .join("");
  }
}
