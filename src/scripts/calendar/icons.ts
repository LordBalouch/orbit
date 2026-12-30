/* ORBIT, theme: the cosmic calendar. A small picture for each event, as line drawings on a grid
   of 24 by 24: a burst for the Big Bang, a spiral for a galaxy, a fish, a flower, a ship. The
   same paths are drawn as SVG in the sheets and with Path2D on the floor. */

const PATHS = {
  burst:
    "M12 2v4M12 18v4M2 12h4M18 12h4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6",
  waves: "M4 13a8 8 0 0 1 16 0M7 13a5 5 0 0 1 10 0M10 13a2 2 0 0 1 4 0M3 18h18",
  sparkle: "M12 3c.8 5 2 6.6 7 9c-5 2.4-6.2 4-7 9c-.8-5-2-6.6-7-9c5-2.4 6.2-4 7-9z",
  galaxy:
    "M12 12c0-2 2-3 3.5-2s1.5 4-1 5.5s-6.5 0-7-3.5s2.5-7 7-6.5s7.5 4 6.5 8.5M12 12c0 2-2 3-3.5 2",
  expand:
    "M9 9L4 4M4 4v4M4 4h4M15 15l5 5M20 20v-4M20 20h-4M15 9l5-5M20 4h-4M20 4v4M9 15l-5 5M4 20h4M4 20v-4",
  sun: "M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1",
  moon: "M15 3a9 9 0 1 0 6 12a7 7 0 0 1-6-12z",
  crystal: "M8 3h8l4 6l-8 12L4 9zM4 9h16M8 3l4 18M16 3l-4 18",
  cell: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5",
  bubbles:
    "M8 10a4 4 0 1 0 0 8a4 4 0 1 0 0-8M16 4a3 3 0 1 0 0 6a3 3 0 1 0 0-6M17 14a2 2 0 1 0 0 4a2 2 0 1 0 0-4",
  snow: "M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5",
  trilobite:
    "M12 3c4 0 6 3 6 8s-2.5 10-6 10s-6-5-6-10s2-8 6-8zM6.5 9h11M6.3 12.5h11.4M7 16h10M12 3v18",
  leaf: "M5 19c0-9 6-14 15-15c0 9-5 15-14 15zM5 19l8-8",
  fish: "M2 12c3-5 9-6 14-3l5-4v14l-5-4c-5 3-11 2-14-3zM7 11v.01",
  skull:
    "M12 3a8 8 0 0 0-8 8c0 3 1.5 4.5 3 5.5V20h10v-3.5c1.5-1 3-2.5 3-5.5a8 8 0 0 0-8-8zM9 10.5a1.3 1.3 0 1 0 0 2.6a1.3 1.3 0 1 0 0-2.6M15 10.5a1.3 1.3 0 1 0 0 2.6a1.3 1.3 0 1 0 0-2.6M10 20v-2M14 20v-2",
  dino: "M3 5c2 0 3 1 3.5 3l1.5 5c1.5-2 4.5-2.5 8-2c3 .5 5 2.5 6 5l-3 .5M8 13c0 2 .5 4 .5 7M17 14v6M12.5 13v7M3 5l-.5 1.5",
  flower:
    "M12 3.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M7.5 8a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M16.5 8a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M12 12.5v9M12 18c-2-2-4-2-5-1.5M12 17c2-2 4-2 5-1.5",
  meteor: "M15 9a5 5 0 1 0 0 10a5 5 0 1 0 0-10M11 10L3 2M13 8.5L8 3.5M9.5 12L4.5 7",
  globe: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  paw: "M6 7.5a1.8 2.3 0 1 0 0 4.6a1.8 2.3 0 1 0 0-4.6M10 3.5a1.8 2.3 0 1 0 0 4.6a1.8 2.3 0 1 0 0-4.6M14 3.5a1.8 2.3 0 1 0 0 4.6a1.8 2.3 0 1 0 0-4.6M18 7.5a1.8 2.3 0 1 0 0 4.6a1.8 2.3 0 1 0 0-4.6M12 13c-3 0-5 3-5 5s2 2 5 2s5 0 5-2s-2-5-5-5z",
  bird: "M3 8c4 0 6 2 9 6c3-4 5-6 9-6M12 14l-1.5 3h3z",
  person: "M12 3a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M12 8v7M12 15l-4 6M12 15l4 6M6 11h12",
  hand: "M7 21v-6l-3-4M7 15V5M10 14V3.5M13 14V4M16 15V6M16 15c0 4-2 6-5 6H7",
  axe: "M12 2c-4 5-6 10-6 13a6 6 0 0 0 12 0c0-3-2-8-6-13zM12 8l-2 6l2 3l2-3z",
  fire: "M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6c0 2 1 3 2 3c0-4-1-6 1-9z",
  wheat:
    "M12 22V6M12 6c-2 0-3-2-3-4c2 0 3 2 3 4zM12 6c2 0 3-2 3-4c-2 0-3 2-3 4zM12 11c-2.5 0-4-2-4-4c2.5 0 4 2 4 4zM12 11c2.5 0 4-2 4-4c-2.5 0-4 2-4 4zM12 16c-2.5 0-4-2-4-4c2.5 0 4 2 4 4zM12 16c2.5 0 4-2 4-4c-2.5 0-4 2-4 4z",
  scroll: "M6 3h12v15a3 3 0 0 1-3 3H6a3 3 0 0 1 0-6h9M9 7h6M9 10h6",
  pyramid: "M12 3L2 20h20zM12 3l3 17",
  calendar: "M4 5h16v15H4zM4 9h16M8 3v4M16 3v4",
  wheel:
    "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 3v6M12 15v6M3 12h6M15 12h6",
  ship: "M3 15h18l-3 5H6zM12 15V3M12 4l6 9h-6M12 6L7 13h5",
  telescope: "M3 14l14-7l2 4l-14 7zM10 15l-3 6M12 14l3 7M17 7l1.5-.7",
  orbit:
    "M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M2 12c0-3 4.5-5 10-5s10 2 10 5s-4.5 5-10 5s-10-2-10-5M21 9v.01",
  apple:
    "M12 7c-3-2-8-1-8 5c0 5 3 9 5 9c1 0 2-.5 3-.5s2 .5 3 .5c2 0 5-4 5-9c0-6-5-7-8-5zM12 7c0-2 1-4 3-4",
  book: "M4 4h7a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-7a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h7z",
  rocket:
    "M12 2c4 3 5 8 4 13H8C7 10 8 5 12 2zM8 15l-3 3l3 .5M16 15l3 3l-3 .5M10 19l2 3l2-3M12 8a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3",
  ringed:
    "M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M3 15c-1-2 4-5 9-6.5s10-1.5 10 .5s-4 5-9 6.5s-9.5 1.5-10-.5",
  ripples: "M2 9c2-4 4-4 6 0s4 4 6 0s4-4 6 0M2 15c2-4 4-4 6 0s4 4 6 0s4-4 6 0",
  hexagon: "M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9zM12 8l3.5 2v4L12 16l-3.5-2v-4z",
} as const;

