/* ORBIT, theme: theories. The page: one card per idea, each picture drawn only while it is on
   screen (and once when the page opens). */

import { addLanguageButton } from "../shared/language.ts";
import { CARDS, KIND_LABELS, LEGACY_CARD_IDS, SUPPORT_LABELS, type TheoryCard } from "./cards.ts";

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

function mount(box: HTMLElement): void {
  box.innerHTML = CARDS.map(
    (card) => `<article class="th-card" id="${card.id}">
  <div class="th-pic"><canvas></canvas><span class="th-badge ${card.kind}">${KIND_LABELS[card.kind]}</span></div>
  <div class="th-body">
    <span class="th-level ${card.support}">${SUPPORT_LABELS[card.support]}</span>
    <h2>${card.title}</h2>
    <p class="th-status">${card.status}</p>
    <p>${card.text}</p>
    <p class="note">${card.note}</p>
    ${card.controls?.() ?? ""}
  </div></article>`,
  ).join("");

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

  const anchor = decodeURIComponent(location.hash.slice(1));
  const id = LEGACY_CARD_IDS[anchor] ?? anchor;
  if (id) document.getElementById(id)?.scrollIntoView();
}
