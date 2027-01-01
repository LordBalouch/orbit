/* ORBIT, theme: theories. The page: one card per idea, each picture drawn only while it is on
   screen (and once when the page opens). */

import { addLanguageButton, tr } from "../shared/language.ts";
import { CARDS, KIND_LABELS, LEGACY_CARD_IDS, SUPPORT_LABELS, type TheoryCard } from "./cards.ts";
import { fromHash, GROUPS, type Group, hashFor } from "./views.ts";
import { DECIDERS } from "./deciders.ts";
import { seeAlso } from "./links.ts";

interface Picture {
  card: TheoryCard;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  drawn: boolean;
}

addLanguageButton();

const container = document.querySelector<HTMLElement>("#cards");
if (container) mount(container);

/** A slider or button on a card. */
function act(e: Event): void {
  const el = (e.target as Element).closest<HTMLElement>("input, button");
  const article = el?.closest<HTMLElement>(".th-card");
  const card = CARDS.find((c) => c.id === article?.id);
  if (el && article && card?.act) card.act(el, article);
}

/** What could settle the idea, in a box of its own. */
function decider(id: string): string {
  const text = DECIDERS[id];
  return text
    ? `<p class="th-decider"><b>${tr("Hva kan avgjøre det?", "What could settle it?")}</b> ${text}</p>`
    : "";
}

function cardHtml(card: TheoryCard): string {
  return `<article class="th-card" id="${card.id}">
  <div class="th-pic"><canvas></canvas><span class="th-badge ${card.kind}">${KIND_LABELS[card.kind]}</span></div>
  <div class="th-body">
    ${card.support ? `<span class="th-level ${card.support}">${SUPPORT_LABELS[card.support]}</span>` : ""}
    <h2>${card.title}</h2>
    <p class="th-status">${card.status}</p>
    <p>${card.text}</p>
    <p class="note">${card.note}</p>
    ${decider(card.id)}
    ${seeAlso(card.id)}
    ${card.controls?.() ?? ""}
  </div></article>`;
}

function mount(box: HTMLElement): void {
  const label = tr("Tema", "Topic");
  box.innerHTML = `<div class="seg big th-views" role="group" aria-label="${label}">${GROUPS.map(
    (g) => `<button type="button" data-group="${g.key}" aria-pressed="false">${g.label}</button>`,
  ).join("")}</div>${GROUPS.map(
    (g) =>
      `<div class="th-group" data-group="${g.key}" hidden>${CARDS.filter((c) => c.group === g.key)
        .map(cardHtml)
        .join("")}</div>`,
  ).join("")}`;

  box.addEventListener("input", act);
  box.addEventListener("click", act);

  const visible = new Set<string>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      }
    },
    { rootMargin: "100px" },
  );
  const pictures: Picture[] = CARDS.flatMap((card) => {
    const article = document.getElementById(card.id);
    const canvas = article?.querySelector("canvas");
    const ctx = canvas?.getContext("2d");
    if (!article || !canvas || !ctx) return [];
    observer.observe(article);
    return [{ card, canvas, ctx, width: 0, height: 0, drawn: false }];
  });

  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    for (const picture of pictures) {
      const rect = picture.canvas.getBoundingClientRect();
      picture.width = rect.width;
      picture.height = rect.height;
      picture.canvas.width = rect.width * ratio;
      picture.canvas.height = rect.height * ratio;
      picture.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      picture.card.reset?.();
    }
  };
  addEventListener("resize", resize);
  resize();

  let last = performance.now();
  const frame = (now: number) => {
    const t = now / 1000;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    for (const picture of pictures) {
      if (!visible.has(picture.card.id) && picture.drawn) continue;
      picture.ctx.clearRect(0, 0, picture.width, picture.height);
      picture.card.draw(picture.ctx, picture.width, picture.height, t, dt);
      picture.drawn = true;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  (window as unknown as { __theories: Picture[] }).__theories = pictures; // for testing

  const tabs = [...box.querySelectorAll<HTMLButtonElement>(".th-views button")];
  const show = (group: Group): void => {
    for (const b of tabs) b.setAttribute("aria-pressed", String(b.dataset.group === group));
    for (const g of box.querySelectorAll<HTMLElement>(".th-group"))
      g.hidden = g.dataset.group !== group;
    for (const picture of pictures) picture.drawn = false;
    resize();
  };
  for (const b of tabs)
    b.addEventListener("click", () => {
      const group = b.dataset.group as Group;
      show(group);
      history.replaceState(null, "", hashFor(group) || location.pathname + location.search);
    });

  const follow = (): void => {
    const wanted = fromHash(location.hash, CARDS, LEGACY_CARD_IDS);
    show(wanted.group);
    if (wanted.card) document.getElementById(wanted.card)?.scrollIntoView();
  };
  // A link to a card on another tab (like the ones in the sorting game) opens that tab.
  addEventListener("hashchange", follow);
  follow();
}
