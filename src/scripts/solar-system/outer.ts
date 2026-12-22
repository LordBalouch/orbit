/* ORBIT, level 2: the far edges of the solar system. The Kuiper belt, where Pluto lives; the
   termination shock, where the solar wind brakes from supersonic speed; the heliopause, where
   the Sun's wind meets the wind between the stars, which the two Voyagers have crossed; and, far
   beyond what this level can show, the Oort cloud, home of the long-period comets. */

import { LOCALE, tr } from "../shared/language.ts";

interface Edge {
  r: number;
  no: string;
  en: string;
  colour: number;
}

/** Distances (AU) of the edges drawn as rings. The heliosphere is not round: it is blunt
    towards where the Sun is heading and drawn out behind; these are the distances where the
    Voyagers crossed, in the nose. */
export const EDGES: readonly Edge[] = [
  { r: 30, no: "Kuiperbeltet begynner", en: "The Kuiper belt begins", colour: 0x22d3ee },
  { r: 50, no: "Kuiperbeltets kant", en: "The edge of the Kuiper belt", colour: 0x22d3ee },
  { r: 90, no: "Sjokkfronten", en: "The termination shock", colour: 0xfbbf24 },
  { r: 120, no: "Heliopausen", en: "The heliopause", colour: 0xf472b6 },
];

/** A ring in the ecliptic of radius r (AU), as x, y, z triples. */
export function ring(r: number, n = 256): Float32Array {
  const out = new Float32Array((n + 1) * 3);
  for (let k = 0; k <= n; k++) {
    const a = (2 * Math.PI * k) / n;
    out.set([r * Math.cos(a), r * Math.sin(a), 0], k * 3);
  }
  return out;
}

/** Light time over r AU, in words. */
export function lightTime(r: number): string {
  const h = (r * 499.004784) / 3600;
  return h < 48
    ? tr(
        `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }).format(h)} lystimer`,
        `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }).format(h)} light hours`,
      )
    : tr(
        `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 }).format(h / 24)} lysdøgn`,
        `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 }).format(h / 24)} light days`,
      );
}

const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

const voyagerRow = (r: number | null, name: string) =>
  r ? `<li><span>${name}</span><small>${nf0.format(r)} AU · ${lightTime(r)}</small></li>` : "";

/** The section «Ytterst ute», with how far the Voyagers are now (AU), if known. */
export function outerHtml(on: boolean, voyager1: number | null, voyager2: number | null): string {
  return `<div class="kicker" style="margin-top:16px">${tr("Ytterst ute", "The far edges")}</div>
    <p>${tr(
      "Bak Neptun ligger Kuiperbeltet med Pluto og tusenvis av isklumper. Ved sjokkfronten, rundt 90 AU, bremser solvinden fra overlydsfart, og ved heliopausen, rundt 120 AU, møter den vinden mellom stjernene. Voyager 1 krysset den i 2012, Voyager 2 i 2018.",
      "Beyond Neptune lies the Kuiper belt, with Pluto and thousands of icy bodies. At the termination shock, about 90 AU out, the solar wind slows from supersonic speed, and at the heliopause, about 120 AU, it meets the wind between the stars. Voyager 1 crossed it in 2012, Voyager 2 in 2018.",
    )}</p>
    <ul class="list">${voyagerRow(voyager1, "Voyager 1")}${voyagerRow(voyager2, "Voyager 2")}</ul>
    <p>${tr(
      "Langt der ute, fra rundt 2 000 til 100 000 AU, tror vi Oortskyen ligger: milliarder av kometer som sola så vidt holder på. Ingen har sett den; vi vet om den fordi kometene med de lengste banene kommer derfra, fra alle kanter. Voyager 1 når den indre kanten om rundt 300 år. Noen astronomer mener en ukjent «Planet Ni» går i bane flere hundre AU ute og forklarer hvordan banene i Kuiperbeltet klumper seg; den er ikke funnet.",
      "Far out there, from about 2,000 to 100,000 AU, we think the Oort cloud lies: billions of comets the Sun barely holds on to. No one has seen it; we know of it because the comets with the longest orbits come from there, from every side. Voyager 1 reaches its inner edge in about 300 years. Some astronomers think an unknown «Planet Nine» orbits several hundred AU out and explains how the orbits in the Kuiper belt cluster; it has not been found.",
    )}</p>
    <button type="button" class="btn" data-act="outer" aria-pressed="${on}">${on ? tr("Skjul grensene", "Hide the edges") : tr("Vis grensene", "Show the edges")}</button>`;
}
