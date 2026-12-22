/* ORBIT, level 2: how the solar system formed, in six steps, each marked with how sure the
   science is (the same four marks as the theories page). The drawings in space are sketches,
   not measurements: the cloud, the disc with the snow line, Jupiter, the «Grand Tack» path, the
   giant planets before and after the shuffle of the Nice model. */

import { tr } from "../shared/language.ts";
import { ring } from "./outer.ts";

type Support = "solid" | "open" | "interpretation" | "speculative";

interface Sketch {
  pts: Float32Array;
  color: number;
  opacity: number;
}

interface Step {
  no: [string, string, string];
  en: [string, string, string];
  support: Support;
  /** How far out the camera stands (AU). */
  view: number;
  draw: () => Sketch[];
}

/** A spiral from radius r0 to r1 (AU) over `turns` turns, with the radius changing by a fixed
    factor each turn. */
export function spiral(r0: number, r1: number, turns: number, n = 600, phase = 0): Float32Array {
  const out = new Float32Array((n + 1) * 3);
  for (let k = 0; k <= n; k++) {
    const f = k / n;
    const r = r0 * (r1 / r0) ** f;
    const a = phase + 2 * Math.PI * turns * f;
    out.set([r * Math.cos(a), r * Math.sin(a), 0], k * 3);
  }
  return out;
}

const SNOW = 2.7;
const rings = (rs: readonly number[], color: number, opacity: number): Sketch[] =>
  rs.map((r) => ({ pts: ring(r, 160), color, opacity }));

export const STEPS: readonly Step[] = [
  {
    no: [
      "Skya",
      "for 4,6 milliarder år siden",
      "En sky av gass og støv faller sammen under sin egen tyngde, kanskje dyttet av en supernova i nærheten. Det meste havner i midten og blir sola, og skya begynner å snurre fortere jo mer den trekker seg sammen.",
    ],
    en: [
      "The cloud",
      "4.6 billion years ago",
      "A cloud of gas and dust collapses under its own weight, perhaps pushed by a nearby supernova. Most of it ends up in the middle and becomes the Sun, and the cloud spins faster the more it shrinks.",
    ],
    support: "solid",
    view: 160,
    draw: () => [
      { pts: spiral(80, 0.5, 3.5), color: 0xfdba74, opacity: 0.55 },
      { pts: spiral(80, 0.5, 3.5, 600, Math.PI), color: 0xfdba74, opacity: 0.55 },
    ],
  },
  {
    no: [
      "Skiva og snøgrensen",
      "den første millionen år",
      "Resten flater ut til en snurrende skive rundt den unge sola. Innenfor snøgrensen, rundt 2,7 AU der asteroidebeltet ligger i dag, er det for varmt for is, så bare stein og metall klumper seg sammen: der blir steinplanetene til. Utenfor fryser vannet, og det blir mye mer å bygge av.",
    ],
    en: [
      "The disc and the snow line",
      "the first million years",
      "The rest flattens into a spinning disc round the young Sun. Inside the snow line, about 2.7 AU where the asteroid belt is today, it is too warm for ice, so only rock and metal clump together: there the rocky planets form. Beyond it water freezes, and there is far more to build with.",
    ],
    support: "solid",
    view: 14,
    draw: () => [
      ...rings([0.4, 0.7, 1, 1.4, 1.9, 2.3], 0xfb923c, 0.35),
      ...rings([3.3, 4.2, 5.4, 7, 9, 12, 16, 22], 0x93c5fd, 0.35),
      { pts: ring(SNOW, 200), color: 0x38bdf8, opacity: 1 },
    ],
  },
  {
    no: [
      "Jupiter først",
      "1 til 5 millioner år",
      "Like utenfor snøgrensen vokser Jupiter fort og fanger gass, på bare noen millioner år. Meteoritter viser to «smaker» av stoff, fra innenfor og utenfor, som holdt seg adskilt tidlig. Mange tolker det som at den unge Jupiter delte skiva i to.",
    ],
    en: [
      "Jupiter first",
      "1 to 5 million years",
      "Just beyond the snow line Jupiter grows fast and gathers gas, in only a few million years. Meteorites show two «flavours» of material, from inside and outside, kept apart early on. Many read this as the young Jupiter splitting the disc in two.",
    ],
    support: "interpretation",
    view: 14,
    draw: () => [
      { pts: ring(SNOW, 200), color: 0x38bdf8, opacity: 0.6 },
      { pts: ring(3.5, 200), color: 0xfdba74, opacity: 1 },
    ],
  },
  {
    no: [
      "Den store vendingen",
      "et forslag",
      "En idé kalt «Grand Tack»: Jupiter vandret innover til omtrent der Mars går i dag, og snudde da Saturn tok den igjen. Det kan forklare hvorfor Mars er så liten og asteroidebeltet så blandet. Andre modeller forklarer det samme uten vendingen.",
    ],
    en: [
      "The Grand Tack",
      "a proposal",
      "An idea called the «Grand Tack»: Jupiter wandered inwards to about where Mars orbits today, and turned back when Saturn caught up. It could explain why Mars is so small and the asteroid belt so mixed. Other models explain the same without the tack.",
    ],
    support: "open",
    view: 14,
    draw: () => [
      { pts: spiral(3.5, 1.5, 5), color: 0xfdba74, opacity: 0.9 },
      { pts: spiral(1.5, 5.4, 5, 600, 10 * Math.PI), color: 0xfbbf24, opacity: 0.9 },
    ],
  },
  {
    no: [
      "Kjempene stokkes om",
      "noen hundre millioner år",
      "I Nice-modellen lå de fire kjempene tettere i starten (rosa ringer). En ustabil periode spredte dem ut til der de går i dag, og kastet isklumper i alle retninger: ut til Kuiperbeltet og Oortskyen, og inn mot de indre planetene. Når det skjedde, er det strid om.",
    ],
    en: [
      "The giants shuffle",
      "a few hundred million years",
      "In the Nice model the four giants started closer together (pink rings). An unstable spell spread them out to where they orbit today, and flung icy bodies everywhere: out to the Kuiper belt and the Oort cloud, and in towards the inner planets. When it happened is disputed.",
    ],
    support: "open",
    view: 70,
    draw: () => [
      ...rings([5.5, 8.2, 11.5, 14.2], 0xf472b6, 0.9),
      ...rings([5.2, 9.5, 19.2, 30.1], 0x67e8f9, 0.5),
    ],
  },
  {
    no: [
      "Månen blir til",
      "for 4,5 milliarder år siden",
      "En klode på størrelse med Mars, kalt Theia, traff den unge jorda. Ruskene la seg i en ring rundt jorda og samlet seg til månen. Det er den ledende forklaringen; detaljene, som hvorfor jorda og månen er så like i kjemi, er fortsatt uavklart.",
    ],
    en: [
      "The Moon forms",
      "4.5 billion years ago",
      "A world the size of Mars, called Theia, hit the young Earth. The debris settled into a ring round the Earth and gathered into the Moon. It is the leading explanation; the details, such as why the Earth and the Moon are so alike in chemistry, are still open.",
    ],
    support: "interpretation",
    view: 0,
    draw: () => [],
  },
];

