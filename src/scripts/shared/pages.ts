/* ORBIT: the pages, in the order of the zoom, then the themes beside it. One list for the menu
   on every page (LevelNav.astro), the warp between levels (warp.ts) and the old addresses. */

export type PageKey =
  | "earth"
  | "solar-system"
  | "stars"
  | "galaxies"
  | "black-holes"
  | "clusters"
  | "universe"
  | "sizes"
  | "calendar"
  | "distances"
  | "theories"
  | "light"
  | "time"
  | "life"
  | "about";

/** A text in Norwegian and English. */
export type Bilingual = readonly [no: string, en: string];

interface Page {
  key: PageKey;
  href: string;
  /** The link in the menu. */
  nav: Bilingual;
  /** The name, as in "back to the Earth". */
  name: Bilingual;
  /** The title card of the warp. */
  title: Bilingual;
  /** A class that gives the menu link its icon. */
  navClass?: string;
  /** Pages on the zoom (and the themes) can be warped to; the order is the order of the zoom. */
  zoom: number | null;
}

export const PAGES: readonly Page[] = [
  {
    key: "earth",
    href: "./",
    nav: ["1 Jorda", "1 Earth"],
    name: ["Jorda", "Earth"],
    title: ["Nivå 1 · Jorda", "Level 1 · Earth"],
    zoom: 1,
  },
  {
    key: "solar-system",
    href: "solar-system.html",
    nav: ["2 Solsystemet", "2 Solar System"],
    name: ["Solsystemet", "The Solar System"],
    title: ["Nivå 2 · Solsystemet", "Level 2 · The Solar System"],
    zoom: 2,
  },
  {
    key: "stars",
    href: "stars.html",
    nav: ["3 Stjernene", "3 Stars"],
    name: ["Stjernene", "The Stars"],
    title: ["Nivå 3 · Stjernene", "Level 3 · The Stars"],
    zoom: 3,
  },
  {
    key: "galaxies",
    href: "galaxies.html",
    nav: ["4 Galaksene", "4 Galaxies"],
    name: ["Galaksene", "The Galaxies"],
    title: ["Nivå 4 · Galaksene", "Level 4 · The Galaxies"],
    zoom: 4,
  },
  {
    key: "clusters",
    href: "clusters.html",
    nav: ["5 Hopene", "5 Clusters"],
    name: ["Hopene", "The Clusters"],
    title: ["Nivå 5 · Hopene", "Level 5 · The Clusters"],
    zoom: 6,
  },
  {
    // The black hole at the centre of the Milky Way sits between the stars and the galaxies in
    // the zoom, but after the clusters in the menu.
    key: "black-holes",
    href: "black-holes.html",
    nav: ["Svarte hull", "Black holes"],
    name: ["Svarte hull", "Black holes"],
    title: ["Svarte hull", "Black holes"],
    navClass: "bh",
    zoom: 5,
  },
  {
    key: "universe",
    href: "universe.html",
    nav: ["6 Universet", "6 Universe"],
    name: ["Universet", "The Universe"],
    title: ["Nivå 6 · Universet", "Level 6 · The Universe"],
    zoom: 7,
  },
  {
    key: "sizes",
    href: "sizes.html",
    nav: ["Størrelser", "Sizes"],
    name: ["Størrelser", "Sizes"],
    title: ["Størrelser", "Sizes"],
    navClass: "sz",
    zoom: 8,
  },
  {
    key: "calendar",
    href: "calendar.html",
    nav: ["Kalenderen", "Calendar"],
    name: ["Kalenderen", "The calendar"],
    title: ["Den kosmiske kalenderen", "The cosmic calendar"],
    navClass: "cal",
    zoom: 9,
  },
  {
    key: "distances",
    href: "distances.html",
    nav: ["Avstandene", "Distances"],
    name: ["Avstandene", "Distances"],
    title: ["Avstandsstigen", "The distance ladder"],
    navClass: "lad",
    zoom: 10,
  },
  {
    key: "theories",
    href: "theories.html",
    nav: ["Teorier", "Theories"],
    name: ["Teorier", "Theories"],
    title: ["Teorier", "Theories"],
    navClass: "th",
    zoom: null,
  },
  {
    key: "light",
    href: "light.html",
    nav: ["Lyset", "Light"],
    name: ["Lyset", "Light"],
    title: ["Lyset", "Light"],
    navClass: "li",
    zoom: null,
  },
  {
    key: "time",
    href: "time.html",
    nav: ["Tiden", "Time"],
    name: ["Tiden", "Time"],
    title: ["Tiden", "Time"],
    navClass: "ti",
    zoom: null,
  },
  {
    key: "life",
    href: "life.html",
    nav: ["Liv i rommet", "Life in space"],
    name: ["Liv i rommet", "Life in space"],
    title: ["Liv i rommet", "Life in space"],
    navClass: "lf",
    zoom: null,
  },
];

/** The pages' old Norwegian addresses, which still lead to the right page. */
export const LEGACY_PAGES: Readonly<Record<string, string>> = {
  "sol.html": "solar-system.html",
  "stjerner.html": "stars.html",
  "galakser.html": "galaxies.html",
  "hoper.html": "clusters.html",
  "svarte-hull.html": "black-holes.html",
  "universet.html": "universe.html",
  "storrelser.html": "sizes.html",
  "kalender.html": "calendar.html",
  "avstander.html": "distances.html",
  "teorier.html": "theories.html",
  "om.html": "about.html",
};

/** The page on the zoom with this number. */
export const pageAtZoom = (zoom: number): Page | undefined => PAGES.find((p) => p.zoom === zoom);
