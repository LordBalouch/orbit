/* ORBIT level 4: «Jernet i blodet ditt». Where the elements up to uranium were made, after
   Jennifer Johnson's periodic table of origins (Science, 2019), cut down to the main source or
   two for each: the Big Bang, exploding massive stars, exploding white dwarfs, dying low-mass
   stars (their slow neutron captures), merging neutron stars (the rapid ones, as in Johnson's
   chart; some may come from rare kinds of supernova instead), and cosmic rays splitting heavier
   atoms. Technetium, promethium and polonium to actinium have no stable forms. The slider runs
   the Milky Way's history: the Big Bang at once, massive stars after about 0.1 billion years,
   cosmic rays once there is carbon to split (0.3), neutron star mergers after their slow
   spiral-in (0.5), white dwarfs (1) and low-mass stars (1.5), so the table fills in the order the
   sources woke up. */

import { LOCALE, tr } from "../shared/language.ts";

type Source = "B" | "M" | "W" | "L" | "N" | "C" | "X";

const SYMBOLS =
  "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U".split(
    " ",
  );

/** Main source, and others where they are a big share, for Z = 1…92. */
const ORIGINS =
  "B B LCB C C LM L M ML M M M M MW M MW M MW M MW M MW WM WM W MW MW WM M M ML ML M M M ML ML L L L L LN X NL N NL N LN LN LN N N N N N L L L LN LN X N N N N N N N N NL N LN NL LN N N N N N L L L L X X X X X X N X N".split(
    " ",
  );

const STARTS: Record<Source, number> = { B: 0, M: 0.1, C: 0.3, N: 0.5, W: 1, L: 1.5, X: 99 };

const COLOURS: Record<Source, string> = {
  B: "#60a5fa",
  M: "#f87171",
  W: "#facc15",
  L: "#4ade80",
  N: "#c084fc",
  C: "#f472b6",
  X: "#475569",
};

function sourceName(s: Source): string {
  switch (s) {
    case "B":
      return tr("Big Bang", "the Big Bang");
    case "M":
      return tr("eksploderende massive stjerner", "exploding massive stars");
    case "W":
      return tr("eksploderende hvite dverger", "exploding white dwarfs");
    case "L":
      return tr("døende lette stjerner", "dying low-mass stars");
    case "N":
      return tr("kolliderende nøytronstjerner", "merging neutron stars");
    case "C":
      return tr("kosmisk stråling som knuser atomer", "cosmic rays splitting atoms");
    default:
      return tr("ingen stabile former, bare kortlivede", "no stable forms, only short-lived ones");
  }
}

/** What the body needs, by atomic number. */
const BODY = new Set([
  1, 6, 7, 8, 9, 11, 12, 15, 16, 17, 19, 20, 24, 25, 26, 27, 29, 30, 34, 42, 53,
]);

/** The sources of element Z. */
export const sourcesOf = (z: number): Source[] => ORIGINS[z - 1].split("") as Source[];

export const symbolOf = (z: number): string => SYMBOLS[z - 1];

/** Whether any source of element Z is working by `gyr` billion years after the Big Bang. */
export const madeBy = (z: number, gyr: number): boolean =>
  sourcesOf(z).some((s) => STARTS[s] <= gyr);

/** Row and column (both from 1) in the table, lanthanides and actinides in rows 9 and 10. */
export function cellOf(z: number): [number, number] {
  if (z === 1) return [1, 1];
  if (z === 2) return [1, 18];
  const short = (start: number, row: number): [number, number] | null => {
    if (z < start || z > start + 7) return null;
    const i = z - start;
    return [row, i < 2 ? i + 1 : i + 11];
  };
  const small = short(3, 2) ?? short(11, 3);
  if (small) return small;
  if (z <= 36) return [4, z - 18];
  if (z <= 54) return [5, z - 36];
  if (z <= 56) return [6, z - 54];
  if (z <= 70) return [9, z - 54];
  if (z <= 86) return [6, z - 68];
  if (z <= 88) return [7, z - 86];
  return [10, z - 86];
}

const CELL = 16;

