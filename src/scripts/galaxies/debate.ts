/* ORBIT level 4: «Den store debatten 1920». On 26 April 1920, at the National Academy of
   Sciences in Washington, Harlow Shapley and Heber Curtis argued over how big the Milky Way is
   and whether the spiral nebulae are other galaxies. Five points, what each said, what we know
   now and who was right. Hubble settled the main question with the Cepheid V1 in Andromeda,
   announced on 1 January 1925. */

import { tr } from "../shared/language.ts";

type Two = [string, string];

interface Topic {
  title: Two;
  shapley: Two;
  curtis: Two;
  today: Two;
  winner: "shapley" | "curtis" | "both";
}

export const TOPICS: Topic[] = [
  {
    title: ["Størrelsen", "The size"],
    shapley: [
      "Melkeveien er 300 000 lysår på tvers.",
      "The Milky Way is 300,000 light years across.",
    ],
    curtis: ["Melkeveien er 30 000 lysår på tvers.", "The Milky Way is 30,000 light years across."],
    today: [
      "Omtrent 100 000 lysår. Shapley regnet uten støvet, som gjør stjerner svakere og ser lenger unna ut.",
      "About 100,000 light years. Shapley left out the dust, which makes stars fainter and look further away.",
    ],
    winner: "both",
  },
  {
    title: ["Sola", "The Sun"],
    shapley: [
      "Sola ligger langt ute, omtrent 50 000 lysår fra sentrum i Skytten. Kulehopene samler seg rundt sentrum, og de ligger nesten alle på den ene siden av himmelen.",
      "The Sun lies far out, about 50,000 light years from the centre in Sagittarius. The globular clusters gather round the centre, and almost all of them lie on one side of the sky.",
    ],
    curtis: ["Sola ligger nær midten.", "The Sun lies near the middle."],
    today: [
      "26 000 lysår fra sentrum, i Skytten. Kulehopene var det rette sporet.",
      "26,000 light years from the centre, in Sagittarius. The globular clusters were the right clue.",
    ],
    winner: "shapley",
  },
  {
    title: ["Spiraltåkene", "The spiral nebulae"],
    shapley: [
      "Spiraltåkene er skyer inne i Melkeveien. Melkeveien er hele universet.",
      "The spiral nebulae are clouds inside the Milky Way. The Milky Way is the whole universe.",
    ],
    curtis: [
      "Spiraltåkene er egne galakser, «øyuniverser», langt utenfor Melkeveien.",
      "The spiral nebulae are galaxies of their own, «island universes», far outside the Milky Way.",
    ],
    today: [
      "Egne galakser. Hubble fant cefeiden V1 i Andromeda og målte avstanden i 1925.",
      "Galaxies of their own. Hubble found the Cepheid V1 in Andromeda and measured the distance in 1925.",
    ],
    winner: "curtis",
  },
  {
    title: ["Novaen i 1885", "The nova of 1885"],
    shapley: [
      "S Andromedae lyste i 1885 nesten like sterkt som hele Andromeda. Var Andromeda en galakse, måtte én stjerne ha lyst som en milliard soler. Det er umulig.",
      "S Andromedae shone in 1885 almost as brightly as all of Andromeda. If Andromeda were a galaxy, one star would have shone like a billion suns. That is impossible.",
    ],
    curtis: [
      "De vanlige novaene i Andromeda er mye svakere enn i Melkeveien, så Andromeda er langt unna. S Andromedae var et unntak.",
      "The ordinary novae in Andromeda are much fainter than in the Milky Way, so Andromeda is far away. S Andromedae was an exception.",
    ],
    today: [
      "S Andromedae var en supernova: en stjerne som eksploderer og et par uker lyser som milliarder av soler. Ingen visste at de fantes før i 1930-årene.",
      "S Andromedae was a supernova: a star that explodes and for a few weeks shines like billions of suns. Nobody knew they existed until the 1930s.",
    ],
    winner: "curtis",
  },
  {
    title: ["Snurren", "The spin"],
    shapley: [
      "Van Maanen har sett spiralene snurre på fotografier tatt med årenes mellomrom. Var de så store som galakser, måtte de gått fortere enn lyset.",
      "Van Maanen has seen the spirals turn on photographs taken years apart. Were they as big as galaxies, they would have to go faster than light.",
    ],
    curtis: ["Målingene er for små til å stole på.", "The measurements are too small to trust."],
    today: [
      "Van Maanen tok feil. En galakse bruker hundrevis av millioner år på én runde, og ingen kan se den snurre på et menneskeliv.",
      "Van Maanen was wrong. A galaxy takes hundreds of millions of years to go round once, and nobody can see it turn in a lifetime.",
    ],
    winner: "curtis",
  },
];

/** How many points each got, with a draw counting for neither. */
export function score(): { shapley: number; curtis: number } {
  return {
    shapley: TOPICS.filter((t) => t.winner === "shapley").length,
    curtis: TOPICS.filter((t) => t.winner === "curtis").length,
  };
}

function verdict(t: Topic): string {
  if (t.winner === "both")
    return tr(
      "Begge bommet omtrent like mye: tre ganger for stort og tre ganger for lite.",
      "Both missed by about as much: three times too big and three times too small.",
    );
  return t.winner === "shapley"
    ? tr("Shapley hadde rett.", "Shapley was right.")
    : tr("Curtis hadde rett.", "Curtis was right.");
}

/** The part that changes with the buttons. */
export function debateOut(k: number): string {
  const t = TOPICS[k];
  const mark = (who: Topic["winner"]) => (t.winner === who ? " ✓" : "");
  return `<table class="travel debate">
    <tr><td>Shapley${mark("shapley")}</td><td>${tr(t.shapley[0], t.shapley[1])}</td></tr>
    <tr><td>Curtis${mark("curtis")}</td><td>${tr(t.curtis[0], t.curtis[1])}</td></tr>
    <tr><td>${tr("I dag", "Today")}</td><td>${tr(t.today[0], t.today[1])}</td></tr></table>
    <p class="note"><strong>${verdict(t)}</strong></p>`;
}

/** The box. */
export function debateHtml(k: number): string {
  const { shapley, curtis } = score();
  return `<div class="kicker spaced">${tr("Den store debatten 1920", "The Great Debate 1920")}</div>
    <p class="muted">${tr(
      "26. april 1920 i Washington: Harlow Shapley og Heber Curtis kranglet om hvor stor Melkeveien er, og om spiraltåkene er andre galakser. Begge hadde gode argumenter, og begge tok feil om noe.",
      "26 April 1920 in Washington: Harlow Shapley and Heber Curtis argued about how big the Milky Way is, and whether the spiral nebulae are other galaxies. Both had good arguments, and both were wrong about something.",
    )}</p>
    <div class="row life-presets">${TOPICS.map((t, j) => `<button type="button" class="btn ghost" data-act="debate" data-k="${j}" aria-pressed="${j === k}">${tr(t.title[0], t.title[1])}</button>`).join("")}</div>
    <div data-debate-out>${debateOut(k)}</div>
    <p class="note">${tr(
      `Sluttsum: Curtis ${curtis}, Shapley ${shapley}, én uavgjort. Men Shapley vant det som varte lengst: sola er ikke i midten. Da Hubbles brev om V1 kom i 1925, skal Shapley ha sagt: «Her er brevet som har ødelagt universet mitt.»`,
      `Final score: Curtis ${curtis}, Shapley ${shapley}, one draw. But Shapley won what lasted longest: the Sun is not in the middle. When Hubble's letter about V1 came in 1925, Shapley is said to have remarked: «Here is the letter that has destroyed my universe.»`,
    )}</p>`;
}
