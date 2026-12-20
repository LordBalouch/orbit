/* ORBIT, level 2: the words and colours of the solar system. Names in the data are English;
   the Norwegian ones are here. */

import { EN, tr } from "../shared/language.ts";

type Bilingual = readonly [no: string, en: string];

/** Norwegian names of the planets, moons and the Sun, where they differ from the English. */
const NAMES_NO: Readonly<Record<string, string>> = {
  Sun: "Sola",
  Mercury: "Merkur",
  Earth: "Jorda",
  Neptune: "Neptun",
  Moon: "Månen",
  Ganymede: "Ganymedes",
  Callisto: "Kallisto",
};
/** A planet's or moon's name in the page's language. */
export const bodyName = (name: string): string => (EN ? name : (NAMES_NO[name] ?? name));
/** The English name for a Norwegian one (old links), or the name itself. */
export const englishName = (name: string): string =>
  Object.keys(NAMES_NO).find((en) => NAMES_NO[en].toLowerCase() === name.toLowerCase()) ?? name;

/** The groups of small bodies, as the pipeline numbers them. */
export const GROUPS: readonly Bilingual[] = [
  ["Jordnære", "Near Earth"],
  ["Hovedbeltet", "Main belt"],
  ["Jupiters trojanere", "Jupiter trojans"],
  ["Kentaurer", "Centaurs"],
  ["Kuiperbeltet", "Kuiper belt"],
  ["Kometer", "Comets"],
  ["Andre", "Other"],
];
export const COMETS = 5;
/** One of a group: "a near-Earth object". */
export const GROUP_ONE: readonly string[] = EN
  ? ["Near-Earth object", "Main-belt asteroid", "Jupiter trojan", "Centaur", "Kuiper belt object", "Comet", "Minor planet"]
  : ["Jordnært objekt", "Asteroide i hovedbeltet", "Jupiter-trojaner", "Kentaur", "Objekt i Kuiperbeltet", "Komet", "Småplanet"]; // prettier-ignore
export const GROUP_COLORS = [
  "#fb7185",
  "#cbd5e1",
  "#f59e0b",
  "#a78bfa",
  "#22d3ee",
  "#fde047",
  "#64748b",
];
export const GROUP_SIZE = [2.2, 1.9, 2.1, 2.6, 2.2, 2.6, 1.9];

/** JPL's orbit classes. */
const CLASSES: Readonly<Record<string, Bilingual>> = {
  APO: ["Apollo (krysser jordbanen utenfra)", "Apollo (crosses Earth's orbit from outside)"],
  ATE: ["Aten (krysser jordbanen innenfra)", "Aten (crosses Earth's orbit from inside)"],
  AMO: ["Amor (kommer nær jordbanen)", "Amor (comes close to Earth's orbit)"],
  IEO: ["Atira (helt innenfor jordbanen)", "Atira (entirely inside Earth's orbit)"],
  MBA: ["Hovedbeltet", "Main belt"],
  IMB: ["Indre hovedbelte", "Inner main belt"],
  OMB: ["Ytre hovedbelte", "Outer main belt"],
  MCA: ["Krysser Mars-banen", "Mars-crosser"],
  TJN: ["Jupiters trojanere", "Jupiter trojans"],
  CEN: ["Kentaur", "Centaur"],
  TNO: ["Bortenfor Neptun", "Beyond Neptune"],
  PAA: ["Parabolsk bane", "Parabolic orbit"],
  HYA: ["Hyperbolsk bane", "Hyperbolic orbit"],
  AST: ["Asteroide", "Asteroid"],
  JFc: ["Jupiter-familiekomet", "Jupiter-family comet"],
  JFC: ["Jupiter-familiekomet", "Jupiter-family comet"],
  HTC: ["Halley-type komet", "Halley-type comet"],
  ETc: ["Encke-type komet", "Encke-type comet"],
  CTc: ["Chiron-type komet", "Chiron-type comet"],
  COM: ["Komet", "Comet"],
  PAR: ["Komet i parabolsk bane", "Comet on a parabolic orbit"],
  HYP: ["Komet i hyperbolsk bane", "Comet on a hyperbolic orbit"],
};
export const className = (code: string): string => {
  const name = CLASSES[code];
  return name ? tr(...name) : code;
};

