/* ORBIT, theme: sizes. Your own things: give a name and a size, and the thing takes its place in
   the row, drawn as a ring of its size. They are kept in this browser only. */

import { tr } from "../shared/language.ts";

interface OwnThing {
  name: string;
  /** Across, in metres. */
  size: number;
}

const KEY = "orbit-own-things";
const MOST = 8;

/** Units for the form: name and metres. */
const UNITS: readonly (readonly [string, number])[] = [
  ["µm", 1e-6],
  ["mm", 1e-3],
  ["cm", 1e-2],
  ["m", 1],
  ["km", 1e3],
  [tr("lysår", "light years"), 9.4607e15],
];

/** A name made safe and short: no markup, at most 40 characters. */
export const cleanName = (name: string): string =>
  name
    .replace(/[<>&"]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);

/** Whether a size can go in the row: from a nanometre to the observable universe. */
export const sizeOk = (metres: number): boolean =>
  Number.isFinite(metres) && metres >= 1e-9 && metres <= 8.8e26;

export function loadOwn(): OwnThing[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]") as OwnThing[];
    return list
      .filter((t) => typeof t?.name === "string" && sizeOk(Number(t.size)))
      .slice(0, MOST)
      .map((t) => ({ name: cleanName(t.name) || "?", size: Number(t.size) }));
  } catch {
    return [];
  }
}

function saveOwn(list: readonly OwnThing[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MOST)));
  } catch {
    // Private mode: nothing is kept.
  }
}

/** Lay out the row again, showing `key`. */
const go = (key: string) => {
  const hash = new URLSearchParams(location.hash.slice(1));
  hash.set("thing", key);
  location.hash = hash.toString();
  location.reload();
};

/** The form in its dialog: add a thing, or remove one. The page reloads to lay out the row
    again, showing the thing just added. */
export function setupOwn(): () => void {
  const overlay = document.querySelector("#own") as HTMLElement;
  const form = document.querySelector("#own-form") as HTMLFormElement;
  const name = document.querySelector("#own-name") as HTMLInputElement;
  const amount = document.querySelector("#own-size") as HTMLInputElement;
  const unit = document.querySelector("#own-unit") as HTMLSelectElement;
  const list = document.querySelector("#own-list") as HTMLElement;
  const message = document.querySelector("#own-message") as HTMLElement;
  unit.innerHTML = UNITS.map(
    ([label], i) => `<option value="${i}"${label === "m" ? " selected" : ""}>${label}</option>`,
  ).join("");

  function show(): void {
    const own = loadOwn();
    list.innerHTML = own.length
      ? `<ul>${own
          .map(
            (t, i) =>
              `<li>${t.name} <button type="button" class="btn small ghost" data-own-remove="${i}" aria-label="${tr(`Fjern ${t.name}`, `Remove ${t.name}`)}">${tr("Fjern", "Remove")}</button></li>`,
          )
          .join("")}</ul>`
      : "";
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const own = loadOwn();
    const clean = cleanName(name.value);
    const metres = Number(amount.value.replace(",", ".")) * UNITS[Number(unit.value)][1];
    if (!clean) message.textContent = tr("Gi tingen et navn.", "Give the thing a name.");
    else if (!sizeOk(metres))
      message.textContent = tr(
        "Størrelsen må være fra en nanometer til det observerbare universet.",
        "The size must be from a nanometre to the observable universe.",
      );
    else if (own.length >= MOST)
      message.textContent = tr(
        `Du kan ha ${MOST} egne ting. Fjern en først.`,
        `You can have ${MOST} things of your own. Remove one first.`,
      );
    else {
      saveOwn([...own, { name: clean, size: metres }]);
      go(`own-${own.length}`);
    }
  });
  list.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-own-remove]");
    if (!button) return;
    const own = loadOwn();
    own.splice(Number(button.dataset.ownRemove), 1);
    saveOwn(own);
    go("person");
  });
  overlay.addEventListener("click", (e) => {
    const from = e.target as Element;
    if (from === overlay || from.closest("[data-close]")) overlay.hidden = true;
  });
  return () => {
    message.textContent = "";
    show();
    overlay.hidden = false;
  };
}
