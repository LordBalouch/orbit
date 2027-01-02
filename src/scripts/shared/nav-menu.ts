/* The menu button on narrow screens: it opens and closes the levels and themes, and Escape or a
   click outside closes them again. */

for (const button of document.querySelectorAll<HTMLButtonElement>(".nav-toggle")) {
  const menu = document.getElementById(button.getAttribute("aria-controls") ?? "");
  if (!menu) continue;
  const set = (open: boolean) => {
    button.setAttribute("aria-expanded", String(open));
    menu.classList.toggle("open", open);
  };
  button.addEventListener("click", () => set(button.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !menu.classList.contains("open")) return;
    set(false);
    button.focus();
  });
  document.addEventListener("click", (e) => {
    const target = e.target as Node;
    if (!button.contains(target) && !menu.contains(target)) set(false);
  });
}
