/* ORBIT, theme: theories. «Hvor lenge ventet de på bevis?»: when each idea was put forward, and
   when (if ever) a measurement showed it was right. A timeline from 1910 to today, with the same
   list as a table for anyone who does not see the drawing. */

import { tr } from "../shared/language.ts";
import { drawDot, drawLabel, polyline } from "./plot.ts";
import type { TheoryCard } from "./cards.ts";

interface Idea {
  name: string;
  proposed: number;
  by: string;
  /** The year it was confirmed, or null while we still wait. */
  confirmed: number | null;
  how: string;
}

export const IDEAS: readonly Idea[] = [
  {
    name: tr("Generell relativitet", "General relativity"),
    proposed: 1915,
    by: "Einstein",
    confirmed: 1919,
    how: tr("lys bøyd rundt Sola", "light bent round the Sun"),
  },
  {
    name: tr("Tyngdebølger", "Gravitational waves"),
    proposed: 1916,
    by: "Einstein",
    confirmed: 2015,
    how: "LIGO",
  },
  {
    name: tr("Svarte hull", "Black holes"),
    proposed: 1916,
    by: "Schwarzschild",
    confirmed: 1971,
    how: "Cygnus X-1",
  },
  {
    name: tr("Mørk energi (Λ)", "Dark energy (Λ)"),
    proposed: 1917,
    by: "Einstein",
    confirmed: 1998,
    how: tr("fjerne supernovaer", "distant supernovae"),
  },
  {
    name: tr("Big Bang", "The Big Bang"),
    proposed: 1927,
    by: "Lemaître",
    confirmed: 1965,
    how: tr("bakgrunnsstrålingen", "the background radiation"),
  },
  {
    name: tr("Antimaterie", "Antimatter"),
    proposed: 1928,
    by: "Dirac",
    confirmed: 1932,
    how: tr("positronet", "the positron"),
  },
  {
    name: tr("Nøytrinoet", "The neutrino"),
    proposed: 1930,
    by: "Pauli",
    confirmed: 1956,
    how: tr("ved en atomreaktor", "at a nuclear reactor"),
  },
  {
    name: tr("Mørk materie", "Dark matter"),
    proposed: 1933,
    by: "Zwicky",
    confirmed: null,
    how: tr("partikkelen ikke funnet", "particle not found"),
  },
  {
    name: tr("Nøytronstjerner", "Neutron stars"),
    proposed: 1934,
    by: tr("Baade og Zwicky", "Baade and Zwicky"),
    confirmed: 1967,
    how: tr("pulsarer", "pulsars"),
  },
  {
    name: tr("Ormehull", "Wormholes"),
    proposed: 1935,
    by: tr("Einstein og Rosen", "Einstein and Rosen"),
    confirmed: null,
    how: tr("aldri sett", "never seen"),
  },
  {
    name: tr("Mange verdener", "Many worlds"),
    proposed: 1957,
    by: "Everett",
    confirmed: null,
    how: tr("kanskje aldri testbart", "perhaps never testable"),
  },
  {
    name: "Higgs",
    proposed: 1964,
    by: tr("Higgs m.fl.", "Higgs et al."),
    confirmed: 2012,
    how: "LHC",
  },
  {
    name: tr("Hawking-stråling", "Hawking radiation"),
    proposed: 1974,
    by: "Hawking",
    confirmed: null,
    how: tr("for svak til å måles", "too faint to measure"),
  },
  {
    name: tr("Inflasjon", "Inflation"),
    proposed: 1980,
    by: "Guth",
    confirmed: null,
    how: tr("B-moder ikke funnet", "B-modes not found"),
  },
];

const FROM = 1910;
const NOW = new Date().getFullYear();

/** How many years it took, or has taken so far. */
export const waited = (idea: Idea): number => (idea.confirmed ?? NOW) - idea.proposed;

/** The idea that waited longest before it was confirmed. */
export function longestConfirmed(): Idea {
  return IDEAS.filter((i) => i.confirmed !== null).reduce((a, b) =>
    waited(b) > waited(a) ? b : a,
  );
}

