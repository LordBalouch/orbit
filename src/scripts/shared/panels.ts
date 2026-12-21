/* The two cards in the right-hand column: the filter at the top (what is shown, with the
   colours to switch on and off) and the analysis under it. The filter closes with × to a single
   line, the analysis folds with ▾ to its heading. Both are remembered between visits. */

import { tr } from "./language.ts";
import { local } from "./storage.ts";

function foldable(
  button: HTMLButtonElement,
  key: string,
  apply: (closed: boolean) => void,
  look: (closed: boolean) => [text: string, title: string],
): void {
  const set = (closed: boolean, remember: boolean) => {
    apply(closed);
    const [text, title] = look(closed);
    button.textContent = text;
    button.title = title;
    button.setAttribute("aria-expanded", String(!closed));
    if (remember) local.set(key, closed ? "1" : "0");
  };
  set(local.get(key) === "1", false);
  button.addEventListener("click", () =>
    set(button.getAttribute("aria-expanded") === "true", true),
  );
}

/** Wires the × of the filter and the ▾ of the analysis. `resized` runs after the analysis
    opens or folds, for charts that must measure themselves again. */
export function setupCards(resized: () => void): void {
  const filter = document.querySelector(".filter");
  const close = document.querySelector<HTMLButtonElement>("#toggle-filter");
  if (filter && close)
    foldable(
      close,
      "orbit-filter-closed",
      (closed) => filter.classList.toggle("closed", closed),
      (closed) =>
        closed
          ? ["▾", tr("Vis filteret", "Show the filter")]
          : ["×", tr("Lukk filteret", "Close the filter")],
    );
  const fold = document.querySelector<HTMLButtonElement>("#toggle-analysis");
  if (fold)
    foldable(
      fold,
      "orbit-analysis-closed",
      (closed) => {
        document.body.classList.toggle("no-analysis", closed);
        setTimeout(resized, 50);
      },
      (closed) =>
        closed
          ? ["▸", tr("Vis analysen", "Show the analysis")]
          : ["▾", tr("Legg sammen analysen", "Fold the analysis")],
    );
}
