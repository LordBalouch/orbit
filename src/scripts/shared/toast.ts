/* A short message at the bottom of the screen that fades after a few seconds. */

const SHOWN_MS = 3200;
let timer = 0;

export function toast(text: string): void {
  let el = document.querySelector<HTMLElement>(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    document.body.append(el);
  }
  el.textContent = text;
  el.classList.add("on");
  clearTimeout(timer);
  const shown = el;
  timer = window.setTimeout(() => shown.classList.remove("on"), SHOWN_MS);
}
