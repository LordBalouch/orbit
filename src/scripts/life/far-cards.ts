/* ORBIT, theme: life in space, the tab «Far away»: what a telescope can read in the air of a
   planet it cannot see, which stars could see the Earth pass in front of the Sun, and the Earth
   seen from six billion kilometres. */

import { type Card, pressOne, setOutput } from "../shared/card-page.ts";
import { LOCALE, tr } from "../shared/language.ts";
import { drawLabel } from "../theories/plot.ts";

const whole = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

// ── Reading the air of a planet ──────────────────────────────────────────────────────────────

interface Gas {
  key: string;
  formula: string;
  name: string;
  colour: string;
  /** Where the gas takes light (µm), and how deep (0 to 1), roughly. */
  bands: readonly (readonly [micrometres: number, depth: number])[];
}

const GASES: readonly Gas[] = [
  {
    key: "h2o",
    formula: "H₂O",
    name: tr("vann", "water"),
    colour: "#60a5fa",
    bands: [
      [1.4, 0.5],
      [1.9, 0.6],
      [2.7, 0.8],
      [6.3, 0.9],
    ],
  },
  {
    key: "co2",
    formula: "CO₂",
    name: tr("karbondioksid", "carbon dioxide"),
    colour: "#a3a3a3",
    bands: [
      [2.0, 0.3],
      [4.3, 1],
      [15, 0.9],
    ],
  },
  {
    key: "ch4",
    formula: "CH₄",
    name: tr("metan", "methane"),
    colour: "#f97316",
    bands: [
      [1.7, 0.3],
      [2.3, 0.5],
      [3.3, 0.8],
      [7.7, 0.6],
    ],
  },
  {
    key: "o2",
    formula: "O₂",
    name: tr("oksygen", "oxygen"),
    colour: "#4ade80",
    bands: [[0.76, 0.6]],
  },
  {
    key: "o3",
    formula: "O₃",
    name: tr("ozon", "ozone"),
    colour: "#2dd4bf",
    bands: [
      [0.6, 0.3],
      [9.6, 0.8],
    ],
  },
];

const WORLDS: readonly (readonly [
  key: string,
  no: string,
  en: string,
  gases: readonly string[],
])[] = [
  ["earth", "Jorda", "The Earth", ["h2o", "co2", "ch4", "o2", "o3"]],
  ["mars", "Mars", "Mars", ["co2"]],
  ["k218b", "K2-18 b", "K2-18 b", ["ch4", "co2"]],
  ["dry", "Tørr planet med oksygen", "Dry planet with oxygen", ["co2", "o2", "o3"]],
];

const present = new Set(WORLDS[0][3]);
let world = "earth";

function airVerdict(): string {
  const oxygen = present.has("o2") || present.has("o3");
  const methane = present.has("ch4");
  if (oxygen && methane)
    return tr(
      "<b>Oksygen og metan sammen.</b> De to reagerer bort fra hverandre i løpet av noen år, så noe må hele tiden fylle på. På jorda er det liv. Dette er den sterkeste biosignaturen vi vet om.",
      "<b>Oxygen and methane together.</b> The two react away within a few years, so something must keep topping them up. On Earth it is life. This is the strongest biosignature we know of.",
    );
  if (oxygen)
    return tr(
      "<b>Oksygen, men ingen metan.</b> Kan være liv, men kan også lages uten: på en tørr planet splitter UV-lys vann, og hydrogenet slipper ut i rommet. En falsk positiv.",
      "<b>Oxygen, but no methane.</b> Could be life, but can also be made without: on a dry planet UV light splits water, and the hydrogen escapes to space. A false positive.",
    );
  if (methane)
    return tr(
      "<b>Metan uten oksygen.</b> Vulkaner og varmt vann mot stein kan lage metan. K2-18 b har metan og CO₂ (James Webb, 2023); i 2025 ble det meldt om spor av DMS, som på jorda lages av plankton, men andre analyser av de samme dataene finner ikke noe sikkert.",
      "<b>Methane without oxygen.</b> Volcanoes and hot water against rock can make methane. K2-18 b has methane and CO₂ (James Webb, 2023); in 2025 hints of DMS were reported, which on Earth is made by plankton, but other analyses of the same data find nothing certain.",
    );
  return tr(
    "<b>Ingen biosignatur.</b> Bare gasser som ikke trenger liv.",
    "<b>No biosignature.</b> Only gases that need no life.",
  );
}

