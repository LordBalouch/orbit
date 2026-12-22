/* The parts of the side panel as buttons, on a row of their own under the views. The panel is
   written by each level and view in its own way, but every part starts with a .kicker heading,
   so the row reads those: one button for each, which opens the panel there. The button of the
   part in view lights up while the panel is scrolled. The last button hides the panel; any
   part, another view or a new selection brings it back. */

import { tr } from "./language.ts";

/** The short name of a part: its heading up to a · or a colon, which often carry live values. */
export function partName(heading: string): string {
  const name = heading
    .split(/ · |: /)[0]!
    .replace(/\s+/g, " ")
    .trim();
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function setupParts(): void {
  const panel = document.querySelector<HTMLElement>("#side");
  const bar = document.querySelector(".topbar");
  if (!panel || !bar) return;
  const row = document.createElement("nav");
  row.className = "partrow";
  row.setAttribute("aria-label", tr("Delene av panelet", "The parts of the panel"));
  bar.append(row);
  let heads: HTMLElement[] = [];
  let names = "";
  let folded = false;

  const fold = (on: boolean) => {
    folded = on;
    document.body.classList.toggle("side-folded", on);
    paintFold();
  };
  const paintFold = () => {
    const button = row.querySelector<HTMLElement>(".part-fold");
    if (!button) return;
    button.textContent = folded ? tr("Vis panelet", "Show the panel") : tr("Skjul", "Hide");
    button.setAttribute("aria-expanded", String(!folded));
  };

  const spy = () => {
    if (folded) return;
    const top = panel.getBoundingClientRect().top + 48;
    let at = 0;
    heads.forEach((head, i) => {
      if (head.getBoundingClientRect().top <= top) at = i;
    });
    // At the very bottom the last part is the one in view, however short.
    if (panel.scrollTop > 0 && panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 4)
      at = heads.length - 1;
    row.querySelectorAll("[data-part]").forEach((b, i) => b.classList.toggle("on", i === at));
  };

  const read = () => {
    const found = panel.hidden
      ? []
      : [...panel.querySelectorAll<HTMLElement>(".kicker")].filter(
          (k) => k.offsetParent !== null && k.textContent?.trim(),
        );
    const seen = new Set<string>();
    heads = found.filter((k) => {
      const name = partName(k.textContent!);
      if (seen.has(name)) return false;
      seen.add(name);
      return true;
    });
    const now = heads.map((k) => partName(k.textContent!)).join("|");
    const show = heads.length > 1;
    if (show !== document.documentElement.classList.contains("with-parts")) {
      document.documentElement.classList.toggle("with-parts", show);
      dispatchEvent(new Event("orbit:bar"));
    }
    row.hidden = !show;
    if (now === names) return spy();
    names = now;
    if (folded) fold(false);
    row.innerHTML = "";
    heads.forEach((head, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.part = String(i);
      button.textContent = partName(head.textContent!);
      row.append(button);
    });
    const end = document.createElement("button");
    end.type = "button";
    end.className = "part-fold";
    row.append(end);
    paintFold();
    spy();
  };

  row.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLElement>("button");
    if (!button) return;
    if (button.classList.contains("part-fold")) return fold(!folded);
    const head = heads[Number(button.dataset.part)];
    if (!head) return;
    if (folded) fold(false);
    // A level whose sections fold opens this one (see solar-system/folds.ts).
    head.dispatchEvent(new CustomEvent("orbit:part", { bubbles: true }));
    const y = head.getBoundingClientRect().top - panel.getBoundingClientRect().top;
    panel.scrollTo({ top: panel.scrollTop + y - 14, behavior: "smooth" });
  });
  panel.addEventListener("scroll", spy, { passive: true });

  // The panel is rewritten often (live values); read it again at most once a frame.
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      read();
    });
  }).observe(panel, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["hidden"],
  });
  read();
}