const SUPPORT: Record<Support, () => string> = {
  solid: () => tr("Godt underbygd", "Well supported"),
  open: () => tr("Uavklart", "Open question"),
  interpretation: () => tr("Tolkning", "Interpretation"),
  speculative: () => tr("Spekulativt", "Speculative"),
};

/** The section «Hvordan solsystemet ble til»: a button per step, and the text of the one shown
    (`on`, or −1). */
export function formationHtml(on: number): string {
  const buttons = STEPS.map(
    (s, k) =>
      `<button type="button" data-act="form" data-k="${k}" aria-pressed="${on === k}">${k + 1}</button>`,
  ).join("");
  const s = STEPS[on];
  const body = s
    ? `<p><b>${tr(s.no[0], s.en[0])}</b>, ${tr(s.no[1], s.en[1])}. <span class="sure" data-s="${s.support}">${SUPPORT[s.support]()}</span></p><p>${tr(s.no[2], s.en[2])}</p>`
    : `<p>${tr(
        "Seks steg fra en sky av gass til planetene vi har i dag. Hvert steg er merket med hvor sikker forskningen er, og tegningene i rommet er skisser.",
        "Six steps from a cloud of gas to the planets we have today. Each step is marked with how sure the science is, and the drawings in space are sketches.",
      )}</p>`;
  return `<div class="kicker" style="margin-top:16px">${tr("Hvordan solsystemet ble til", "How the solar system formed")}</div>
    <div class="seg tabs" role="group">${buttons}</div>
    ${body}`;
}
