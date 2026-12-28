/* ORBIT, every page: the dialogs (an .overlay holding a [role=dialog]) behave as dialogs for the
   keyboard and screen readers (WCAG 2.1.2, 2.4.3):
   - when one opens, it is marked modal and focus moves into it, unless the page already put it
     there (as search does with its input);
   - Tab and Shift+Tab stay inside while it is open;
   - Escape closes the "about" kind (search pages close their own);
   - when it closes, focus goes back to what opened it. */

const FOCUSABLE =
  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const openers = new WeakMap<Element, HTMLElement>();

const dialogOf = (overlay: Element) => overlay.querySelector<HTMLElement>('[role="dialog"]');

const focusables = (dialog: HTMLElement) =>
  [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length);

/** The open overlay on top, if any. */
function openOverlay(): HTMLElement | null {
  const open = [...document.querySelectorAll<HTMLElement>(".overlay")].filter(
    (o) => !o.hidden && dialogOf(o),
  );
  return open.length ? open[open.length - 1] : null;
}

function onOpen(overlay: HTMLElement): void {
  const dialog = dialogOf(overlay);
  if (!dialog) return;
  dialog.setAttribute("aria-modal", "true");
  const before = document.activeElement;
  if (before instanceof HTMLElement && !overlay.contains(before)) openers.set(overlay, before);
  // After the page has had its turn to place focus.
  requestAnimationFrame(() => {
    if (overlay.hidden || overlay.contains(document.activeElement)) return;
    const target = dialog.querySelector<HTMLElement>("[data-close]") ?? focusables(dialog)[0];
    if (target) target.focus();
    else {
      dialog.tabIndex = -1;
      dialog.focus();
    }
  });
}

function onClose(overlay: HTMLElement): void {
  const opener = openers.get(overlay);
  openers.delete(overlay);
  const active = document.activeElement;
  const lost = !active || active === document.body || overlay.contains(active);
  if (opener && opener.isConnected && lost) opener.focus();
}

/** Watches every dialog on the page. Call once. */
export function setupDialogs(): void {
  new MutationObserver((records) => {
    for (const record of records) {
      const el = record.target;
      if (!(el instanceof HTMLElement) || !el.classList.contains("overlay")) continue;
      if (el.hidden) onClose(el);
      else onOpen(el);
    }
  }).observe(document.body, { attributes: true, attributeFilter: ["hidden"], subtree: true });

  addEventListener(
    "keydown",
    (e) => {
      const overlay = openOverlay();
      if (!overlay) return;
      const dialog = dialogOf(overlay) as HTMLElement;
      if (e.key === "Escape" && dialog.classList.contains("about")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        overlay.hidden = true;
        return;
      }
      if (e.key !== "Tab") return;
      const list = focusables(dialog);
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      const active = document.activeElement;
      if (!dialog.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    },
    true,
  );
}
