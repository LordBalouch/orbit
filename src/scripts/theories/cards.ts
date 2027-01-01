/* ORBIT, theme: theories. Eight cards, each with a small picture that moves. The picture is
   marked as measured, worked out (physics.ts) or only an illustration, and each idea with how
   solid it is. */

import { LOCALE, tr } from "../shared/language.ts";
import {
  cosmicFate,
  darkMatterSpeed,
  type Fate,
  flammHeight,
  HUBBLE_MEASUREMENTS,
  mondSpeed,
  newtonianSpeed,
} from "./physics.ts";
import {
  axes,
  drawDot,
  drawLabel,
  hue,
  type Padding,
  type Point,
  polyline,
  seededRandom,
} from "./plot.ts";
import { fermiCard } from "./fermi.ts";
import { einsteinCard } from "./einstein.ts";
import { hawkingCard } from "./hawking.ts";
import { slitCard } from "./slit.ts";
import { timelineCard } from "./timeline.ts";
import { sortCard } from "./sort.ts";
import { tuningCard } from "./finetune.ts";
import { bulletAct, bulletControls } from "./bullet.ts";
import { bbnCard } from "./bbn.ts";
import { inflationCard } from "./inflation.ts";
import { DESI_FATE, desiAct, desiControls, desiShown, sizeAt } from "./desi.ts";
import { adjusted, tensionAct, tensionControls } from "./tension.ts";
import { shortcutAct, shortcutControls } from "./shortcut.ts";
import type { Group } from "./views.ts";

type PictureKind = "measured" | "computed" | "illustration";
type Support = "solid" | "open" | "interpretation" | "speculative";

export interface TheoryCard {
  id: string;
  /** The tab the card is on. */
  group: Group;
  kind: PictureKind;
  /** How solid the idea is; left out on cards that are not one idea. */
  support?: Support;
  title: string;
  status: string;
  text: string;
  note: string;
  /** Draw the picture at time t (seconds), dt seconds after the last frame. */
  draw(ctx: CanvasRenderingContext2D, width: number, height: number, t: number, dt: number): void;
  /** Start again after the picture changed size. */
  reset?(): void;
  /** Sliders and buttons under the text, and what they do. */
  controls?(): string;
  act?(el: HTMLElement, article: HTMLElement): void;
}

export const KIND_LABELS: Readonly<Record<PictureKind, string>> = {
  measured: tr("Målt", "Measured"),
  computed: tr("Utregnet", "Worked out"),
  illustration: tr("Illustrasjon", "Illustration"),
};

export const SUPPORT_LABELS: Readonly<Record<Support, string>> = {
  solid: tr("Godt underbygd", "Well supported"),
  open: tr("Uavklart", "Open question"),
  interpretation: tr("Tolkning", "Interpretation"),
  speculative: tr("Spekulativt", "Speculative"),
};

/** The cards' anchors before the names were English: #skjebne still finds the fate card. */
export const LEGACY_CARD_IDS: Readonly<Record<string, string>> = {
  skjebne: "fate",
  morkmaterie: "dark-matter",
  multivers: "multiverse",
  mangeverdener: "many-worlds",
  ormehull: "wormholes",
  dimensjoner: "dimensions",
};

const oneDecimal = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const twoDecimals = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});
const TAU = Math.PI * 2;

// ---------- worked out once ----------

const FATE_FROM = -16;
const FATE_UNTIL = 60;
const MATTER = { omega: 0.3111, w: 0 };
const fateOf = (
  color: string,
  components: { omega: number; w: number }[],
): Fate & { color: string } => ({
  color,
  ...cosmicFate({ components, from: FATE_FROM, until: FATE_UNTIL }),
});
const FREEZE = fateOf("#22d3ee", [MATTER, { omega: 0.6889, w: -1 }]);
const RIP = fateOf("#fb923c", [MATTER, { omega: 0.6889, w: -1.5 }]);
const CRUNCH = fateOf("#a78bfa", [{ omega: 3, w: 0 }]);
const FATES = [FREEZE, RIP, CRUNCH];

// ---------- the cards ----------

