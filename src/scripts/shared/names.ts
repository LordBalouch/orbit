/* ORBIT, every page: buttons that show only a symbol (▶▶, ❚❚, ‹, ×, ▾) would be read out by a
   screen reader as "black right-pointing triangle". Such a button with a title gets that title
   as its name (aria-label), kept in step when the language switches the title (WCAG 4.1.2). */

const WORDS = /[\p{L}\p{N}]/u;

function label(button: Element): void {
  const title = button.getAttribute("title");
  if (!title || WORDS.test(button.textContent ?? "")) return;
  // A label the page set itself is left alone.
  if (button.hasAttribute("aria-label") && !button.hasAttribute("data-named")) return;
  if (button.getAttribute("aria-label") === title) return;
  button.setAttribute("aria-label", title);
  button.setAttribute("data-named", "");
}

const nameAll = (root: ParentNode) => root.querySelectorAll("button[title]").forEach(label);

/** Names the symbol buttons now and as the page changes. Call once. */
export function setupNames(): void {
  nameAll(document);
  // Only new elements and changed titles are looked at, so busy pages stay cheap.
  new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "attributes") {
        if (record.target instanceof Element) label(record.target);
        continue;
      }
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches("button[title]")) label(node);
        nameAll(node);
      }
    }
  }).observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["title"],
  });
}