const airCard: Card = {
  id: "air",
  group: "far",
  kind: "illustration",
  title: tr("Å lese lufta på en planet vi ikke ser", "Reading the air of a planet we cannot see"),
  status: tr(
    "Når planeten går foran stjernen, skinner stjernelyset gjennom lufta dens",
    "When the planet passes in front of its star, the starlight shines through its air",
  ),
  text: tr(
    "Hver gass tar bort lys ved sine egne bølgelengder, som strekkodene på Lyset. James Webb ser de små hakkene i lyset når en planet passerer foran stjernen sin. Ingen enkelt gass beviser liv. Det som teller, er gasser som ikke burde være der sammen, fordi de reagerer bort. Velg en verden, eller slå gassene av og på selv.",
    "Each gas takes away light at its own wavelengths, like the bar codes on Light. James Webb sees the small notches in the light when a planet passes in front of its star. No single gas proves life. What counts is gases that should not be there together, because they react away. Pick a world, or switch the gases on and off yourself.",
  ),
  note: tr(
    "Båndene står omtrent der gassene tar lys, men dybden og bredden er tegnet, ikke målt.",
    "The bands sit roughly where the gases take light, but their depth and width are drawn, not measured.",
  ),
  draw(ctx, w, h) {
    const left = 20;
    const right = w - 20;
    const top = 50;
    const bottom = h - 40;
    const lx = (um: number) =>
      left + (Math.log10(um / 0.5) / Math.log10(20 / 0.5)) * (right - left);
    ctx.font = "10px JetBrains Mono, ui-monospace, monospace";
    ctx.fillStyle = "#7f93a8";
    ctx.textAlign = "center";
    for (const um of [0.5, 1, 2, 5, 10, 20])
      ctx.fillText(`${String(um).replace(".", tr(",", "."))} µm`, lx(um), bottom + 16);
    // The light that gets through: 1 minus every band of the gases present.
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k <= 400; k++) {
      const um = 0.5 * (20 / 0.5) ** (k / 400);
      let through = 1;
      for (const g of GASES) {
        if (!present.has(g.key)) continue;
        for (const [centre, depth] of g.bands) {
          const d = Math.log(um / centre) / 0.04;
          through -= depth * 0.8 * Math.exp(-d * d);
        }
      }
      const y = top + (1 - Math.max(0, through)) * (bottom - top);
      if (k) ctx.lineTo(lx(um), y);
      else ctx.moveTo(lx(um), y);
    }
    ctx.stroke();
    for (const g of GASES) {
      if (!present.has(g.key)) continue;
      for (const [centre, depth] of g.bands) {
        if (depth < 0.5) continue;
        drawLabel(
          ctx,
          lx(centre),
          top + depth * 0.8 * (bottom - top) + 16,
          g.formula,
          g.colour,
          "center",
        );
      }
    }
    drawLabel(
      ctx,
      left,
      28,
      tr("Lys som slipper gjennom lufta", "Light that gets through the air"),
      "#e2e8f0",
    );
  },
  controls: () => `<div class="seg" role="group" aria-label="${tr("Verden", "World")}">${WORLDS.map(
    ([key, no, en]) =>
      `<button type="button" data-world="${key}" aria-pressed="${key === world}">${tr(no, en)}</button>`,
  ).join("")}</div>
    <div class="seg" role="group" aria-label="${tr("Gasser", "Gases")}">${GASES.map(
      (g) =>
        `<button type="button" data-gas="${g.key}" aria-pressed="${present.has(g.key)}" title="${g.name}">${g.formula}</button>`,
    ).join("")}</div>
    <p class="note" aria-live="polite" data-out>${airVerdict()}</p>`,
  act(el, article) {
    if (el.dataset.world) {
      world = el.dataset.world;
      const gases = WORLDS.find(([key]) => key === world)?.[3] ?? [];
      present.clear();
      for (const g of gases) present.add(g);
      pressOne(article, "data-world", world);
    } else if (el.dataset.gas) {
      const key = el.dataset.gas;
      if (present.has(key)) present.delete(key);
      else present.add(key);
      pressOne(article, "data-world", "");
    } else return;
    for (const b of article.querySelectorAll<HTMLElement>("[data-gas]"))
      b.setAttribute("aria-pressed", String(present.has(b.dataset.gas ?? "")));
    setOutput(article, airVerdict());
  },
};

// ── Who can see us? ──────────────────────────────────────────────────────────────────────────

interface TransitFile {
  starsFetched: string;
  inSample: number;
  inZone: number;
  zoneDegrees: number;
  named: { name: string; ly: number }[];
  systems: { name: string; ly: number; planets: number }[];
  near: [lightYears: number, longitude: number, latitude: number, host: number][];
}

let transit: TransitFile | null = null;
let loading = false;
let reach = 327;
const RADIO_YEARS = new Date().getFullYear() - 1925;