/** When (billions of years from today) the universe has grown to size a. */
const whenSize = (fate: Fate, a: number): number =>
  fate.points.find(([time, size]) => time > 0 && size >= a)?.[0] ?? 0;

const fateCard: TheoryCard = {
  id: "fate",
  group: "universe",
  kind: "computed",
  support: "solid",
  title: tr("Hvordan ender universet?", "How will the universe end?"),
  status: tr(
    "Målt: utvidelsen går fortere. Slutten er en framskriving.",
    "Measured: the expansion is speeding up. The end is an extrapolation.",
  ),
  text: tr(
    `Utvidelsen styres av hva universet inneholder. Med mørk energi som en konstant (ΛCDM), det som passer målingene best, vokser det for alltid og kjøles ned mot <b>varmedøden</b>: stjernene slukner, og til slutt er alt kaldt og tomt. Hvis den mørke energien vokser, river den alt i stykker i en <b>Big Rip</b>, her om ${oneDecimal.format(RIP.endsIn ?? 0)} milliarder år. Hvis tyngdekraften vinner, faller alt sammen i en <b>Big Crunch</b>. DESI-målingene fra 2024 og 2025 antyder at den mørke energien kan ha svekket seg over tid, men det er ikke avgjort.`,
    `The expansion is ruled by what the universe contains. With dark energy as a constant (ΛCDM), which fits the measurements best, it grows for ever and cools towards the <b>heat death</b>: the stars go out, and in the end all is cold and empty. If the dark energy grows, it tears everything apart in a <b>Big Rip</b>, here in ${oneDecimal.format(RIP.endsIn ?? 0)} billion years. If gravity wins, everything falls back together in a <b>Big Crunch</b>. The DESI measurements of 2024 and 2025 hint that dark energy may have weakened over time, but it is not settled.`,
  ),
  note: tr(
    `Friedmann-likningene, regnet ut i nettleseren. Cyan: Planck 2018 (Ωm 0,31, ΩΛ 0,69), alder ${oneDecimal.format(FREEZE.age ?? 0)} milliarder år. Oransje: samme, men mørk energi med w = −1,5. Lilla: et tenkt univers med tre ganger så mye materie og ingen mørk energi, som målingene utelukker.`,
    `The Friedmann equations, worked out in the browser. Cyan: Planck 2018 (Ωm 0.31, ΩΛ 0.69), age ${oneDecimal.format(FREEZE.age ?? 0)} billion years. Orange: the same, but dark energy with w = −1.5. Purple: an imagined universe with three times as much matter and no dark energy, which the measurements rule out.`,
  ),
  controls: desiControls(FREEZE),
  act: desiAct,
  draw(ctx, w, h, t) {
    const pad: Padding = { left: 38, right: 14, top: 22, bottom: 34 };
    const largest = 4;
    const X = (time: number) =>
      pad.left + ((time - FATE_FROM) / (FATE_UNTIL - FATE_FROM)) * (w - pad.left - pad.right);
    const Y = (a: number) =>
      h - pad.bottom - (Math.min(a, largest) / largest) * (h - pad.top - pad.bottom);
    axes(
      ctx,
      w,
      h,
      pad,
      [
        [-10, X(-10)],
        [0, X(0), tr("nå", "now")],
        [20, X(20)],
        [40, X(40)],
        [60, X(60)],
      ],
      [
        [0, Y(0)],
        [1, Y(1)],
        [2, Y(2)],
        [3, Y(3)],
      ],
      tr("milliarder år", "billion years"),
      tr("størrelse (i dag = 1)", "size (today = 1)"),
    );
    const until = FATE_FROM + Math.min(1, (t / 8) % 1.6) * (FATE_UNTIL - FATE_FROM);
    for (const fate of FATES) {
      const points = fate.points
        .filter(([time, a]) => time <= until && a <= largest * 1.02)
        .map(([time, a]): Point => [X(time), Y(a)]);
      if (points.length > 1) polyline(ctx, points, fate.color, 2);
    }
    if (until > whenSize(FREEZE, 2.6))
      drawLabel(
        ctx,
        X(whenSize(FREEZE, 2.6)) + 8,
        Y(2.6),
        tr("Varmedøden", "Heat death"),
        FREEZE.color,
      );
    if (until > whenSize(RIP, 3.4))
      drawLabel(ctx, X(whenSize(RIP, 3.4)) - 8, Y(3.4), "Big Rip", RIP.color, "right");
    if (desiShown()) {
      const points = DESI_FATE.points
        .filter(([time]) => time <= until)
        .map(([time, a]): Point => [X(time), Y(a)]);
      if (points.length > 1) polyline(ctx, points, "#4ade80", 2, [6, 4]);
      if (until > 40) drawLabel(ctx, X(40), Y(sizeAt(DESI_FATE, 40)) + 18, "DESI?", "#4ade80");
    }
    if (CRUNCH.endsIn && until > CRUNCH.endsIn)
      drawLabel(ctx, X(CRUNCH.endsIn) + 6, Y(0) - 8, "Big Crunch", CRUNCH.color);
    drawDot(ctx, X(0), Y(1), 3.5, "#fbbf24");
  },
};