type Icon = keyof typeof PATHS;

const ICON_OF: Readonly<Record<string, Icon>> = {
  "big-bang": "burst",
  background: "waves",
  "first-stars": "sparkle",
  "star-peak": "sparkle",
  reionization: "sparkle",
  betelgeuse: "sparkle",
  jades: "galaxy",
  quasars: "galaxy",
  "gaia-enceladus": "galaxy",
  andromeda: "galaxy",
  "dark-energy": "expand",
  hubble: "expand",
  sun: "sun",
  "red-giant": "sun",
  "white-dwarf": "sun",
  moon: "moon",
  "last-eclipse": "moon",
  phobos: "moon",
  zircon: "crystal",
  "oldest-rocks": "crystal",
  life: "cell",
  nucleus: "cell",
  multicellular: "cell",
  oxygen: "bubbles",
  snowball: "snow",
  "ice-ages": "snow",
  antarctica: "snow",
  cambrian: "trilobite",
  ediacara: "trilobite",
  "land-plants": "leaf",
  forests: "leaf",
  vertebrates: "fish",
  tetrapods: "fish",
  whales: "fish",
  "great-dying": "skull",
  dinosaurs: "dino",
  reptiles: "dino",
  flowers: "flower",
  asteroid: "meteor",
  pangaea: "globe",
  "next-pangaea": "globe",
  oceans: "globe",
  eratosthenes: "globe",
  web: "globe",
  mammals: "paw",
  primates: "paw",
  dog: "paw",
  birds: "bird",
  homo: "person",
  sapiens: "person",
  lucy: "person",
  chimps: "person",
  "out-of-africa": "person",
  spread: "person",
  neanderthals: "person",
  norway: "person",
  art: "hand",
  tools: "axe",
  fire: "fire",
  farming: "wheat",
  writing: "scroll",
  constitution: "scroll",
  pyramid: "pyramid",
  "common-era": "calendar",
  wheel: "wheel",
  vikings: "ship",
  vinland: "ship",
  columbus: "ship",
  copernicus: "orbit",
  relativity: "orbit",
  telescope: "telescope",
  newton: "apple",
  darwin: "book",
  printing: "book",
  sputnik: "rocket",
  "moon-landing": "rocket",
  exoplanet: "ringed",
  "gravitational-waves": "ripples",
  webb: "hexagon",
};

/** The path of an event's picture, on a 24 by 24 grid, or "" if it has none. */
export const iconPath = (key: string): string => {
  const icon = ICON_OF[key];
  return icon ? PATHS[icon] : "";
};

/** An event's picture as inline SVG, drawn in the current text colour. */
export function iconSvg(key: string, className = "cal-icon"): string {
  const path = iconPath(key);
  return path
    ? `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`
    : "";
}
