/* ORBIT: a page of cards in tabs, for the themes Theories, Light, Time and Life in space.
   Each card has a small picture on a canvas, drawn only while it is on screen (and once when the
   page or tab opens), a badge that says whether the picture is measured, worked out or only an
   illustration, and the text beside it. The address says which tab is open (#view=lines) or which
   card to scroll to (#doppler). */

import { tr } from "./language.ts";

type PictureKind = "measured" | "computed" | "illustration";

export interface Card {
  id: string;
  /** The tab the card is on. */
  group: string;
  kind: PictureKind;
  title: string;
  /** One line in bold under the title. */
  status: string;
  text: string;
  note: string;
  /** Draw the picture at time t (seconds), dt seconds after the last frame. */
  draw(ctx: CanvasRenderingContext2D, width: number, height: number, t: number, dt: number): void;
  /** Start again after the picture changed size. */
  reset?(): void;
  /** Sliders and buttons under the text. */
  controls?(): string;
  /** What a slider or button on the card does. */
  act?(el: HTMLElement, article: HTMLElement): void;
}

export interface Tab {
  key: string;
  label: string;
}

const KIND_LABELS: Readonly<Record<PictureKind, string>> = {
  measured: tr("Målt", "Measured"),
  computed: tr("Utregnet", "Worked out"),
  illustration: tr("Illustrasjon", "Illustration"),
};

/** The tab to open, and the card to scroll to, from the part of the address after #. Old names
    of cards (aliases) still find them. */
export function tabFromHash(
  hash: string,
  tabs: readonly Tab[],
  cards: readonly { id: string; group: string }[],
  aliases: Readonly<Record<string, string>> = {},
): { tab: string; card?: string } {
  const text = decodeURIComponent(hash.replace(/^#/, ""));
  const view = new URLSearchParams(text).get("view");
  const tab = tabs.find((g) => g.key === view);
  if (tab) return { tab: tab.key };
  const id = aliases[text] ?? text;
  const card = cards.find((c) => c.id === id);
  if (card) return { tab: card.group, card: card.id };
  return { tab: tabs[0].key };
}

/** The address for a tab: the first tab needs none. */
export const hashForTab = (tabs: readonly Tab[], key: string): string =>
  key === tabs[0].key ? "" : `#view=${key}`;

interface Picture {
  card: Card;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  drawn: boolean;
}

/** What a page adds to each card, by the card's id. */
interface CardExtras {
  /** Above the title (on Theories: how solid the idea is). */
  head?: (id: string) => string;
  /** Under the note (links on, and on Theories what could settle the idea). */
  more?: (id: string) => string;
  /** Old names of cards in the address, and the cards they are now. */
  aliases?: Readonly<Record<string, string>>;
}

/** Put the tabs and cards in the box. */
export function mountCards(
  box: HTMLElement,
  tabs: readonly Tab[],
  cards: readonly Card[],
  { head = () => "", more = () => "", aliases = {} }: CardExtras = {},
): void {
  const cardHtml = (card: Card): string => `<article class="th-card" id="${card.id}">
  <div class="th-pic"><canvas></canvas><span class="th-badge ${card.kind}">${KIND_LABELS[card.kind]}</span></div>
  <div class="th-body">
    ${head(card.id)}
    <h2>${card.title}</h2>
    <p class="th-status">${card.status}</p>
    <p>${card.text}</p>
    <p class="note">${card.note}</p>
    ${more(card.id)}
    ${card.controls?.() ?? ""}
  </div></article>`;

  const label = tr("Tema", "Topic");
  box.innerHTML = `<div class="seg big th-views" role="group" aria-label="${label}">${tabs
    .map(
      (g) => `<button type="button" data-group="${g.key}" aria-pressed="false">${g.label}</button>`,
    )
    .join("")}</div>${tabs
    .map(
      (g) =>
        `<div class="th-group" data-group="${g.key}" hidden>${cards
          .filter((c) => c.group === g.key)
          .map(cardHtml)
          .join("")}</div>`,
    )
    .join("")}`;

  const act = (e: Event): void => {
    const el = (e.target as Element).closest<HTMLElement>("input, button, select");
    const article = el?.closest<HTMLElement>(".th-card");
    const card = cards.find((c) => c.id === article?.id);
    if (el && article && card?.act) card.act(el, article);
  };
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
  const pictures: Picture[] = cards.flatMap((card) => {
    const article = document.getElementById(card.id);
    const canvas = article?.querySelector("canvas");
    const ctx = canvas?.getContext("2d");
    if (!article || !canvas || !ctx) return [];
    observer.observe(article);
    return [{ card, canvas, ctx, width: 0, height: 0, drawn: false }];
  });

  const resize = (): void => {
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
  const frame = (now: number): void => {
    const t = now / 1000;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    for (const picture of pictures) {
      if (!visible.has(picture.card.id) && picture.drawn) continue;
      if (picture.width === 0) continue;
      picture.ctx.clearRect(0, 0, picture.width, picture.height);
      picture.card.draw(picture.ctx, picture.width, picture.height, t, dt);
      picture.drawn = true;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  const buttons = [...box.querySelectorAll<HTMLButtonElement>(".th-views button")];
  const show = (key: string): void => {
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.group === key));
    for (const g of box.querySelectorAll<HTMLElement>(".th-group"))
      g.hidden = g.dataset.group !== key;
    for (const picture of pictures) picture.drawn = false;
    resize();
  };
  for (const b of buttons)
    b.addEventListener("click", () => {
      const key = b.dataset.group ?? tabs[0].key;
      show(key);
      history.replaceState(null, "", hashForTab(tabs, key) || location.pathname + location.search);
    });

  const follow = (): void => {
    const wanted = tabFromHash(location.hash, tabs, cards, aliases);
    show(wanted.tab);
    if (wanted.card) document.getElementById(wanted.card)?.scrollIntoView();
  };
  // A link to a card on another tab (like the ones in the sorting game) opens that tab.
  addEventListener("hashchange", follow);
  follow();
}

/** A list of links to other pages, as a line under a card: «See also … and …». */
export function seeAlsoLine(links: readonly { href: string; label: string }[] | undefined): string {
  if (!links?.length) return "";
  const parts = links.map((l) => `<a href="${l.href}">${l.label}</a>`);
  const list =
    parts.length === 1
      ? parts[0]
      : `${parts.slice(0, -1).join(", ")} ${tr("og", "and")} ${parts[parts.length - 1]}`;
  return `<p class="note see-also">${tr("Se også", "See also")} ${list}.</p>`;
}

/** Set the text in the element marked data-out on a card. */
export function setOutput(article: HTMLElement, html: string): void {
  const out = article.querySelector<HTMLElement>("[data-out]");
  if (out) out.innerHTML = html;
}

/** Buttons that act as a set of choices with one pressed: press the one with this value. */
export function pressOne(article: HTMLElement, attribute: string, value: string): void {
  for (const b of article.querySelectorAll<HTMLButtonElement>(`[${attribute}]`))
    b.setAttribute("aria-pressed", String(b.getAttribute(attribute) === value));
}