function load(article: HTMLElement | null): void {
  if (transit || loading) return;
  loading = true;
  fetch("data/life/transit.json")
    .then((r) => r.json() as Promise<TransitFile>)
    .then((data) => {
      transit = data;
      if (article) setOutput(article, transitText());
    })
    .catch(() => {
      loading = false;
    });
}

function transitText(): string {
  if (!transit) return tr("Henter stjernekartet …", "Fetching the star map …");
  const zone = transit.near.filter((s) => Math.abs(s[2]) <= transit!.zoneDegrees);
  const within = zone.filter((s) => s[0] <= reach).length;
  const heard = zone.filter((s) => s[0] <= RADIO_YEARS).length;
  const nearest = transit.systems[0];
  return `${tr("Innenfor", "Within")} ${whole.format(reach)} ${tr("lysår ligger", "light years lie")} <b>${whole.format(within)}</b> ${tr(
    "stjerner i sonen der jorda kan sees passere foran sola",
    "stars in the zone where the Earth can be seen passing in front of the Sun",
  )}. ${whole.format(heard)} ${tr(
    `av dem er nærmere enn ${RADIO_YEARS} lysår, så radiosendingene våre har nådd dem.`,
    `of them are closer than ${RADIO_YEARS} light years, so our radio broadcasts have reached them.`,
  )} ${tr("Nærmeste kjente planetsystem i sonen:", "The nearest known planet system in the zone:")} ${nearest.name}, ${whole.format(nearest.ly)} ${tr("lysår", "light years")}. ${tr(
    `Av alle ${whole.format(transit.systems.length)} kjente planetsystemer i sonen`,
    `Of all ${whole.format(transit.systems.length)} known planet systems in the zone`,
  )}, ${tr("er de fleste funnet av K2, som så langs ekliptikken.", "most were found by K2, which looked along the ecliptic.")}`;
}

const transitCard: Card = {
  id: "watchers",
  group: "far",
  kind: "computed",
  title: tr("Hvem kan se oss?", "Who can see us?"),
  status: tr(
    "Fra over tusen av stjernene i stjernekartet kan jorda sees passere foran sola",
    "From over a thousand of the stars in the star map the Earth can be seen passing in front of the Sun",
  ),
  text: tr(
    "Vi har funnet tusenvis av planeter fordi de går foran stjernen sin og gjør den litt svakere. Snu på det: fra stjerner som ligger nesten nøyaktig i planet for jordbanen, ville noen se jorda gjøre sola 0,008 % svakere én gang i året, og kunne lese lufta vår. Båndet er bare et halvt grad bredt, like bredt som sola på himmelen.",
    "We have found thousands of planets because they pass in front of their star and make it a little fainter. Turn it round: from stars lying almost exactly in the plane of the Earth's orbit, someone would see the Earth make the Sun 0.008% fainter once a year, and could read our air. The band is only half a degree wide, as wide as the Sun in the sky.",
  ),
  note: tr(
    "Regnet fra stjernekartet på nivå 3 (Gaia DR3 innenfor 326 lysår): stjernene innenfor 0,264° av ekliptikken (Kaltenegger og Pepper 2020). Kaltenegger og Faherty (2021) fant 1 402 på samme måte. Planetsystemene fra NASA Exoplanet Archive, også de langt unna.",
    "Worked out from the star map on level 3 (Gaia DR3 within 326 light years): the stars within 0.264° of the ecliptic (Kaltenegger and Pepper 2020). Kaltenegger and Faherty (2021) found 1,402 the same way. The planet systems from the NASA Exoplanet Archive, also those far away.",
  ),
  draw(ctx, w, h) {
    load(document.getElementById("watchers"));
    const left = 16;
    const right = w - 16;
    const mid = h / 2 + 10;
    const scale = (h * 0.36) / 1.2;
    const x = (lon: number) => left + (lon / 360) * (right - left);
    const y = (lat: number) => mid - lat * scale;
    if (!transit) {
      drawLabel(
        ctx,
        w / 2,
        mid,
        tr("Henter stjernekartet …", "Fetching the star map …"),
        "#94a3b8",
        "center",
      );
      return;
    }
    const zone = transit.zoneDegrees;
    ctx.fillStyle = "rgba(74,222,128,0.12)";
    ctx.fillRect(left, y(zone), right - left, y(-zone) - y(zone));
    ctx.strokeStyle = "rgba(74,222,128,0.5)";
    ctx.lineWidth = 1;
    ctx.strokeRect(left, y(zone), right - left, y(-zone) - y(zone));
    for (const [ly, lon, lat, host] of transit.near) {
      if (ly > reach) continue;
      const inside = Math.abs(lat) <= zone;
      ctx.fillStyle = host ? "#fde68a" : inside ? "#e2e8f0" : "rgba(148,163,184,0.35)";
      const r = host ? 2.6 : Math.max(0.7, 2 - ly / 200);
      ctx.fillRect(x(lon) - r / 2, y(lat) - r / 2, r, r);
    }
    ctx.font = "10px JetBrains Mono, ui-monospace, monospace";
    ctx.fillStyle = "#7f93a8";
    ctx.textAlign = "left";
    ctx.fillText("+1,2°", left, y(1.2) - 4);
    ctx.fillText("−1,2°", left, y(-1.2) + 12);
    drawLabel(
      ctx,
      left,
      24,
      tr("Langs ekliptikken, hele himmelen rundt", "Along the ecliptic, all round the sky"),
      "#e2e8f0",
    );
    drawLabel(
      ctx,
      right,
      h - 10,
      tr("grønt: transittsonen", "green: the transit zone"),
      "#4ade80",
      "right",
    );
  },
  controls: () => `<label class="roche-slider">${tr("Så langt ut", "This far out")}
    <input type="range" min="10" max="327" step="1" value="${reach}" data-reach
      aria-valuetext="${reach} ${tr("lysår", "light years")}"></label>
    <p class="note" aria-live="polite" data-out>${transitText()}</p>`,
  act(el, article) {
    if (!el.matches("[data-reach]")) return;
    reach = Number((el as HTMLInputElement).value);
    el.setAttribute("aria-valuetext", `${reach} ${tr("lysår", "light years")}`);
    setOutput(article, transitText());
  },
};