const hubbleCard: TheoryCard = {
  id: "hubble",
  group: "universe",
  kind: "measured",
  support: "open",
  title: tr("Hubble-spenningen", "The Hubble tension"),
  status: tr(
    "Uløst. Kanskje en feil, kanskje ny fysikk.",
    "Unsolved. Perhaps an error, perhaps new physics.",
  ),
  text: tr(
    "Hvor fort universet utvider seg i dag, H0, kan finnes på to måter. Fra bakgrunnsstrålingen og det tidlige universet, regnet fram med standardmodellen, blir det rundt 67–68 km/s per megaparsek. Målt direkte med avstandsstigen, cefeider og supernovaer, blir det 73. Forskjellen er langt større enn usikkerheten. Enten skjuler det seg en feil i en av målingene, eller så mangler noe i modellen, kanskje en mørk energi som virket tidlig. JWST-målinger av røde kjemper ligger midt imellom.",
    "How fast the universe expands today, H0, can be found in two ways. From the background radiation and the early universe, carried forward with the standard model, it comes out at about 67–68 km/s per megaparsec. Measured directly with the distance ladder, Cepheids and supernovae, it comes out at 73. The difference is far larger than the uncertainty. Either one of the measurements hides an error, or something is missing from the model, perhaps a dark energy that acted early. JWST measurements of red giants land in between.",
  ),
  note: tr(
    "Streken er én standardavvik. Cyan: fra det tidlige universet. Oransje: målt i dag, i nabolaget vårt.",
    "The bar is one standard deviation. Cyan: from the early universe. Orange: measured today, in our neighbourhood.",
  ),
  controls: tensionControls,
  act: tensionAct,
  draw(ctx, w, h, t) {
    const pad: Padding = { left: 14, right: 14, top: 44, bottom: 34 };
    const lowest = 65;
    const highest = 76;
    const X = (v: number) =>
      pad.left + ((v - lowest) / (highest - lowest)) * (w - pad.left - pad.right);
    axes(
      ctx,
      w,
      h,
      pad,
      [66, 68, 70, 72, 74].map((v) => [v, X(v)] as const),
      [],
      "km/s/Mpc",
      "",
    );
    const rowHeight = (h - pad.top - pad.bottom) / HUBBLE_MEASUREMENTS.length;
    HUBBLE_MEASUREMENTS.forEach((measured, k) => {
      const m = { ...measured, ...adjusted(measured) };
      const y = pad.top + rowHeight * (k + 0.7);
      const color = m.early ? "#22d3ee" : "#fb923c";
      const pulse = 1 + 0.25 * Math.sin(t * 2 + k);
      const low = X(m.value - m.error);
      const high = X(m.value + m.error);
      ctx.fillStyle = m.early ? "rgba(34,211,238,0.14)" : "rgba(251,146,60,0.14)";
      ctx.fillRect(low, y - 7, high - low, 14);
      polyline(
        ctx,
        [
          [low, y],
          [high, y],
        ],
        color,
        2,
      );
      drawDot(ctx, X(m.value), y, 4 * pulse, color);
      ctx.font = "11px Inter, system-ui, sans-serif";
      ctx.fillStyle = "#cbd5e1";
      ctx.textAlign = "left";
      ctx.fillText(
        `${tr(...m.label)} · ${twoDecimals.format(m.value)} ± ${twoDecimals.format(m.error)}`,
        pad.left + 4,
        y - 13,
      );
    });
  },
};

