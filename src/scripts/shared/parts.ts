/* The parts of the side panel as buttons, on a row of their own under the views. The panel is
   written by each level and view in its own way, but every part starts with a .kicker heading,
   so the row reads those: one button for each, which opens the panel there. The button of the
   part in view lights up while the panel is scrolled. The last button hides the panel; any
   part, another view or a new selection brings it back.

   A level can sort its parts into groups (setPartGroups). The row then starts with a tab for
   each group that has parts in view, and only the parts of the chosen group are shown, in the
   row and in the panel. The first part, the panel's own heading, always stays. */

import { tr } from "./language.ts";

/** The short name of a part: its heading up to a · or a colon, which often carry live values. */
export function partName(heading: string): string {
  const name = heading
    .split(/ · |: /)[0]!
    .replace(/\s+/g, " ")
    .trim();
  return name.charAt(0).toUpperCase() + name.slice(1);
}

interface Groups {
  /** Key and label of each group, in the order of the tabs. */
  tabs: readonly (readonly [string, string])[];
  /** The group of a part, by its short name. */
  of: (name: string) => string;
}
let groups: Groups | null = null;
let chosen = "";
let regroup: () => void = () => {};

/** Sorts the parts of this level's panel into groups; see above. */
export function setPartGroups(g: Groups): void {
  groups = g;
  chosen = g.tabs[0]?.[0] ?? "";
  regroup();
}

/** The group of a part, by its heading. */
const groupOf = (head: HTMLElement) => (groups ? groups.of(partName(head.textContent ?? "")) : "");

/** The elements of a part: its heading and the siblings after it, up to the next heading or a
    box that holds a heading of its own (such as the article box), which is its own part. */
function partBody(head: Element): Element[] {
  const out: Element[] = [head];
  for (
    let el = head.nextElementSibling;
    el && !el.classList.contains("kicker") && !el.querySelector(".kicker");
    el = el.nextElementSibling
  )
    out.push(el);
  return out;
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
  /** The groups with parts in view, and the one shown. */
  let present: string[] = [];
  const active = () => (present.includes(chosen) ? chosen : (present[0] ?? ""));

  /** Hides the parts of the other groups in the panel. Runs as soon as the panel changes, so
      a panel written again never shows them, not even for a frame. */
  const filter = () => {
    const all = [...panel.querySelectorAll<HTMLElement>(".kicker")];
    if (!groups) return;
    const show = active();
    all.forEach((head, i) => {
      const off = i > 0 && show !== "" && groupOf(head) !== show;
      for (const el of partBody(head)) el.classList.toggle("group-hidden", off);
    });
  };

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
    row
      .querySelectorAll<HTMLElement>("[data-part]")
      .forEach((b) => b.classList.toggle("on", Number(b.dataset.part) === at));
  };

  const read = () => {
    const found = panel.hidden
      ? []
      : [...panel.querySelectorAll<HTMLElement>(".kicker")].filter(
          (k) =>
            (k.offsetParent !== null || k.classList.contains("group-hidden")) &&
            k.textContent?.trim(),
        );
    const seen = new Set<string>();
    heads = found.filter((k) => {
      const name = partName(k.textContent!);
      if (seen.has(name)) return false;
      seen.add(name);
      return true;
    });
    present = groups
      ? groups.tabs
          .map(([key]) => key)
          .filter((key) => heads.slice(1).some((h) => groupOf(h) === key))
      : [];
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
    build();
  };

  const build = () => {
    filter();
    row.innerHTML = "";
    const show = active();
    if (groups && present.length > 1)
      for (const [key, label] of groups.tabs) {
        if (!present.includes(key)) continue;
        const tab = document.createElement("button");
        tab.type = "button";
        tab.className = "part-group";
        tab.dataset.group = key;
        tab.textContent = label;
        tab.setAttribute("aria-pressed", String(key === show));
        row.append(tab);
      }
    heads.forEach((head, i) => {
      if (i > 0 && groups && show !== "" && groupOf(head) !== show) return;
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
    if (button.dataset.group) {
      chosen = button.dataset.group;
      if (folded) fold(false);
      build();
      panel.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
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
    filter();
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
  regroup = () => {
    names = "";
    read();
  };
  read();
}
