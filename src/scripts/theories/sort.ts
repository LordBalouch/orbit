/* ORBIT, theme: theories. «Målt, forutsagt eller spekulasjon?»: a claim at a time, and three
   buttons to put it where it belongs. Each answer says why, and links to the card that explains
   it. The picture is three baskets filling up. */

import { tr } from "../shared/language.ts";
import { drawLabel } from "./plot.ts";
import type { TheoryCard } from "./cards.ts";

type Basket = "measured" | "predicted" | "speculation";

interface Claim {
  text: string;
  basket: Basket;
  why: string;
  card: string;
}

export const BASKETS: readonly { key: Basket; label: string; color: string }[] = [
  { key: "measured", label: tr("Målt", "Measured"), color: "#4ade80" },
  {
    key: "predicted",
    label: tr("Forutsagt, ikke målt", "Predicted, not measured"),
    color: "#fbbf24",
  },
  { key: "speculation", label: tr("Spekulasjon", "Speculation"), color: "#f0abfc" },
];

export const CLAIMS: readonly Claim[] = [
  {
    text: tr("Lys bøyes når det passerer Sola.", "Light bends as it passes the Sun."),
    basket: "measured",
    why: tr(
      "Målt under solformørkelsen i 1919, og mye bedre siden.",
      "Measured during the eclipse of 1919, and far better since.",
    ),
    card: "einstein",
  },
  {
    text: tr(
      "Svarte hull stråler og fordamper langsomt.",
      "Black holes glow and slowly evaporate.",
    ),
    basket: "predicted",
    why: tr(
      "Hawking regnet det ut i 1974, men strålingen er alt for svak til å måles.",
      "Hawking worked it out in 1974, but the radiation is far too faint to measure.",
    ),
    card: "hawking",
  },
  {
    text: tr(
      "Det finnes ormehull vi kunne reist gjennom.",
      "There are wormholes we could travel through.",
    ),
    basket: "speculation",
    why: tr(
      "Likningene tillater dem, men ingen har sett ett, og det ville trenge negativ energi vi ikke vet finnes.",
      "The equations allow them, but no one has seen one, and it would need negative energy we do not know exists.",
    ),
    card: "wormholes",
  },
  {
    text: tr(
      "Rundt en firedel av den vanlige massen i universet er helium.",
      "About a quarter of the ordinary mass in the universe is helium.",
    ),
    basket: "measured",
    why: tr(
      "Målt i gass som aldri har vært inne i en stjerne, og det stemmer med de første minuttene.",
      "Measured in gas that has never been inside a star, and it fits the first minutes.",
    ),
    card: "first-elements",
  },
  {
    text: tr(
      "Hver kvantemåling splitter verden i flere grener.",
      "Every quantum measurement splits the world into branches.",
    ),
    basket: "speculation",
    why: tr(
      "En tolkning: den gir de samme målingene som de andre, så ingen forsøk kan avgjøre den ennå.",
      "An interpretation: it gives the same measurements as the others, so no experiment can settle it yet.",
    ),
    card: "many-worlds",
  },
  {
    text: tr(
      "GPS-klokkene går 38 mikrosekunder foran hvert døgn.",
      "GPS clocks run 38 microseconds ahead every day.",
    ),
    basket: "measured",
    why: tr(
      "Så mye at klokkene stilles før oppskyting. Ellers ville posisjonen drive over 11 km om dagen.",
      "So much that the clocks are set before launch. Otherwise the position would drift over 11 km a day.",
    ),
    card: "einstein",
  },
  {
    text: tr(
      "Inflasjonen laget tyngdebølger som satte virvler i bakgrunnsstrålingen.",
      "Inflation made gravitational waves that left swirls in the background radiation.",
    ),
    basket: "predicted",
    why: tr(
      "Forutsagt av de enkleste modellene, men virvlene (B-moder) er ikke funnet ennå.",
      "Predicted by the simplest models, but the swirls (B-modes) have not been found yet.",
    ),
    card: "inflation",
  },
  {
    text: tr(
      "Vi er den eneste sivilisasjonen i Melkeveien.",
      "We are the only civilisation in the Milky Way.",
    ),
    basket: "speculation",
    why: tr(
      "Vi har ikke hørt noen, men vi har lyttet lite. Svaret avhenger av ledd i Drake-likningen ingen kjenner.",
      "We have heard no one, but we have listened little. The answer depends on terms in the Drake equation no one knows.",
    ),
    card: "fermi",
  },
  {
    text: tr(
      "Bakgrunnsstrålingen har samme temperatur i alle retninger, til én del av 100 000.",
      "The background radiation has the same temperature in every direction, to one part in 100,000.",
    ),
    basket: "measured",
    why: tr(
      "Målt av COBE, WMAP og Planck. Hvorfor det er slik, er det inflasjonen prøver å forklare.",
      "Measured by COBE, WMAP and Planck. Why it is so is what inflation tries to explain.",
    ),
    card: "inflation",
  },
  {
    text: tr("Mørk materie er en partikkel.", "Dark matter is a particle."),
    basket: "predicted",
    why: tr(
      "At noe usynlig drar i galaksene, er målt. At det er en partikkel, er forutsagt, men ingen forsøk har funnet den.",
      "That something invisible pulls on galaxies is measured. That it is a particle is predicted, but no experiment has found it.",
    ),
    card: "dark-matter",
  },
  {
    text: tr(
      "Det finnes universer der naturkonstantene er annerledes.",
      "There are universes where the constants of nature are different.",
    ),
    basket: "speculation",
    why: tr(
      "Noen teorier åpner for det, men vi kan ikke se eller måle andre universer.",
      "Some theories allow it, but we cannot see or measure other universes.",
    ),
    card: "multiverse",
  },
  {
    text: tr(
      "Tyngdebølger fra to svarte hull som smelter sammen.",
      "Gravitational waves from two black holes merging.",
    ),
    basket: "measured",
    why: tr(
      "LIGO målte den første i 2015, 99 år etter at Einstein forutsa dem. Nå er det målt flere hundre.",
      "LIGO measured the first in 2015, 99 years after Einstein predicted them. Several hundred have now been measured.",
    ),
    card: "timeline",
  },
];