const darkMatterCard: TheoryCard = {
  id: "dark-matter",
  group: "gravity",
  kind: "computed",
  support: "solid",
  title: tr("Mørk materie, eller en annen tyngdekraft?", "Dark matter, or a different gravity?"),
  status: tr(
    "Mørk materie er standardmodellen. MOND er et alternativ.",
    "Dark matter is the standard model. MOND is an alternative.",
  ),
  text: tr(
    "Stjernene ytterst i galaksene går like fort rundt som de lenger inne. Med bare tyngdekraften fra det vi ser, skulle de gått saktere (grått). Vera Rubin målte det på 1970-tallet. Forklaring én: en usynlig sky av <b>mørk materie</b> rundt galaksen (cyan). Forklaring to: tyngdekraften virker annerledes ved svært små akselerasjoner, <b>MOND</b> (rosa). Begge gir flate kurver. Galaksehopene, gravitasjonslinsene og bakgrunnsstrålingen passer best med mørk materie, men ingen har funnet partikkelen.",
    "The stars at the edges of galaxies go round as fast as those further in. With only the gravity of what we see, they should go slower (grey). Vera Rubin measured it in the 1970s. Explanation one: an invisible cloud of <b>dark matter</b> round the galaxy (cyan). Explanation two: gravity works differently at very small accelerations, <b>MOND</b> (pink). Both give flat curves. The galaxy clusters, gravitational lenses and the background radiation fit dark matter best, but no one has found the particle.",
  ),
  note: tr(
    "En galakse med 60 milliarder solmasser i stjerner og gass. MOND med a0 = 1,2 × 10⁻¹⁰ m/s². Mørk materie som en kule med flat fart ytterst. Kurvene er regnet ut, ikke målt.",
    "A galaxy with 60 billion solar masses in stars and gas. MOND with a0 = 1.2 × 10⁻¹⁰ m/s². Dark matter as a sphere with a flat speed far out. The curves are worked out, not measured.",
  ),
  controls: bulletControls,
  act: bulletAct,
  draw(ctx, w, h, t) {
    const pad: Padding = { left: 38, right: 14, top: 22, bottom: 34 };
    const farthest = 40;
    const fastest = 260;
    const X = (r: number) => pad.left + (r / farthest) * (w - pad.left - pad.right);
    const Y = (v: number) => h - pad.bottom - (v / fastest) * (h - pad.top - pad.bottom);
    axes(
      ctx,
      w,
      h,
      pad,
      [0, 10, 20, 30, 40].map((v) => [v, X(v)] as const),
      [0, 100, 200].map((v) => [v, Y(v)] as const),
      tr("avstand fra sentrum, tusen lysår × 3,26", "distance from the centre, kpc"),
      "km/s",
    );
    const radii = Array.from({ length: 160 }, (_, k) => 0.25 + (k / 159) * (farthest - 0.25));
    const curves = [
      [newtonianSpeed, "#94a3b8"],
      [darkMatterSpeed, "#22d3ee"],
      [mondSpeed, "#f472b6"],
    ] as const;
    polyline(
      ctx,
      radii.map((r) => [X(r), Y(newtonianSpeed(r))]),
      "#94a3b8",
      1.6,
      [5, 4],
    );
    polyline(
      ctx,
      radii.map((r) => [X(r), Y(darkMatterSpeed(r))]),
      "#22d3ee",
      2,
    );
    polyline(
      ctx,
      radii.map((r) => [X(r), Y(mondSpeed(r))]),
      "#f472b6",
      2,
    );
    drawLabel(
      ctx,
      X(farthest) - 2,
      Y(newtonianSpeed(farthest)) + 16,
      tr("Bare det vi ser", "Only what we see"),
      "#94a3b8",
      "right",
    );
    drawLabel(
      ctx,
      X(farthest) - 2,
      Y(darkMatterSpeed(farthest)) + 16,
      tr("Med mørk materie", "With dark matter"),
      "#22d3ee",
      "right",
    );
    drawLabel(ctx, X(farthest) - 2, Y(mondSpeed(farthest)) - 8, "MOND", "#f472b6", "right");
    // A star going round, at the speed each curve gives.
    const r = 5 + ((t * 3) % (farthest - 5));
    for (const [speed, color] of curves) drawDot(ctx, X(r), Y(speed(r)), 3, color);
  },
};

