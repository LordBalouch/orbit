/* ORBIT level 4: «Gaia-Enceladus». In 2018 the Gaia satellite gave the speeds of millions of
   stars near the Sun. Plotted as speed out from the centre (v_R) against speed round it (v_φ),
   most stars sit in the disk, going round at about 220 km/s. But many old halo stars hardly go
   round at all and swing far in and out: a long, thin cloud, «the sausage» (Belokurov et al.
   2018). Helmi et al. (2018) showed they came from one galaxy that crashed into the Milky Way
   8–11 billion years ago, and named it Gaia-Enceladus, after a giant born of Gaia in Greek myth.
   The points here are drawn to look like the real plot, not taken from the catalogue. */

import { tr } from "../shared/language.ts";

type Two = [string, string];

/** Where the points are drawn from: the same each time. */
function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function gauss(next: () => number): number {
  return Math.sqrt(-2 * Math.log(next() + 1e-12)) * Math.cos(2 * Math.PI * next());
}

type Kind = "disk" | "halo" | "sausage";

/** Speed out from the centre and speed round it, km/s, and where the star belongs. */
export const STARS: [vR: number, vPhi: number, kind: Kind][] = (() => {
  const next = random(17);
  const out: [number, number, Kind][] = [];
  for (let i = 0; i < 420; i++) out.push([gauss(next) * 40, 215 + gauss(next) * 30, "disk"]);
  for (let i = 0; i < 160; i++) out.push([gauss(next) * 110, 40 + gauss(next) * 90, "halo"]);
  for (let i = 0; i < 260; i++) out.push([gauss(next) * 150, gauss(next) * 22, "sausage"]);
  return out;
})();

/** How stretched a group of stars is: spread in v_R over spread in v_φ. */
export function stretch(kind: Kind): number {
  const group = STARS.filter((s) => s[2] === kind);
  const spread = (k: 0 | 1) => {
    const mean = group.reduce((a, s) => a + s[k], 0) / group.length;
    return Math.sqrt(group.reduce((a, s) => a + (s[k] - mean) ** 2, 0) / group.length);
  };
  return spread(0) / spread(1);
}

function plotSvg(lit: boolean): string {
  const W = 300;
  const H = 210;
  const L = 30;
  const B = H - 26;
  const x = (v: number) => L + ((v + 400) / 800) * (W - L - 6);
  const y = (v: number) => B - ((v + 150) / 450) * (B - 8);
  const dots = STARS.filter(([vR, vPhi]) => Math.abs(vR) < 400 && vPhi > -150 && vPhi < 300)
    .map(
      ([vR, vPhi, kind]) =>
        `<circle cx="${x(vR).toFixed(1)}" cy="${y(vPhi).toFixed(1)}" r="1.6" class="${lit && kind === "sausage" ? "enc-lit" : "enc-dot"}"/>`,
    )
    .join("");
  const ticksX = [-300, 0, 300]
    .map((v) => `<text x="${x(v)}" y="${H - 12}" text-anchor="middle" class="rc-tick">${v}</text>`)
    .join("");
  const ticksY = [0, 200]
    .map(
      (v) =>
        `<text x="${L - 4}" y="${y(v) + 3}" text-anchor="end" class="rc-tick">${v}</text><line x1="${L}" x2="${W - 6}" y1="${y(v)}" y2="${y(v)}" class="enc-grid"/>`,
    )
    .join("");
  return `<svg class="enc-plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Farten til stjerner nær Sola", "The speeds of stars near the Sun")}">
    ${ticksY}${dots}${ticksX}
    <text x="${(L + W) / 2}" y="${H - 1}" text-anchor="middle" class="rc-tick">${tr("fart inn og ut, km/s", "speed in and out, km/s")}</text>
    <text x="${L + 4}" y="${y(215) - 12}" class="rc-tick">${tr("skiva", "the disk")}</text>
    ${lit ? `<text x="${x(190)}" y="${y(-60)}" class="rc-tick enc-label">${tr("«pølsa»", "«the sausage»")}</text>` : ""}</svg>`;
}

