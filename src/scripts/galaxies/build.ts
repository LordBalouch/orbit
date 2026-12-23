/* ORBIT level 4: «Bygg en galakse». Two sliders and a button: how much of the galaxy sits in the
   round bulge, how much gas is left to make new stars, and whether it has merged with one as big
   as itself. Out comes a type on Hubble's tuning fork, drawn on a canvas: arms that open up as
   the bulge shrinks, blue young stars and pink gas clouds while there is gas, red and old when it
   is gone, and a smooth ball after a big collision. A sketch, not a simulation. */

import { tr } from "../shared/language.ts";

type Two = [string, string];

interface Build {
  bulge: number;
  gas: number;
  merged: boolean;
}

type GalaxyType = "E" | "S0" | "Sa" | "Sb" | "Sc" | "Irr";

/** The type a galaxy like this would get. */
export function buildType(b: Build): GalaxyType {
  if (b.merged) return "E";
  if (b.gas < 0.05) return b.bulge < 0.1 ? "E" : "S0";
  if (b.bulge >= 0.45) return "Sa";
  if (b.bulge >= 0.2) return "Sb";
  if (b.bulge >= 0.07 || b.gas < 0.3) return "Sc";
  return "Irr";
}

const ABOUT: Record<GalaxyType, { name: Two; like: Two; text: Two }> = {
  E: {
    name: ["Elliptisk", "Elliptical"],
    like: ["som M87 i Virgohopen", "like M87 in the Virgo Cluster"],
    text: [
      "En kule av gamle stjerner som går i alle retninger. En stor kollisjon river skivene i stykker, og gassen brukes opp i ett stort utbrudd av stjerner.",
      "A ball of old stars going every which way. A big collision tears the disks apart, and the gas is used up in one big burst of stars.",
    ],
  },
  S0: {
    name: ["Linseformet", "Lenticular"],
    like: ["som Spindelgalaksen NGC 5866", "like the Spindle Galaxy NGC 5866"],
    text: [
      "En skive uten armer. Gassen er brukt opp eller blåst bort, så ingen nye stjerner lyser opp armene.",
      "A disk without arms. The gas is used up or blown away, so no new stars light up the arms.",
    ],
  },
  Sa: {
    name: ["Tett spiral", "Tight spiral"],
    like: ["som Sombreroen M104", "like the Sombrero M104"],
    text: [
      "Stor bule og armer som ligger tett rundt den.",
      "A big bulge and arms wound tightly round it.",
    ],
  },
  Sb: {
    name: ["Spiral", "Spiral"],
    like: ["som Andromeda og Melkeveien", "like Andromeda and the Milky Way"],
    text: [
      "Middels bule og tydelige armer der nye stjerner fødes.",
      "A middling bulge and clear arms where new stars are born.",
    ],
  },
  Sc: {
    name: ["Åpen spiral", "Open spiral"],
    like: ["som Triangelgalaksen", "like Triangulum"],
    text: ["Liten bule, løse armer og mye gass.", "A small bulge, loose arms and plenty of gas."],
  },
  Irr: {
    name: ["Uregelmessig", "Irregular"],
    like: ["som Den store magellanske sky", "like the Large Magellanic Cloud"],
    text: [
      "Nesten ingen bule og mye gass, men for lite til å holde orden på en skive. Stjerner fødes i klumper her og der.",
      "Almost no bulge and much gas, but too little to keep a disk in order. Stars are born in clumps here and there.",
    ],
  },
};

