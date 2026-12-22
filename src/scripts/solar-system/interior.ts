/* ORBIT, level 2: what is inside. A quarter cut through each world, from the centre out, with
   the layers as seismology (Earth, the Moon, Mars by InSight), gravity fields (Juno, Cassini,
   Galileo) and models give them. Deep inside, most of it is inferred: the figures are round,
   and the text says where the uncertainty is large. */

import { LOCALE, tr } from "../shared/language.ts";

type Kind =
  | "crust"
  | "mantle"
  | "core"
  | "inner"
  | "ocean"
  | "ice"
  | "gas"
  | "metal"
  | "magma"
  | "zone"
  | "rock";
/** Outer radius of the layer (km), its kind and its name. Listed from the outside in. */
type Layer = readonly [number, Kind, string, string];

const COLORS: Record<Kind, string> = {
  crust: "#a16207",
  mantle: "#c2410c",
  magma: "#ef4444",
  core: "#f59e0b",
  inner: "#fde68a",
  ocean: "#2563eb",
  ice: "#bae6fd",
  gas: "#e7c9a0",
  metal: "#94a3b8",
  zone: "#fb923c",
  rock: "#78716c",
};

const LAYERS: Record<string, { layers: readonly Layer[]; note: [string, string] }> = {
  Sun: {
    layers: [
      [695700, "zone", "Konveksjonssonen", "Convection zone"],
      [487000, "mantle", "Strålingssonen", "Radiative zone"],
      [
        174000,
        "inner",
        "Kjernen, der hydrogen blir til helium",
        "Core, where hydrogen becomes helium",
      ],
    ],
    note: [
      "Lyset fra kjernen bruker over hundre tusen år på å slippe ut gjennom strålingssonen; resten av veien bæres varmen av kokende gass.",
      "Light from the core takes over a hundred thousand years to escape the radiative zone; the rest of the way, boiling gas carries the heat.",
    ],
  },
  Mercury: {
    layers: [
      [2440, "crust", "Skorpe", "Crust"],
      [2405, "mantle", "Mantel", "Mantle"],
      [2020, "core", "Flytende jernkjerne", "Liquid iron core"],
      [1000, "inner", "Fast indre kjerne", "Solid inner core"],
    ],
    note: [
      "Kjernen fyller 83 % av radien, mer enn i noen annen planet: kanskje ble mye av mantelen slått bort i en kollisjon.",
      "The core fills 83% of the radius, more than in any other planet: perhaps much of the mantle was knocked away in a collision.",
    ],
  },
  Venus: {
    layers: [
      [6052, "crust", "Skorpe", "Crust"],
      [6020, "mantle", "Mantel", "Mantle"],
      [3000, "core", "Jernkjerne (ikke målt)", "Iron core (not measured)"],
    ],
    note: [
      "Ingen har målt skjelv på Venus. Kjernen antas å være som jordas, men uten magnetfelt.",
      "No one has measured quakes on Venus. The core is thought to be like Earth's, but without a magnetic field.",
    ],
  },
  Earth: {
    layers: [
      [6371, "crust", "Skorpe", "Crust"],
      [6336, "mantle", "Øvre mantel", "Upper mantle"],
      [5711, "rock", "Nedre mantel", "Lower mantle"],
      [3480, "core", "Flytende ytre kjerne", "Liquid outer core"],
      [1221, "inner", "Fast indre kjerne", "Solid inner core"],
    ],
    note: [
      "Kjent fra jordskjelv: bølgene bøyer av og blir borte i den flytende ytre kjernen, der strømmene lager magnetfeltet.",
      "Known from earthquakes: the waves bend and vanish in the liquid outer core, where the currents make the magnetic field.",
    ],
  },
  Moon: {
    layers: [
      [1737, "crust", "Skorpe", "Crust"],
      [1697, "mantle", "Mantel", "Mantle"],
      [480, "magma", "Delvis smeltet lag", "Partly molten layer"],
      [330, "core", "Flytende ytre kjerne", "Liquid outer core"],
      [240, "inner", "Fast indre kjerne", "Solid inner core"],
    ],
    note: [
      "Apollo-astronautene satte ut seismometre som målte måneskjelv i åtte år.",
      "The Apollo astronauts set out seismometers that recorded moonquakes for eight years.",
    ],
  },
  Mars: {
    layers: [
      [3390, "crust", "Skorpe", "Crust"],
      [3350, "mantle", "Mantel", "Mantle"],
      [1830, "magma", "Smeltet lag", "Molten layer"],
      [1650, "core", "Flytende kjerne av jern og svovel", "Liquid core of iron and sulphur"],
    ],
    note: [
      "InSight målte marsskjelv i fire år: kjernen er flytende og lettere enn ventet, og over den ligger et lag smeltet stein.",
      "InSight recorded marsquakes for four years: the core is liquid and lighter than expected, with a layer of molten rock above it.",
    ],
  },
  Ceres: {
    layers: [
      [470, "crust", "Skorpe av is, salt og stein", "Crust of ice, salt and rock"],
      [430, "rock", "Gjørmete mantel med saltvann", "Muddy mantle with brine"],
    ],
    note: [
      "Dawn fant saltavsetninger i Occator-krateret: saltvann har nådd overflaten nylig.",
      "Dawn found salt deposits in Occator crater: brine has reached the surface recently.",
    ],
  },
  Jupiter: {
    layers: [
      [71492, "gas", "Hydrogen og helium, skyene øverst", "Hydrogen and helium, the clouds on top"],
      [56000, "metal", "Metallisk hydrogen", "Metallic hydrogen"],
      [30000, "core", "Utvannet kjerne av stein og is", "Diluted core of rock and ice"],
    ],
    note: [
      "Trykket presser hydrogenet til et flytende metall som leder strøm. Juno fant at kjernen ikke har skarp kant, men løser seg opp utover.",
      "The pressure squeezes hydrogen into a liquid metal that conducts electricity. Juno found that the core has no sharp edge but thins out outwards.",
    ],
  },
  Saturn: {
    layers: [
      [60268, "gas", "Hydrogen og helium", "Hydrogen and helium"],
      [30000, "metal", "Metallisk hydrogen", "Metallic hydrogen"],
      [18000, "core", "Utvannet kjerne av stein og is", "Diluted core of rock and ice"],
    ],
    note: [
      "Bølger i ringene, målt av Cassini, viser at kjernen er stor og uklar.",
      "Waves in the rings, measured by Cassini, show that the core is large and fuzzy.",
    ],
  },
  Uranus: {
    layers: [
      [25559, "gas", "Hydrogen, helium og metan", "Hydrogen, helium and methane"],
      [
        20000,
        "ice",
        "Varm «is» av vann, ammoniakk og metan",
        "Hot «ice» of water, ammonia and methane",
      ],
      [5000, "rock", "Steinkjerne", "Rocky core"],
    ],
    note: [
      "Bare Voyager 2 har vært der, så lagene er modeller. Dypt nede kan det regne diamanter.",
      "Only Voyager 2 has been there, so the layers are models. Deep down it may rain diamonds.",
    ],
  },
  Neptune: {
    layers: [
      [24764, "gas", "Hydrogen, helium og metan", "Hydrogen, helium and methane"],
      [
        19000,
        "ice",
        "Varm «is» av vann, ammoniakk og metan",
        "Hot «ice» of water, ammonia and methane",
      ],
      [5000, "rock", "Steinkjerne", "Rocky core"],
    ],
    note: [
      "Som Uranus: en tynn gassdrakt over et tykt, varmt hav av «is» under enormt trykk.",
      "Like Uranus: a thin coat of gas over a thick, hot sea of «ice» under enormous pressure.",
    ],
  },
  Io: {
    layers: [
      [1821, "crust", "Skorpe", "Crust"],
      [1780, "magma", "Mantel med smeltet stein", "Mantle with molten rock"],
      [950, "core", "Jernkjerne", "Iron core"],
    ],
    note: [
      "Tidevannet fra Jupiter elter Io og smelter steinen: over 400 vulkaner er i virksomhet.",
      "Jupiter's tides knead Io and melt its rock: over 400 volcanoes are active.",
    ],
  },
  Europa: {
    layers: [
      [1561, "ice", "Isskall", "Ice shell"],
      [1540, "ocean", "Saltvannshav", "Salt-water ocean"],
      [1440, "rock", "Steinmantel", "Rocky mantle"],
      [600, "core", "Jernkjerne", "Iron core"],
    ],
    note: [
      "Havet under isen har trolig dobbelt så mye vann som alle havene på jorda. Europa Clipper kommer fram i 2030.",
      "The ocean under the ice probably holds twice as much water as all Earth's oceans. Europa Clipper arrives in 2030.",
    ],
  },
  Ganymede: {
    layers: [
      [2631, "ice", "Isskorpe", "Ice crust"],
      [2480, "ocean", "Saltvannshav", "Salt-water ocean"],
      [2380, "ice", "Is under høyt trykk", "High-pressure ice"],
      [1830, "rock", "Steinmantel", "Rocky mantle"],
      [700, "core", "Jernkjerne, med magnetfelt", "Iron core, with a magnetic field"],
    ],
    note: [
      "Den eneste månen med eget magnetfelt. ESAs JUICE skal gå i bane rundt den fra 2034.",
      "The only moon with its own magnetic field. ESA's JUICE will orbit it from 2034.",
    ],
  },
  Callisto: {
    layers: [
      [2410, "ice", "Isskorpe", "Ice crust"],
      [2250, "ocean", "Mulig hav", "Possible ocean"],
      [2150, "rock", "Blanding av is og stein", "Mix of ice and rock"],
    ],
    note: [
      "Callisto er knapt delt i lag: is og stein har ikke skilt seg helt.",
      "Callisto is barely layered: ice and rock have not fully separated.",
    ],
  },
  Enceladus: {
    layers: [
      [252, "ice", "Isskall", "Ice shell"],
      [230, "ocean", "Globalt hav", "Global ocean"],
      [190, "rock", "Porøs steinkjerne", "Porous rocky core"],
    ],
    note: [
      "Sprekker ved sørpolen sprayer havvann ut i rommet; Cassini fløy gjennom og fant salt og organiske stoffer.",
      "Cracks at the south pole spray sea water into space; Cassini flew through and found salt and organic compounds.",
    ],
  },
  Titan: {
    layers: [
      [2575, "ice", "Isskorpe", "Ice crust"],
      [2475, "ocean", "Hav av saltvann", "Ocean of salt water"],
      [2200, "ice", "Is under høyt trykk", "High-pressure ice"],
      [2050, "rock", "Kjerne av vannrik stein", "Core of watery rock"],
    ],
    note: [
      "Under metansjøene på overflaten ligger trolig et dypt hav av vann.",
      "Under the methane lakes on the surface there is probably a deep ocean of water.",
    ],
  },
  Pluto: {
    layers: [
      [
        1188,
        "ice",
        "Skorpe av vannis, nitrogen og metan",
        "Crust of water ice, nitrogen and methane",
      ],
      [1030, "ocean", "Mulig hav", "Possible ocean"],
      [880, "rock", "Steinkjerne", "Rocky core"],
    ],
    note: [
      "Sputnik Planitia, det lyse «hjertet», kan ligge over et hav som har dratt Pluto rundt.",
      "Sputnik Planitia, the bright «heart», may lie over an ocean that has turned Pluto round.",
    ],
  },
};