/** Galaxies the Milky Way has eaten or is eating, oldest first. */
const MERGERS: [when: Two, name: string, about: Two][] = [
  [
    ["for ~11 mrd. år siden", "~11 billion years ago"],
    "Kraken / Heracles",
    [
      "Funnet i 2019–2021 i kulehoper og stjerner nær sentrum. Kanskje den største av alle.",
      "Found in 2019–2021 in globular clusters and stars near the centre. Perhaps the biggest of all.",
    ],
  ],
  [
    ["for 8–11 mrd. år siden", "8–11 billion years ago"],
    "Gaia-Enceladus",
    [
      "Kanskje en firedel av Melkeveiens masse den gangen. Blåste opp den tykke skiva og ga de fleste gamle stjernene i den indre haloen.",
      "Perhaps a quarter of the Milky Way's mass at the time. Puffed up the thick disk and gave most of the old stars in the inner halo.",
    ],
  ],
  [
    ["for ~9 mrd. år siden", "~9 billion years ago"],
    "Sequoia",
    [
      "En mindre galakse som gikk rundt feil vei. Stjernene går fortsatt mot strømmen.",
      "A smaller galaxy that went round the wrong way. Its stars still go against the flow.",
    ],
  ],
  [
    ["fra ~6 mrd. år siden", "from ~6 billion years ago"],
    "Sagittarius",
    [
      "Blir revet i stykker nå. Passeringene kan ha satt i gang utbrudd av stjernefødsel i skiva.",
      "Being torn apart now. Its passes may have set off bursts of star birth in the disk.",
    ],
  ],
  [
    ["nå", "now"],
    tr("De magellanske skyene", "The Magellanic Clouds"),
    [
      "På sin første tur innover. Krasjer om rundt 2,5 milliarder år.",
      "On their first way in. Crash in about 2.5 billion years.",
    ],
  ],
];

/** The box. */
export function enceladusHtml(lit: boolean): string {
  return `<div class="kicker spaced">${tr("Gaia-Enceladus", "Gaia-Enceladus")}</div>
    <p class="muted">${tr(
      "I 2018 ga Gaia farten til millioner av stjerner nær Sola. De fleste går rundt med skiva. Men mange gamle stjerner går nesten ikke rundt i det hele tatt, bare rett inn og ut. De kom fra én galakse som krasjet inn i Melkeveien for 8–11 milliarder år siden.",
      "In 2018 Gaia gave the speeds of millions of stars near the Sun. Most go round with the disk. But many old stars hardly go round at all, just straight in and out. They came from one galaxy that crashed into the Milky Way 8–11 billion years ago.",
    )}</p>
    <div data-enceladus-out>${plotSvg(lit)}</div>
    <div class="row life-presets"><button type="button" class="btn ghost" data-act="enceladus" aria-pressed="${lit}">${tr("Fremhev Gaia-Enceladus", "Pick out Gaia-Enceladus")}</button></div>
    <p class="note">${tr(
      "Fart rundt sentrum oppover, fart inn og ut bortover. Punktene er tegnet for å ligne det virkelige diagrammet. Navnet er fra gresk mytologi: Enkelados var en kjempe, sønn av Gaia.",
      "Speed round the centre upwards, speed in and out across. The points are drawn to look like the real plot. The name is from Greek myth: Enceladus was a giant, son of Gaia.",
    )}</p>
    <div class="enc-head">${tr("Melkeveiens måltider", "The Milky Way's meals")}</div>
    <table class="travel enc-meals">${MERGERS.map(([when, name, about]) => `<tr><td>${tr(when[0], when[1])}</td><td><strong>${name}</strong><br><span class="muted">${tr(about[0], about[1])}</span></td></tr>`).join("")}</table>`;
}

/** The plot alone, for the button. */
export const enceladusOut = plotSvg;