function tableSvg(gyr: number, picked: number, body: boolean): string {
  const cells: string[] = [];
  for (let z = 1; z <= 92; z++) {
    const [row, col] = cellOf(z);
    const x = 6 + (col - 1) * CELL;
    const y = 4 + (row - 1) * CELL + (row >= 9 ? 6 : 0);
    const made = madeBy(z, gyr);
    const [main] = sourcesOf(z);
    const working = sourcesOf(z).find((q) => STARTS[q] <= gyr) ?? main;
    const fill = made || main === "X" ? COLOURS[working] : "#0b1220";
    const ring = z === picked ? " picked" : body && BODY.has(z) ? " body" : "";
    cells.push(
      `<g data-act="element" data-z="${z}" class="el-cell${ring}"><rect x="${x}" y="${y}" width="${CELL - 1.5}" height="${CELL - 1.5}" rx="2" fill="${fill}" opacity="${made || main === "X" ? 0.85 : 1}"/><text x="${x + (CELL - 1.5) / 2}" y="${y + 10.5}" text-anchor="middle" class="el-sym${made ? "" : " dim"}">${symbolOf(z)}</text></g>`,
    );
  }
  return `<svg class="el-table" viewBox="0 0 300 176" role="img" aria-label="${tr("Periodesystemet farget etter hvor grunnstoffene ble laget", "The periodic table coloured by where the elements were made")}">${cells.join("")}</svg>`;
}

function keyHtml(): string {
  return (["B", "M", "W", "L", "N", "C"] as Source[])
    .map(
      (s) => `<span class="el-key"><i style="background:${COLOURS[s]}"></i>${sourceName(s)}</span>`,
    )
    .join("");
}

/** The part that changes with time, choice and the body button. */
export function elementsOut(gyr: number, picked: number, body: boolean): string {
  const one = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
  let made = 0;
  for (let z = 1; z <= 92; z++) if (madeBy(z, gyr)) made++;
  const src = sourcesOf(picked);
  const names = src.map(sourceName);
  const from =
    names.length > 2
      ? `${names.slice(0, -1).join(", ")}${tr(" og ", " and ")}${names[names.length - 1]}`
      : names.join(tr(" og ", " and "));
  const when =
    src[0] === "X"
      ? "–"
      : `${one.format(Math.min(...src.map((s) => STARTS[s])))} ${tr("milliarder år etter Big Bang", "billion years after the Big Bang")}`;
  return `${tableSvg(gyr, picked, body)}<div class="el-keys">${keyHtml()}</div><table class="travel">
    <tr><td>${tr("Tid", "Time")}</td><td>${one.format(gyr)} ${tr("milliarder år etter Big Bang", "billion years after the Big Bang")}</td></tr>
    <tr><td>${tr("Grunnstoffer som finnes", "Elements around")}</td><td>${made} ${tr("av", "of")} 92</td></tr>
    <tr><td>${symbolOf(picked)} (${picked})</td><td>${from}</td></tr>
    <tr><td>${tr("Første gang", "First time")}</td><td>${when}</td></tr></table>`;
}

/** The box. */
export function elementsHtml(gyr: number, picked: number, body: boolean): string {
  return `<div class="kicker spaced">${tr("Jernet i blodet ditt", "The iron in your blood")}</div>
    <p class="muted">${tr(
      "Hvert atom i kroppen din, bortsett fra hydrogenet, ble laget i stjerner som levde og døde før sola. Dra i tiden og se periodesystemet fylles opp etter hvert som kildene kom i gang. Trykk på et grunnstoff.",
      "Every atom in your body apart from the hydrogen was made in stars that lived and died before the Sun. Drag time and watch the periodic table fill in as the sources got going. Tap an element.",
    )}</p>
    <label class="roche-slider"><span>${tr("Tid etter Big Bang", "Time after the Big Bang")}</span><input type="range" min="0" max="13.8" step="0.1" value="${gyr}" data-elements/></label>
    <div class="row life-presets"><button type="button" class="btn" data-act="elements-body" aria-pressed="${body}">${tr("Vis det kroppen trenger", "Show what the body needs")}</button></div>
    <div data-elements-out>${elementsOut(gyr, picked, body)}</div>
    <p class="note">${tr(
      "Forenklet etter Jennifer Johnsons periodesystem over opprinnelse (Science, 2019): her står bare hovedkilden eller de to største. Jernet i blodet ditt kom omtrent halvt om halvt fra eksploderende massive stjerner og hvite dverger. Gullet i en ring kom trolig fra nøytronstjerner som kolliderte, slik GW170817 viste i 2017.",
      "Simplified from Jennifer Johnson's periodic table of origins (Science, 2019): only the main source or the two biggest are shown. The iron in your blood came roughly half and half from exploding massive stars and white dwarfs. The gold in a ring probably came from colliding neutron stars, as GW170817 showed in 2017.",
    )}</p>`;
}