function controls(): string {
  const rows = IDEAS.map(
    (i) =>
      `<tr><td>${i.name}</td><td>${i.proposed} (${i.by}) → ${i.confirmed === null ? tr(`venter ennå, ${waited(i)} år`, `still waiting, ${waited(i)} years`) : `${i.confirmed}, ${i.how}: ${tr(`${waited(i)} år`, `${waited(i)} years`)}`}</td></tr>`,
  ).join("");
  return `<details class="th-more"><summary>${tr("Vis som tabell", "Show as a table")}</summary><table class="travel">${rows}</table></details>`;
}

function draw(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  const left = w * 0.3;
  const right = w - 16;
  const top = 18;
  const bottom = h - 46;
  const row = (bottom - top) / IDEAS.length;
  const X = (year: number) => left + ((year - FROM) / (NOW - FROM)) * (right - left);
  for (const year of [1920, 1950, 1980, 2010]) {
    polyline(
      ctx,
      [
        [X(year), top - 6],
        [X(year), bottom],
      ],
      "rgba(148,163,184,0.15)",
      1,
    );
    drawLabel(ctx, X(year), h - 30, String(year), "#94a3b8", "center");
  }
  // The waiting lines grow in, then stay.
  const shown = Math.min(1, t / 4);
  IDEAS.forEach((idea, k) => {
    const y = top + (k + 0.5) * row;
    const end = idea.confirmed ?? NOW;
    const until = idea.proposed + (end - idea.proposed) * shown;
    const confirmed = idea.confirmed !== null;
    drawLabel(ctx, left - 10, y + 4, idea.name, "#cbd5e1", "right");
    polyline(
      ctx,
      [
        [X(idea.proposed), y],
        [X(until), y],
      ],
      confirmed ? "#4ade80" : "#fbbf24",
      2,
      confirmed ? [] : [5, 4],
    );
    drawDot(ctx, X(idea.proposed), y, 3.5, "#e2e8f0");
    if (shown === 1) {
      if (confirmed) drawDot(ctx, X(end), y, 5, "#4ade80");
      else {
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(X(end), y, 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  });
  drawLabel(
    ctx,
    14,
    h - 10,
    tr(
      "Prikk: foreslått. Heltrukket: bekreftet. Stiplet: venter ennå.",
      "Dot: proposed. Solid: confirmed. Dashed: still waiting.",
    ),
    "#94a3b8",
  );
}

export const timelineCard: TheoryCard = {
  id: "timeline",
  group: "overview",
  kind: "measured",
  title: tr("Hvor lenge ventet de på bevis?", "How long did they wait for proof?"),
  status: tr(
    "Noen idéer ble bekreftet etter noen år. Andre venter ennå.",
    "Some ideas were confirmed within a few years. Others are still waiting.",
  ),
  text: tr(
    `Når en idé kommer, er den bare en idé. Den blir vitenskap først når den sier noe som kan måles, og det kan ta lang tid. Einstein måtte vente fire år på at lyset bøyde seg rundt Sola. Tyngdebølgene hans ventet ${waited(longestConfirmed())} år, til LIGO hørte to svarte hull smelte sammen i 2015. Grønt er bekreftet, gult venter ennå. Noen av de gule blir kanskje aldri bekreftet, og noen blir kanskje motbevist.`,
    `When an idea arrives, it is only an idea. It becomes science when it says something that can be measured, and that can take a long time. Einstein had to wait four years for light to bend round the Sun. His gravitational waves waited ${waited(longestConfirmed())} years, until LIGO heard two black holes merge in 2015. Green is confirmed, yellow is still waiting. Some of the yellow ones may never be confirmed, and some may be proved wrong.`,
  ),
  note: tr(
    "Årstallene er når idéen ble publisert og når den første avgjørende målingen kom. Bildet av svarte hull kom i 2019, men Cygnus X-1 var det første som ble godtatt.",
    "The years are when the idea was published and when the first decisive measurement came. The picture of black holes came in 2019, but Cygnus X-1 was the first to be accepted.",
  ),
  controls,
  draw,
};