export const PLANET_COLORS: Readonly<Record<string, string>> = {
  Mercury: "#c8c3bc",
  Venus: "#f2d49b",
  Earth: "#5aa9ff",
  Mars: "#ff7a4f",
  Jupiter: "#e8c39e",
  Saturn: "#f4e2a1",
  Uranus: "#9fe3f0",
  Neptune: "#6d8bff",
};
export const PLANET_SIZE: Readonly<Record<string, number>> = {
  Mercury: 7,
  Venus: 9,
  Earth: 9,
  Mars: 8,
  Jupiter: 13,
  Saturn: 12,
  Uranus: 10,
  Neptune: 10,
};
const MOON_COLORS: Readonly<Record<string, string>> = {
  Moon: "#c8c3bc",
  Io: "#e8d27a",
  Europa: "#e3d6bd",
  Titan: "#d9a441",
  Triton: "#cfd8dc",
  Charon: "#b9aa9a",
};
export const moonColor = (name: string): string => MOON_COLORS[name] ?? "#bdb6ab";
export const CRAFT_COLOR = "#fbbf24";

export type NearList = "risk" | "closest" | "next";
/** Near Earth: the three lists and their colours (same order as the side panel's tabs). */
export const NEAR_LISTS: readonly (readonly [NearList, string, string])[] = [
  ["risk", tr("Størst risiko", "Highest risk"), "#fb7185"],
  ["closest", tr("Kommer nærmest", "Closest"), "#f59e0b"],
  ["next", tr("De neste", "Coming up"), "#22d3ee"],
];

export const TORINO: readonly string[] = EN
  ? ["0: no hazard", "1: normal, a collision is extremely unlikely", "2: meriting attention, a collision is very unlikely",
    "3: meriting attention", "4: meriting attention", "5: threatening", "6: threatening", "7: threatening", "8: certain collision", "9: certain collision", "10: certain collision"]
  : ["0: ingen fare som er verdt å nevne", "1: normalt, et treff er svært usannsynlig", "2: verdt å følge med på, et treff er svært usannsynlig",
    "3: verdt å følge med på", "4: verdt å følge med på", "5: truende", "6: truende", "7: truende", "8: sikkert treff", "9: sikkert treff", "10: sikkert treff"]; // prettier-ignore

/** What the James Webb telescope looks at, in Norwegian. */
const JWST_CATEGORIES: Readonly<Record<string, string>> = {
  Galaxy: "Galakse",
  Star: "Stjerne",
  "Stellar Cluster": "Stjernehop",
  Calibration: "Kalibrering",
  "Clusters of Galaxies": "Galaksehop",
  "Solar System": "Solsystemet",
  Exoplanets: "Eksoplaneter",
  Exoplanet: "Eksoplanet",
  "Stellar Population": "Stjernebefolkning",
  ISM: "Gass og støv mellom stjernene",
};
export const jwstCategory = (category: string): string =>
  EN ? category : (JWST_CATEGORIES[category] ?? category);

/** How many moons each planet is known to have (IAU and NASA, as of 2025: new small moons are
    still being found, most of them a few kilometres across). */
export const KNOWN_MOONS: Readonly<Record<string, number>> = {
  Mercury: 0,
  Venus: 0,
  Earth: 1,
  Mars: 2,
  Jupiter: 97,
  Saturn: 274,
  Uranus: 29,
  Neptune: 16,
  Pluto: 5,
};