// ── The pale blue dot ────────────────────────────────────────────────────────────────────────

const dot = new Image();
dot.src = "img/life/pale-blue-dot.jpg";
/** Where the Earth is in the picture, as a share of its width and height. */
const EARTH_AT = [0.5055, 0.493] as const;
let ring = true;

const dotCard: Card = {
  id: "pale-blue-dot",
  group: "far",
  kind: "measured",
  title: tr("Den lyseblå prikken", "The pale blue dot"),
  status: tr(
    "Jorda fra 6 milliarder km: mindre enn ett piksel",
    "The Earth from 6 billion km: less than one pixel",
  ),
  text: tr(
    "14. februar 1990, på vei ut av solsystemet, snudde Voyager 1 kameraet tilbake etter ønske fra astronomen Carl Sagan. Jorda ble et blått punkt i en stråle av sollys som ble spredt i kameraet. Slik ville en annen sivilisasjon se oss fra en nabostjerne, bare mye svakere: ett punkt, som blir litt lysere og svakere når hav og kontinenter snur seg forbi. Alt liv vi vet om, finnes på den prikken.",
    "On 14 February 1990, on its way out of the solar system, Voyager 1 turned its camera back at the request of the astronomer Carl Sagan. The Earth became a blue point in a ray of sunlight scattered inside the camera. This is how another civilisation would see us from a nearby star, only much fainter: one point, getting a little brighter and fainter as oceans and continents turn past. All life we know of is on that dot.",
  ),
  note: tr(
    "Bildet: NASA/JPL-Caltech, bearbeidet på nytt i 2020 (PIA23645), offentlig eiendom. Utsnitt.",
    "The picture: NASA/JPL-Caltech, reprocessed in 2020 (PIA23645), public domain. Cropped.",
  ),
  draw(ctx, w, h, t) {
    if (!(dot.complete && dot.naturalWidth)) {
      drawLabel(
        ctx,
        w / 2,
        h / 2,
        tr("Henter bildet …", "Fetching the picture …"),
        "#94a3b8",
        "center",
      );
      return;
    }
    const size = Math.max(w, h);
    const x0 = (w - size) / 2;
    const y0 = (h - size) / 2;
    ctx.drawImage(dot, x0, y0, size, size);
    if (ring) {
      const ex = x0 + EARTH_AT[0] * size;
      const ey = y0 + EARTH_AT[1] * size;
      ctx.strokeStyle = `rgba(253,230,138,${0.55 + 0.35 * Math.sin(t * 2.5)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ex, ey, 14, 0, Math.PI * 2);
      ctx.stroke();
      drawLabel(ctx, ex + 20, ey + 4, tr("jorda", "the Earth"), "#fde68a");
    }
  },
  controls: () =>
    `<button type="button" class="btn" data-ring aria-pressed="${ring}">${tr("Vis hvor jorda er", "Show where the Earth is")}</button>`,
  act(el) {
    if (!el.matches("[data-ring]")) return;
    ring = !ring;
    el.setAttribute("aria-pressed", String(ring));
  },
};

export const FAR_CARDS: readonly Card[] = [airCard, transitCard, dotCard];
