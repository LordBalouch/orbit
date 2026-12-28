/* ORBIT, theme: sizes. Your own scale: let one thing be something in your hand, a football say,
   and every other thing shrinks or grows by the same factor, each named with the everyday thing
   it is closest to. */

import { tr } from "../shared/language.ts";
import { ratioText } from "./compare.ts";
import { sizeText, type Thing } from "./things.ts";

/** Everyday things to set the scale with and to name the results by: size in metres, then the
    name in Norwegian and English. */
const EVERYDAY: readonly (readonly [number, string, string])[] = [
  [1e-6, "en bakterie", "a bacterium"],
  [7e-5, "tykkelsen av et hårstrå", "the width of a hair"],
  [5e-4, "et sandkorn", "a grain of sand"],
  [2e-3, "et knappenålshode", "a pinhead"],
  [5e-3, "et pepperkorn", "a peppercorn"],
  [1.6e-2, "en klinkekule", "a marble"],
  [4.3e-2, "en golfball", "a golf ball"],
  [6.7e-2, "en tennisball", "a tennis ball"],
  [0.22, "en fotball", "a football"],
  [0.7, "en badeball", "a beach ball"],
  [1.75, "et menneske", "a person"],
  [12, "en buss", "a bus"],
  [105, "en fotballbane", "a football pitch"],
  [330, "Eiffeltårnet", "the Eiffel Tower"],
  [2469, "Galdhøpiggen", "Galdhøpiggen"],
  [4e4, "Oslo på tvers", "Oslo across"],
  [1.778e6, "Norge på langs", "Norway end to end"],
  [1.2742e7, "Jorda", "the Earth"],
];

interface ScaledRow {
  thing: Thing;
  size: number;
  /** The everyday thing it is near, or "" when none is within a factor of two. */
  like: string;
}

/** Every thing at the scale where `reference` is `size` metres across. */
export function scaledRows(things: readonly Thing[], reference: Thing, size: number): ScaledRow[] {
  const factor = size / reference.size;
  return things.map((thing) => {
    const scaled = thing.size * factor;
    let like = "";
    let gap = Math.log(2);
    for (const [s, no, en] of EVERYDAY) {
      const g = Math.abs(Math.log(scaled / s));
      if (g < gap) {
        gap = g;
        like = tr(no, en);
      }
    }
    return { thing, size: scaled, like };
  });
}

/** A scaled size in words, with a word for the ones too small to see. */
export function scaledText(row: ScaledRow): string {
  // Two digits are plenty for a model in your hand.
  const size = sizeText(row.size, true);
  if (row.size < 5e-5) return tr(`${size}, for lite til å se`, `${size}, too small to see`);
  return row.like ? `${size}, ${tr("som", "like")} ${row.like}` : size;
}

/** The dialog: pick a thing and what it should be, and read the rest off a table. */
export function setupScale(things: readonly Thing[], pick: (i: number) => void): () => void {
  const overlay = document.querySelector("#scale") as HTMLElement;
  const thingPicker = document.querySelector("#scale-thing") as HTMLSelectElement;
  const objectPicker = document.querySelector("#scale-object") as HTMLSelectElement;
  const intro = document.querySelector("#scale-text") as HTMLElement;
  const table = document.querySelector("#scale-table") as HTMLElement;
  thingPicker.innerHTML = things
    .map((t, i) => `<option value="${i}"${t.key === "sun" ? " selected" : ""}>${t.name}</option>`)
    .join("");
  objectPicker.innerHTML = EVERYDAY.map(
    ([s, no, en], i) =>
      `<option value="${i}"${s === 0.22 ? " selected" : ""}>${tr(no, en)} (${sizeText(s)})</option>`,
  ).join("");

  function draw(): void {
    const reference = things[Number(thingPicker.value)];
    const [size, no, en] = EVERYDAY[Number(objectPicker.value)];
    const factor = size / reference.size;
    const how =
      factor < 1
        ? tr(`${ratioText(1 / factor)} ganger mindre`, `${ratioText(1 / factor)} times smaller`)
        : tr(`${ratioText(factor)} ganger større`, `${ratioText(factor)} times bigger`);
    intro.textContent = tr(
      `La ${reference.name.toLowerCase()} være ${no}. Da blir alt ${how}:`,
      `Let ${reference.name.replace(/^(A|An|The) /, (m) => m.toLowerCase())} be ${en}. Then everything is ${how}:`,
    );
    table.innerHTML = `<table class="sz-units"><tbody>${scaledRows(things, reference, size)
      .map(
        (row, i) =>
          `<tr${row.thing === reference ? ' class="on"' : ""}><td><button type="button" class="link" data-scale-go="${i}">${row.thing.name}</button></td><td>${scaledText(row)}</td></tr>`,
      )
      .join("")}</tbody></table>`;
  }
  thingPicker.addEventListener("change", draw);
  objectPicker.addEventListener("change", draw);
  overlay.addEventListener("click", (e) => {
    const from = e.target as Element;
    const go = from.closest<HTMLElement>("[data-scale-go]");
    if (go) {
      overlay.hidden = true;
      pick(Number(go.dataset.scaleGo));
    } else if (from === overlay || from.closest("[data-close]")) overlay.hidden = true;
  });
  return () => {
    overlay.hidden = false;
    draw();
  };
}