/** One thing worth knowing about each of the moons we draw. */
const MOON_FACTS: Readonly<Record<string, Bilingual>> = {
  Moon: [
    "Det eneste stedet utenfor jorda der mennesker har gått. Den bremser jordas rotasjon og fjerner seg 3,8 cm hvert år.",
    "The only place beyond Earth where people have walked. It slows Earth's spin and moves 3.8 cm further away every year.",
  ],
  Phobos: [
    "Går rundt Mars tre ganger på et Mars-døgn og kommer nesten 2 cm nærmere hvert år. Om 30–50 millioner år rives den i stykker.",
    "Goes round Mars three times in a Martian day and comes almost 2 cm closer every year. In 30–50 million years it will be torn apart.",
  ],
  Deimos: [
    "Bare 12 km tvers over. Fra bakken på Mars ser den ut som en klar stjerne.",
    "Only 12 km across. From the ground on Mars it looks like a bright star.",
  ],
  Io: [
    "Det mest vulkanske stedet i solsystemet, med over 400 aktive vulkaner. Tidevannet fra Jupiter elter og varmer den innvendig.",
    "The most volcanic place in the Solar System, with more than 400 active volcanoes. Jupiter's tides knead and heat it from inside.",
  ],
  Europa: [
    "Under isskorpen ligger et hav av saltvann med mer vann enn alle havene på jorda. Europa Clipper kommer fram i 2030.",
    "Under the ice crust lies an ocean of salt water holding more water than all of Earth's oceans. Europa Clipper arrives in 2030.",
  ],
  Ganymede: [
    "Den største månen i solsystemet, større enn Merkur, og den eneste med eget magnetfelt. ESAs JUICE skal gå i bane rundt den fra 2034.",
    "The largest moon in the Solar System, bigger than Mercury, and the only one with its own magnetic field. ESA's JUICE is to orbit it from 2034.",
  ],
  Callisto: [
    "En av de mest kraterdekte overflatene vi kjenner, nesten uforandret på fire milliarder år.",
    "One of the most heavily cratered surfaces we know, almost unchanged for four billion years.",
  ],
  Mimas: [
    "Krateret Herschel er en tredel så bredt som hele månen, så Mimas ligner Dødsstjernen fra Star Wars.",
    "The crater Herschel is a third as wide as the whole moon, so Mimas looks like the Death Star from Star Wars.",
  ],
  Enceladus: [
    "Spruter vann ut i rommet fra sprekker ved sørpolen. Sprutene fryser og lager Saturns E-ring.",
    "Sprays water into space from cracks at its south pole. The spray freezes and makes Saturn's E ring.",
  ],
  Tethys: [
    "Dalen Ithaca Chasma er 2000 km lang og går nesten tre firedeler rundt månen.",
    "The valley Ithaca Chasma is 2,000 km long and runs nearly three quarters of the way round the moon.",
  ],
  Dione: [
    "Lyse isklipper, flere hundre meter høye, går på kryss og tvers over den ene halvkula.",
    "Bright ice cliffs, several hundred metres high, criss-cross one hemisphere.",
  ],
  Rhea: [
    "Saturns nest største måne er nesten bare is, og har et svært tynt lag av oksygen og karbondioksid rundt seg.",
    "Saturn's second-largest moon is almost all ice, wrapped in a very thin layer of oxygen and carbon dioxide.",
  ],
  Titan: [
    "Den eneste månen med tykk atmosfære, og det eneste stedet utenom jorda med innsjøer, av metan og etan. Huygens landet der i 2005, og Dragonfly skal fly der fra 2034.",
    "The only moon with a thick atmosphere, and the only place besides Earth with lakes, of methane and ethane. Huygens landed there in 2005, and Dragonfly is to fly there from 2034.",
  ],
  Iapetus: [
    "Den ene halvkula er mørk som kull, den andre hvit som snø, og langs ekvator går en rygg opptil 20 km høy.",
    "One hemisphere is dark as coal, the other white as snow, and a ridge up to 20 km high runs along the equator.",
  ],
  Miranda: [
    "Et lappeteppe av ulike landskap, og klippen Verona Rupes kan være den høyeste i solsystemet.",
    "A patchwork of different landscapes, and the cliff Verona Rupes may be the tallest in the Solar System.",
  ],
  Ariel: [
    "Den lyseste av de store Uranus-månene, med lange dalsystemer og trolig den yngste overflaten.",
    "The brightest of Uranus's large moons, with long valley systems and probably the youngest surface.",
  ],
  Umbriel: [
    "Den mørkeste av de store Uranus-månene, med en lys ring, Wunda, nær ekvator.",
    "The darkest of Uranus's large moons, with a bright ring, Wunda, near its equator.",
  ],
  Titania: [
    "Den største Uranus-månen, oppkalt etter alvedronningen i Shakespeares «En midtsommernattsdrøm».",
    "The largest moon of Uranus, named after the fairy queen in Shakespeare's A Midsummer Night's Dream.",
  ],
  Oberon: [
    "Den ytterste store Uranus-månen, oppkalt etter alvekongen i «En midtsommernattsdrøm». Overflaten er full av kratre.",
    "The outermost large moon of Uranus, named after the fairy king in A Midsummer Night's Dream. Its surface is full of craters.",
  ],
  Triton: [
    "Går baklengs rundt Neptun og er trolig et fanget objekt fra Kuiperbeltet. Voyager 2 så geysirer av nitrogen der i 1989.",
    "Goes round Neptune backwards and is probably a captured Kuiper belt object. Voyager 2 saw nitrogen geysers there in 1989.",
  ],
  Charon: [
    "Halvparten så bred som Pluto. De to går rundt et punkt mellom seg og snur alltid samme side mot hverandre.",
    "Half as wide as Pluto. The two circle a point between them and always turn the same face to each other.",
  ],
};
export const moonFact = (name: string): string => {
  const fact = MOON_FACTS[name];
  return fact ? tr(...fact) : "";
};