/** The layers of a world, outside in, or undefined. */
export const layersOf = (name: string) => LAYERS[name]?.layers;

/** The drawn radii (0–1), outside in: no layer thinner than `min` of the radius, so a crust a
    few tens of kilometres thick still shows. */
export function drawnRadii(layers: readonly Layer[], min = 0.04): number[] {
  const R = layers[0][0];
  const out: number[] = [];
  let last = Infinity;
  for (const l of layers) {
    const r = Math.min(l[0] / R, last - min);
    out.push(Math.max(r, 0));
    last = r;
  }
  return out;
}

const nf = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

/** The section «Gjennom kloden» for a world (English name), or "". */
export function interiorHtml(name: string): string {
  const w = LAYERS[name];
  if (!w) return "";
  const R = w.layers[0][0];
  const radii = drawnRadii(w.layers);
  const S = 150;
  const arcs = radii
    .map((r, i) => {
      const q = (r * S).toFixed(1);
      return `<path d="M4 ${S + 4}V${(S + 4 - r * S).toFixed(1)}A${q} ${q} 0 0 1 ${(4 + r * S).toFixed(1)} ${S + 4}Z" fill="${COLORS[w.layers[i][1]]}"/>`;
    })
    .join("");
  const rows = w.layers
    .map((l, i) => {
      const inner = w.layers[i + 1]?.[0] ?? 0;
      const depth =
        inner === 0
          ? tr(`radius ${nf.format(l[0])} km`, `radius ${nf.format(l[0])} km`)
          : `${nf.format(R - l[0])}–${nf.format(R - inner)} km ${tr("ned", "down")}`;
      return `<li><i style="background:${COLORS[l[1]]}"></i><span>${tr(l[2], l[3])}</span><small>${depth}</small></li>`;
    })
    .join("");
  const thin = radii.some((r, i) => Math.abs(r - w.layers[i][0] / R) > 0.005);
  return `<div class="kicker" style="margin-top:14px">${tr("Gjennom kloden", "Through the world")}</div>
    <div class="interior"><svg viewBox="0 0 ${S + 8} ${S + 8}" role="img" aria-label="${tr("Snitt gjennom kloden", "A cut through the world")}">${arcs}</svg><ul>${rows}</ul></div>
    <p class="note">${tr(w.note[0], w.note[1])}${thin ? tr(" Tynne lag er tegnet tykkere.", " Thin layers are drawn thicker.") : ""}</p>`;
}