/** What the player has put in each basket so far: [claim, the basket chosen]. */
let placed: [number, Basket][] = [];

export function score(answers: readonly [number, Basket][]): number {
  return answers.filter(([k, b]) => CLAIMS[k].basket === b).length;
}

function current(): number {
  return placed.length;
}

function out(feedback = ""): string {
  const k = current();
  if (k >= CLAIMS.length)
    return `${feedback}<p><b>${tr(`Ferdig: ${score(placed)} av ${CLAIMS.length} riktige.`, `Done: ${score(placed)} of ${CLAIMS.length} right.`)}</b></p>
      <button type="button" class="btn ghost" data-sort="again">${tr("Spill igjen", "Play again")}</button>`;
  return `${feedback}<p class="th-claim"><span>${tr(`Påstand ${k + 1} av ${CLAIMS.length}`, `Claim ${k + 1} of ${CLAIMS.length}`)}</span> <b>${CLAIMS[k].text}</b></p>
    <div class="row life-presets">${BASKETS.map((b) => `<button type="button" class="btn" data-sort="${b.key}">${b.label}</button>`).join("")}</div>`;
}

function controls(): string {
  return `<div class="th-drake"><div data-sort-out aria-live="polite">${out()}</div></div>`;
}

function act(el: HTMLElement, article: HTMLElement): void {
  const chosen = el.dataset.sort;
  if (!chosen) return;
  const box = article.querySelector<HTMLElement>("[data-sort-out]");
  if (!box) return;
  if (chosen === "again") {
    placed = [];
    box.innerHTML = out();
  } else {
    const k = current();
    const claim = CLAIMS[k];
    placed.push([k, chosen as Basket]);
    const right = claim.basket === chosen;
    const basket = BASKETS.find((b) => b.key === claim.basket)?.label ?? "";
    const feedback = `<p class="th-answer ${right ? "right" : "wrong"}"><b>${right ? tr("Riktig.", "Right.") : tr(`Ikke helt: ${basket}.`, `Not quite: ${basket}.`)}</b> ${claim.why} <a href="#${claim.card}">${tr("Les kortet", "Read the card")}</a></p>`;
    box.innerHTML = out(feedback);
  }
  box.querySelector<HTMLElement>("button")?.focus();
}

function draw(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const width = w / 3;
  BASKETS.forEach((basket, b) => {
    const x = b * width + width / 2;
    const top = h * 0.3;
    const bottom = h - 40;
    ctx.strokeStyle = basket.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - width * 0.36, top);
    ctx.lineTo(x - width * 0.28, bottom);
    ctx.lineTo(x + width * 0.28, bottom);
    ctx.lineTo(x + width * 0.36, top);
    ctx.stroke();
    const mine = placed.filter(([, chosen]) => chosen === basket.key);
    const step = Math.min(24, (bottom - top - 12) / Math.max(1, mine.length));
    mine.forEach(([k], n) => {
      const right = CLAIMS[k].basket === basket.key;
      const y = bottom - 16 - n * step;
      ctx.fillStyle = right ? "rgba(74,222,128,0.25)" : "rgba(248,113,113,0.25)";
      ctx.fillRect(x - width * 0.26, y - 9, width * 0.52, Math.min(20, step - 2));
      drawLabel(
        ctx,
        x,
        y + 5,
        right ? tr("✓ riktig", "✓ right") : tr("✗ feil", "✗ wrong"),
        right ? "#86efac" : "#fca5a5",
        "center",
      );
    });
    drawLabel(ctx, x, bottom + 22, basket.label, basket.color, "center");
  });
  drawLabel(
    ctx,
    14,
    22,
    tr(
      `${score(placed)} riktige av ${placed.length}`,
      `${score(placed)} right of ${placed.length}`,
    ),
    "#cbd5e1",
  );
}

export const sortCard: TheoryCard = {
  id: "sort-game",
  group: "overview",
  kind: "illustration",
  title: tr("Målt, forutsagt eller spekulasjon?", "Measured, predicted or speculation?"),
  status: tr(
    "Tolv påstander. Legg hver i riktig kurv.",
    "Twelve claims. Put each in the right basket.",
  ),
  text: tr(
    "Alt på denne siden kan sorteres i tre kurver. Noe er målt, igjen og igjen. Noe er forutsagt av teorier vi stoler på, men ikke målt ennå. Og noe er spekulasjon: idéer ingen måling har kunnet røre. Velg en kurv for hver påstand, og se om du traff.",
    "Everything on this page can be sorted into three baskets. Some of it is measured, again and again. Some is predicted by theories we trust, but not measured yet. And some is speculation: ideas no measurement has been able to touch. Pick a basket for each claim, and see if you were right.",
  ),
  note: tr(
    "Grensene er ikke alltid skarpe: mørk materie er både målt (noe drar i galaksene) og forutsagt (at det er en partikkel). Svaret forklarer hvorfor.",
    "The lines are not always sharp: dark matter is both measured (something pulls on galaxies) and predicted (that it is a particle). The answer explains why.",
  ),
  controls,
  act,
  draw,
};