/** A small fixed random sequence, so the same galaxy is drawn the same way every time. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function gauss(r: () => number): number {
  return Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
}

const PITCH: Record<GalaxyType, number> = { E: 0, S0: 0, Sa: 9, Sb: 15, Sc: 24, Irr: 0 };

export function paintBuild(ctx: CanvasRenderingContext2D, b: Build, size: number): void {
  const type = buildType(b);
  const r = random(7);
  const c = size / 2;
  const R = size * 0.42;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#03060d";
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = "lighter";
  const dot = (x: number, y: number, rgb: string, a: number, s: number) => {
    ctx.fillStyle = `rgba(${rgb},${a})`;
    ctx.fillRect(c + x - s / 2, c + y * 0.6 - s / 2, s, s);
  };
  const old = "255,196,140";
  const young = "150,190,255";
  if (type === "E") {
    for (let i = 0; i < 3500; i++) {
      const g = Math.abs(gauss(r)) * 0.3 + 0.02;
      const a = r() * Math.PI * 2;
      dot(Math.cos(a) * g * R, Math.sin(a) * g * R * 1.3, old, 0.35, 1.6);
    }
    return;
  }
  // The disk: arms if there is gas and a pitch, a smooth disk otherwise, clumps if irregular.
  const pitch = (PITCH[type] * Math.PI) / 180;
  const n = 2600;
  for (let i = 0; i < n; i++) {
    const t = r();
    const rad = 0.08 + 0.92 * Math.sqrt(t);
    let a = r() * Math.PI * 2;
    let rgb = old;
    let alpha = 0.3;
    if (pitch > 0 && r() < 0.35 + b.gas) {
      // On an arm: a log spiral, two arms, with some scatter.
      const arm = r() < 0.5 ? 0 : Math.PI;
      a = arm + Math.log(rad / 0.08) / Math.tan(pitch) + gauss(r) * 0.18;
      rgb = r() < b.gas * 2 ? young : old;
      alpha = 0.45;
    } else if (type === "Irr") {
      const clump = Math.floor(r() * 6);
      const ca = clump * 1.7;
      const cr = 0.25 + ((clump * 37) % 10) / 20;
      const x = Math.cos(ca) * cr + gauss(r) * 0.16;
      const y = Math.sin(ca) * cr + gauss(r) * 0.16;
      dot(x * R * 0.8, y * R * 0.8, r() < 0.6 ? young : old, 0.45, 1.6);
      continue;
    }
    dot(Math.cos(a) * rad * R, Math.sin(a) * rad * R, rgb, alpha, 1.4);
  }
  // Pink clouds where stars are being born.
  const clouds = pitch > 0 ? Math.round(b.gas * 120) : 0;
  for (let i = 0; i < clouds; i++) {
    const rad = 0.2 + 0.75 * r();
    const arm = r() < 0.5 ? 0 : Math.PI;
    const a = arm + Math.log(rad / 0.08) / Math.tan(pitch) + gauss(r) * 0.08;
    dot(Math.cos(a) * rad * R, Math.sin(a) * rad * R, "255,120,170", 0.8, 2.6);
  }
  // The bulge.
  for (let i = 0; i < Math.round(b.bulge * 3000); i++) {
    const g = Math.abs(gauss(r)) * (0.05 + b.bulge * 0.22);
    const a = r() * Math.PI * 2;
    dot(Math.cos(a) * g * R, Math.sin(a) * g * R * 1.5, "255,214,160", 0.4, 1.6);
  }
}

/** The text under the picture. */
export function buildOut(b: Build): string {
  const t = buildType(b);
  const a = ABOUT[t];
  return `<p class="note"><strong>${t} · ${tr(a.name[0], a.name[1])}</strong>, ${tr(a.like[0], a.like[1])}. ${tr(a.text[0], a.text[1])}</p>`;
}

/** The box. */
export function buildHtml(b: Build): string {
  return `<div class="kicker spaced">${tr("Bygg en galakse", "Build a galaxy")}</div>
    <p class="muted">${tr(
      "Gass som snurrer flater ut til en skive, og nye stjerner lyser opp armene. Kollisjoner rører alt sammen til en kule. Når gassen er brukt opp, blir galaksen rød og død. Prøv selv.",
      "Gas that spins flattens into a disk, and new stars light up the arms. Collisions stir everything into a ball. When the gas is used up, the galaxy turns red and dead. Try it.",
    )}</p>
    <canvas class="web-sim build-sim" width="300" height="300"></canvas>
    <label class="roche-slider"><span>${tr("Bulen", "The bulge")}</span><input type="range" min="0" max="1000" step="1" data-build="bulge" value="${Math.round(b.bulge * 1000)}"/></label>
    <label class="roche-slider"><span>${tr("Gass igjen", "Gas left")}</span><input type="range" min="0" max="1000" step="1" data-build="gas" value="${Math.round(b.gas * 1000)}"/></label>
    <div class="row life-presets"><button type="button" class="btn ghost" data-act="build-merge" aria-pressed="${b.merged}">${tr("Stor kollisjon", "Big collision")}</button></div>
    <div data-build-out>${buildOut(b)}</div>
    <p class="note">${tr("En tegning, ikke en simulering.", "A drawing, not a simulation.")}</p>`;
}
