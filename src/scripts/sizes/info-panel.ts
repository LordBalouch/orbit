/* ORBIT, theme: sizes. The panel on the right with more about a thing: a few facts, and the
   picture and the story from Wikipedia. It opens when a thing is clicked, or with the button on
   the card, and follows the thing in focus until it is closed. */

import { tr } from "../shared/language.ts";
import { element, story, type StoryTry } from "../shared/explorer.ts";
import { KIND_LABELS, type Thing } from "./things.ts";
import { INFO, factsHtml } from "./info.ts";

/** Wait this long on a thing before asking Wikipedia, so a quick scroll asks for nothing. */
const STORY_DELAY = 350;

function tries(key: string): StoryTry[] {
  const info = INFO[key];
  if (!info) return [];
  const [no, en] = info.wiki;
  return [...(no ? [["no", no] as const] : []), ["en", en, "fra engelsk Wikipedia"]];
}

interface InfoPanel {
  open: (thing: Thing) => void;
  /** Show this thing, if the panel is open. */
  follow: (thing: Thing) => void;
  isOpen: () => boolean;
  /** How much of the right side the panel covers, in pixels. */
  covers: () => number;
}

export function setupInfo(): InfoPanel {
  const panel = element("#sz-info");
  const kicker = element("#sz-info-kicker");
  const name = element("#sz-info-name");
  const factBox = element("#sz-info-facts");
  const wiki = element("#wiki");
  let shown = "";
  let timer = 0;
  let opener: HTMLElement | null = null;

  function show(thing: Thing): void {
    if (thing.key === shown) return;
    shown = thing.key;
    kicker.textContent = KIND_LABELS[thing.kind];
    name.textContent = thing.name;
    clearTimeout(timer);
    if (thing.kind === "own") {
      factBox.innerHTML = `<p>${tr(
        "Dette er en ting du har lagt til selv. Den finnes bare i denne nettleseren.",
        "This is a thing you added yourself. It lives only in this browser.",
      )}</p>`;
      wiki.innerHTML = "";
      return;
    }
    factBox.innerHTML = factsHtml(thing.key);
    wiki.innerHTML = `<p class="muted">${tr("Henter fra Wikipedia …", "Fetching from Wikipedia …")}</p>`;
    const key = thing.key;
    timer = window.setTimeout(() => {
      void story(
        tries(key),
        tr("Fant ingen artikkel.", "No article found."),
        () => shown === key && !panel.hidden,
        /./,
      );
    }, STORY_DELAY);
  }

  function close(): void {
    panel.hidden = true;
    shown = "";
    clearTimeout(timer);
    opener?.focus();
    opener = null;
  }

  element("#sz-info-close").addEventListener("click", close);
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || panel.hidden) return;
    // A dialog open on top closes first.
    if (document.querySelector(".overlay:not([hidden])")) return;
    close();
  });

  return {
    open(thing) {
      const from = document.activeElement;
      opener = from instanceof HTMLElement && from !== document.body ? from : null;
      panel.hidden = false;
      show(thing);
      // From the button, the keyboard goes along; a click on the picture keeps it where it is.
      if (opener) panel.focus({ preventScroll: true });
    },
    follow(thing) {
      if (!panel.hidden) show(thing);
    },
    isOpen: () => !panel.hidden,
    covers: () => (panel.hidden ? 0 : innerWidth - panel.getBoundingClientRect().left),
  };
}
