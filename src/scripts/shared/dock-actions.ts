/* The big actions of a view («Spill av året», «Fra Pangea til i dag», «Fly inn til hullet» …)
   in the dock, over the time and the speeds, so they stay at hand whatever part of the panel
   is in view, and when it is hidden. The panel still owns them: each view marks its buttons
   with data-dock, and the dock shows copies that press the real ones. Text and state follow
   when the panel redraws. */

export function setupDockActions(): void {
  const panel = document.querySelector<HTMLElement>("#side");
  const dock = document.querySelector(".dock");
  if (!panel || !dock) return;
  const row = document.createElement("div");
  row.className = "dock-actions";
  row.hidden = true;
  dock.prepend(row);
  let sources: HTMLElement[] = [];
  let drawn = "";

  const read = () => {
    sources = panel.hidden ? [] : [...panel.querySelectorAll<HTMLElement>("[data-dock]")];
    const html = sources
      .map(
        (b, i) =>
          `<button type="button" class="${b.className.replace(/\bsmall\b/, "")}" data-copy="${i}"${
            b.hasAttribute("aria-pressed")
              ? ` aria-pressed="${b.getAttribute("aria-pressed")}"`
              : ""
          }${(b as HTMLButtonElement).disabled ? " disabled" : ""}${b.title ? ` title="${b.title.replace(/"/g, "&quot;")}"` : ""}>${b.innerHTML}</button>`,
      )
      .join("");
    row.hidden = sources.length === 0;
    document.documentElement.classList.toggle("dock-acts", sources.length > 0);
    if (html !== drawn) row.innerHTML = drawn = html;
  };

  row.addEventListener("click", (event) => {
    const copy = (event.target as Element).closest<HTMLElement>("[data-copy]");
    sources[Number(copy?.dataset.copy)]?.click();
  });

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
    characterData: true,
    attributes: true,
    attributeFilter: ["hidden", "aria-pressed", "disabled"],
  });
  read();
}