interface Bubble {
  x: number;
  y: number;
  r: number;
  k: number;
}

function multiverseCard(): TheoryCard {
  const random = seededRandom();
  let bubbles: Bubble[] = [];
  return {
    id: "multiverse",
    group: "meaning",
    kind: "illustration",
    support: "speculative",
    title: tr("Multiverset", "The multiverse"),
    status: tr(
      "Spekulativt. Følger av noen modeller, kan kanskje aldri testes.",
      "Speculative. Follows from some models, may never be testable.",
    ),
    text: tr(
      "I mange modeller for inflasjonen, den voldsomme utvidelsen i universets første brøkdel av et sekund, slutter den aldri helt. Den stopper bare her og der, og hver slik boble blir et eget univers med sin egen Big Bang, kanskje med andre naturkonstanter. Vi lever inni én boble og kan aldri se de andre, med mindre to bobler har kollidert og satt merker i bakgrunnsstrålingen. Slike merker er lett etter, men ikke funnet.",
      "In many models of inflation, the violent expansion in the universe's first fraction of a second, it never quite ends. It only stops here and there, and each such bubble becomes a universe of its own with its own Big Bang, perhaps with other constants of nature. We live inside one bubble and can never see the others, unless two bubbles have collided and left marks in the background radiation. Such marks have been looked for, but not found.",
    ),
    note: tr(
      "Bobler som oppstår og vokser i et rom som selv utvider seg. Fargene står for andre naturlover.",
      "Bubbles that appear and grow in a space that is itself expanding. The colours stand for other laws of nature.",
    ),
    reset() {
      bubbles = [];
    },
    draw(ctx, w, h, _t, dt) {
      const glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.7);
      glow.addColorStop(0, "rgba(99,102,241,0.10)");
      glow.addColorStop(1, "rgba(2,4,10,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      if (random() < dt * 1.6)
        bubbles.push({ x: random() * w, y: random() * h, r: 0, k: Math.floor(random() * 1000) });
      bubbles = bubbles.filter((b) => b.r < w * 0.6);
      for (const b of bubbles) {
        b.r += dt * (8 + b.r * 0.35);
        // The space between them expands too.
        b.x += (b.x - w / 2) * dt * 0.08;
        b.y += (b.y - h / 2) * dt * 0.08;
        const alpha = Math.max(0, 1 - b.r / (w * 0.6));
        const fill = ctx.createRadialGradient(b.x, b.y, b.r * 0.2, b.x, b.y, b.r);
        fill.addColorStop(0, `rgba(255,255,255,${0.05 * alpha})`);
        fill.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 0.85 * alpha;
        ctx.strokeStyle = hue(b.k);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      drawLabel(
        ctx,
        12,
        h - 12,
        tr("Hver boble: et eget univers", "Each bubble: a universe of its own"),
        "#cbd5e1",
      );
    },
  };
}

const manyWorldsCard: TheoryCard = {
  id: "many-worlds",
  group: "meaning",
  kind: "illustration",
  support: "interpretation",
  title: tr("Mange verdener", "Many worlds"),
  status: tr(
    "En tolkning av kvantemekanikken. Gir samme spådommer som de andre.",
    "An interpretation of quantum mechanics. Makes the same predictions as the others.",
  ),
  text: tr(
    "Kvantemekanikken sier at en partikkel kan være i flere tilstander på en gang, til den blir målt. Hugh Everett foreslo i 1957 at målingen ikke velger én av dem: verden deler seg, og hvert utfall skjer i sin egen gren, med en kopi av den som målte. Tolkningen gir nøyaktig de samme spådommene som de andre, så forsøk kan ikke skille dem. Mange fysikere liker den fordi den ikke trenger et eget sammenbrudd av bølgefunksjonen.",
    "Quantum mechanics says a particle can be in several states at once, until it is measured. Hugh Everett proposed in 1957 that the measurement does not pick one of them: the world splits, and each outcome happens in its own branch, with a copy of whoever measured. The interpretation makes exactly the same predictions as the others, so experiments cannot tell them apart. Many physicists like it because it needs no separate collapse of the wave function.",
  ),
  note: tr(
    "Hver deling er en måling med to mulige utfall. Etter ti målinger er det over tusen grener.",
    "Each split is a measurement with two possible outcomes. After ten measurements there are over a thousand branches.",
  ),
  draw(ctx, w, h, t) {
    const depth = 6;
    const span = (t / 1.2) % (depth + 2);
    const x0 = 24;
    const dx = (w - 60) / depth;
    const grow = (level: number, y: number, spread: number, k: number): void => {
      if (level >= Math.min(depth, span)) return;
      const part = Math.min(1, span - level);
      for (const side of [-1, 1] as const) {
        const branch = k * 2 + (side > 0 ? 1 : 0);
        const y1 = y + side * spread;
        const x1 = x0 + dx * level;
        const x2 = x1 + dx * part;
        const y2 = y + (y1 - y) * part;
        ctx.strokeStyle = hue(branch);
        ctx.globalAlpha = 0.85 - level * 0.08;
        ctx.lineWidth = Math.max(0.8, 2.4 - level * 0.25);
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.bezierCurveTo(x1 + dx * 0.5 * part, y, x2 - dx * 0.5 * part, y2, x2, y2);
        ctx.stroke();
        if (part >= 1) grow(level + 1, y1, spread / 2, branch);
      }
      ctx.globalAlpha = 1;
    };
    grow(0, h / 2 + 8, h / 5, 1);
    drawDot(ctx, x0, h / 2 + 8, 4, "#f0fbff");
    const branches = Math.min(2 ** Math.floor(span), 2 ** depth);
    drawLabel(ctx, 12, h - 12, tr(`${branches} grener`, `${branches} branches`), "#cbd5e1");
  },
};

const wormholeCard: TheoryCard = {
  id: "wormholes",
  group: "gravity",
  kind: "computed",
  support: "speculative",
  title: tr("Ormehull", "Wormholes"),
  status: tr("Tillatt av likningene, aldri sett.", "Allowed by the equations, never seen."),
  text: tr(
    "Einstein og Rosen fant i 1935 at likningene for et svart hull kan fortsettes til en bro over til et annet sted. Tegningen er rommets form rundt et svart hull, Flamms paraboloide, speilet: en trakt inn og en trakt ut. En slik bro klemmes igjen før noe rekker gjennom. For å holde den åpen trengs materie med negativ energi, og vi vet ikke om den finnes i store nok mengder.",
    "Einstein and Rosen found in 1935 that the equations for a black hole can be continued into a bridge to another place. The drawing is the shape of space round a black hole, Flamm's paraboloid, mirrored: one funnel in and one out. Such a bridge pinches off before anything gets through. Keeping it open needs matter with negative energy, and we do not know if it exists in large enough amounts.",
  ),
  note: tr(
    "Formen er regnet ut (z = 2√(rs(r − rs))). At den kobles til et annet sted, er tenkt.",
    "The shape is worked out (z = 2√(rs(r − rs))). That it connects to another place is imagined.",
  ),
  controls: shortcutControls,
  act: shortcutAct,
  draw(ctx, w, h, t) {
    const cx = w / 2;
    const cy = h / 2;
    const turn = t * 0.35;
    const tilt = 0.42;
    const scale = Math.min(w, h) / 11;
    const project = (r: number, angle: number, z: number): Point => [
      cx + r * Math.cos(angle + turn) * scale,
      cy - z * scale * 0.55 + r * Math.sin(angle + turn) * scale * tilt,
    ];
    ctx.lineWidth = 1;
    for (const side of [1, -1]) {
      const rgb = side > 0 ? "34,211,238" : "167,139,250";
      ctx.strokeStyle = `rgba(${rgb},0.55)`;
      for (let r = 1; r <= 6; r += 0.5) {
        const z = side * flammHeight(r);
        ctx.beginPath();
        for (let k = 0; k <= 48; k++) {
          const [x, y] = project(r, (k / 48) * TAU, z);
          if (k) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = `rgba(${rgb},0.35)`;
      for (let k = 0; k < 16; k++) {
        const angle = (k / 16) * TAU;
        ctx.beginPath();
        for (let r = 1; r <= 6.001; r += 0.25) {
          const [x, y] = project(r, angle, side * flammHeight(r));
          if (r === 1) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    drawLabel(ctx, 12, 18, tr("Her", "Here"), "#22d3ee");
    drawLabel(ctx, 12, h - 12, tr("Et annet sted", "Somewhere else"), "#a78bfa");
  },
};

const dimensionsCard: TheoryCard = {
  id: "dimensions",
  group: "meaning",
  kind: "illustration",
  support: "speculative",
  title: tr("Skjulte dimensjoner", "Hidden dimensions"),
  status: tr(
    "Krevd av strengteori, ikke funnet i forsøk.",
    "Required by string theory, not found in experiments.",
  ),
  text: tr(
    "Strengteori, et forsøk på å forene tyngdekraften med kvantefysikken, trenger ti dimensjoner. De ekstra kan være kveilet så små at vi ikke merker dem. En hageslange ser ut som en linje på avstand, men en maur på den kan gå rundt. LHC har lett etter tegn til ekstra dimensjoner, som energi som forsvinner ut av dem, uten å finne noen.",
    "String theory, an attempt to unite gravity with quantum physics, needs ten dimensions. The extra ones may be curled up so small that we do not notice them. A garden hose looks like a line from far away, but an ant on it can walk round. The LHC has looked for signs of extra dimensions, such as energy vanishing into them, without finding any.",
  ),
  note: tr(
    "Zoomer inn på en linje, og den viser seg å være et rør. Ekte ekstra dimensjoner kan være 10³⁵ ganger mindre enn et atom.",
    "Zooming in on a line, and it turns out to be a tube. Real extra dimensions may be 10³⁵ times smaller than an atom.",
  ),
  draw(ctx, w, h, t) {
    const phase = (Math.sin(t * 0.6) + 1) / 2;
    const radius = 2 + phase * 46;
    const cy = h / 2;
    // The tube: ellipses along its length.
    ctx.strokeStyle = `rgba(34,211,238,${0.12 + phase * 0.3})`;
    ctx.lineWidth = 1;
    for (let x = -20; x < w + 20; x += 18 - phase * 6) {
      ctx.beginPath();
      ctx.ellipse(x, cy, radius * 0.32, radius, 0, 0, TAU);
      ctx.stroke();
    }
    polyline(
      ctx,
      [
        [0, cy - radius],
        [w, cy - radius],
      ],
      "#22d3ee",
      1.6,
    );
    polyline(
      ctx,
      [
        [0, cy + radius],
        [w, cy + radius],
      ],
      "#22d3ee",
      1.6,
    );
    // The ant walks along and round.
    const ax = (t * 40) % w;
    const angle = t * 2.4;
    const front = Math.cos(angle) > 0;
    drawDot(
      ctx,
      ax + Math.cos(angle) * radius * 0.32,
      cy + Math.sin(angle) * radius,
      3.5,
      front ? "#fbbf24" : "rgba(251,191,36,0.4)",
    );
    drawLabel(
      ctx,
      12,
      h - 12,
      phase < 0.25
        ? tr("Langt unna: en linje", "From far away: a line")
        : tr("Nær: et rør du kan gå rundt", "Close up: a tube you can walk round"),
      "#cbd5e1",
    );
  },
};

export const CARDS: readonly TheoryCard[] = [
  fateCard,
  hubbleCard,
  inflationCard,
  bbnCard,
  einsteinCard,
  darkMatterCard,
  tuningCard,
  multiverseCard(),
  slitCard,
  manyWorldsCard,
  fermiCard,
  hawkingCard,
  wormholeCard,
  dimensionsCard,
  timelineCard,
  sortCard,
];
