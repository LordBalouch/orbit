/* ORBIT, theme: sizes. Things side by side at true scale, from the Planck length to the
   observable universe: 62 powers of ten in one zoom.

   The layout: the things stand in a row, smallest first, each with its left edge about 1.5 of
   its own sizes from the left edge of the screen (or further, to keep clear of the one before).
   Zooming scales round that left edge, so as the view widens, each thing slides towards it and
   shrinks, and the next one comes in from the right. A thing fills a third of the width when
   it is in focus. The zoom is the log10 of how many metres the screen spans. */

import { LOCALE, tr } from "../shared/language.ts";

const LIGHT_YEAR = 9.4607e15; // m
const AU = 1.495978707e11; // m
const SUN_RADIUS = 6.957e8; // m
const SUN_MASS = 1.98892e30; // kg

/** The diameter of a black hole's horizon, 4GM/c², in metres. */
export const horizonDiameter = (solarMasses: number): number =>
  (4 * 6.6743e-11 * solarMasses * SUN_MASS) / 299792458 ** 2;

type ThingKind =
  | "quantum"
  | "particle"
  | "atom"
  | "molecule"
  | "life"
  | "small"
  | "rock"
  | "human"
  | "earthly"
  | "own"
  | "iss"
  | "rocket"
  | "neutron"
  | "planet"
  | "star"
  | "bh"
  | "galaxy"
  | "region";

export interface Thing {
  key: string;
  kind: ThingKind;
  /** Across, in metres. */
  size: number;
  name: string;
  color: string;
  text: string;
  /** The distance from the anchor to its left edge, in metres. */
  left: number;
}

/** key, kind, size (m), name in Norwegian and English, colour, text in Norwegian and English. */
type Row = readonly [string, ThingKind, number, string, string, string, string, string];

const ROWS: readonly Row[] = [
  [
    "planck",
    "quantum",
    1.616e-35,
    "Plancklengden",
    "The Planck length",
    "#a78bfa",
    "Den minste lengden fysikken vår gir mening til. Her bryter både kvantemekanikken og relativitetsteorien sammen, og rommet selv er kanskje et boblende skum.",
    "The smallest length our physics makes sense of. Here both quantum mechanics and relativity break down, and space itself is perhaps a bubbling foam.",
  ],
  [
    "string",
    "quantum",
    1e-34,
    "En streng (hypotese)",
    "A string (hypothesis)",
    "#fbbf24",
    "Strengteorien sier at alle partikler er bittesmå vibrerende strenger, noen få plancklengder lange, og at måten de svinger på avgjør hvilken partikkel de er. Ingen har sett en; størrelsen er et anslag.",
    "String theory says every particle is a tiny vibrating string, a few Planck lengths long, and that the way it vibrates decides which particle it is. Nobody has seen one; the size is a guess.",
  ],
  [
    "electron",
    "particle",
    1e-22,
    "Et elektron",
    "An electron",
    "#60a5fa",
    "Så vidt vi vet et punkt uten utstrekning. Målingene sier bare at det er mindre enn rundt 10⁻²² m, og det er det som er tegnet.",
    "As far as we know a point with no size at all. The measurements only say it is smaller than about 10⁻²² m, and that is what is drawn.",
  ],
  [
    "quark",
    "particle",
    1e-19,
    "En kvark",
    "A quark",
    "#f87171",
    "Protoner og nøytroner er laget av tre kvarker hver. Også kvarkene ser ut som punkter: LHC sier at de er mindre enn rundt 10⁻¹⁹ m.",
    "Protons and neutrons are made of three quarks each. Quarks too look like points: the LHC says they are smaller than about 10⁻¹⁹ m.",
  ],
  [
    "proton",
    "particle",
    1.68e-15,
    "Et proton",
    "A proton",
    "#fb7185",
    "Kjernen i hydrogenatomet: tre kvarker holdt sammen av gluoner. Nesten all massen kommer fra energien i bindingen, ikke fra kvarkene selv.",
    "The nucleus of a hydrogen atom: three quarks held together by gluons. Almost all its mass comes from the energy of the binding, not from the quarks themselves.",
  ],
  [
    "gold-nucleus",
    "particle",
    1.4e-14,
    "Kjernen i et gullatom",
    "The nucleus of a gold atom",
    "#fbbf24",
    "79 protoner og 118 nøytroner, pakket tettere enn noe annet på jorda. Atomet rundt er 20 000 ganger større.",
    "79 protons and 118 neutrons, packed tighter than anything else on Earth. The atom round it is 20,000 times bigger.",
  ],
  [
    "hydrogen",
    "atom",
    1.06e-10,
    "Et hydrogenatom",
    "A hydrogen atom",
    "#93c5fd",
    "Ett proton og ett elektron. Elektronet er ingen kule i bane, men en sky av sannsynlighet. Kjernen er 60 000 ganger mindre enn atomet.",
    "One proton and one electron. The electron is no ball in orbit but a cloud of probability. The nucleus is 60,000 times smaller than the atom.",
  ],
  [
    "water",
    "molecule",
    2.75e-10,
    "Et vannmolekyl",
    "A water molecule",
    "#38bdf8",
    "Ett oksygenatom og to hydrogenatomer i 104,5 graders vinkel. Et glass vann har rundt 8 · 10²⁴ av dem.",
    "One oxygen atom and two hydrogen atoms at an angle of 104.5 degrees. A glass of water holds about 8 · 10²⁴ of them.",
  ],
  [
    "buckyball",
    "molecule",
    1e-9,
    "Et fotballmolekyl (C₆₀)",
    "A buckyball (C₆₀)",
    "#94a3b8",
    "60 karbonatomer formet som en fotball. Oppdaget i 1985, og i 2010 funnet i en stjernetåke i rommet.",
    "60 carbon atoms shaped like a football. Discovered in 1985, and in 2010 found in a nebula out in space.",
  ],
  [
    "dna",
    "molecule",
    2e-9,
    "DNA",
    "DNA",
    "#60a5fa",
    "Arvestoffet: to tråder snodd rundt hverandre, 2 nm tykt. Strukket ut er DNA-et i én av cellene dine rundt 2 meter langt.",
    "The stuff of heredity: two strands twisted round each other, 2 nm thick. Stretched out, the DNA in one of your cells is about 2 metres long.",
  ],
  [
    "hemoglobin",
    "molecule",
    5.5e-9,
    "Hemoglobin",
    "Haemoglobin",
    "#ef4444",
    "Proteinet som frakter oksygen i blodet: fire deler, hver med et jernatom som binder ett oksygenmolekyl. Hvert rødt blodlegeme har rundt 270 millioner av dem.",
    "The protein that carries oxygen in the blood: four parts, each with an iron atom that binds one oxygen molecule. Each red blood cell holds about 270 million.",
  ],
  [
    "virus",
    "life",
    1e-7,
    "Et koronavirus",
    "A coronavirus",
    "#cbd5e1",
    "SARS-CoV-2, med piggene det fester seg til cellene med. Sju hundre side om side er like brede som et hårstrå.",
    "SARS-CoV-2, with the spikes it holds on to cells with. Seven hundred side by side are as wide as a hair.",
  ],
  [
    "bacterium",
    "life",
    2e-6,
    "En bakterie (E. coli)",
    "A bacterium (E. coli)",
    "#86efac",
    "En vanlig tarmbakterie. Den svømmer med halene sine (flageller), og deler seg hvert 20. minutt når den har det godt.",
    "A common gut bacterium. It swims with its tails (flagella), and divides every 20 minutes when life is good.",
  ],
  [
    "red-blood-cell",
    "life",
    7.5e-6,
    "Et rødt blodlegeme",
    "A red blood cell",
    "#dc2626",
    "Formet som en smultring uten hull, så det kan klemme seg gjennom de tynneste blodårene. Du har rundt 25 billioner av dem.",
    "Shaped like a doughnut without the hole, so it can squeeze through the thinnest blood vessels. You have about 25 trillion of them.",
  ],
  [
    "hair",
    "small",
    7e-5,
    "Et hårstrå",
    "A hair",
    "#7c4a2d",
    "Et vanlig hårstrå er rundt 0,07 mm tykt (størrelsen her er tykkelsen). Det er omtrent det minste øyet ditt kan se.",
    "A usual hair is about 0.07 mm thick (the size here is the thickness). That is about the smallest your eye can see.",
  ],
  [
    "sand",
    "small",
    5e-4,
    "Et sandkorn",
    "A grain of sand",
    "#d6b47a",
    "Et middels sandkorn, mest kvarts. Det er trolig flere stjerner i det observerbare universet enn sandkorn på alle strendene på jorda.",
    "A medium grain of sand, mostly quartz. There are probably more stars in the observable universe than grains of sand on all the Earth's beaches.",
  ],
  [
    "flea",
    "small",
    2.5e-3,
    "En loppe",
    "A flea",
    "#7c2d12",
    "Hopper rundt hundre ganger sin egen kroppslengde.",
    "Jumps about a hundred times its own body length.",
  ],
  [
    "ant",
    "small",
    5e-3,
    "En maur",
    "An ant",
    "#3f2a1d",
    "En vanlig maur, rundt 5 mm. Den kan bære mange ganger sin egen vekt.",
    "A common ant, about 5 mm. It can carry many times its own weight.",
  ],
  [
    "sugar-cube",
    "small",
    1.6e-2,
    "En sukkerbit",
    "A sugar cube",
    "#f8fafc",
    "1,6 cm på hver kant. Rusbiten på 10 cm, som er det minste som spores i bane rundt jorda, er seks ganger så stor.",
    "1.6 cm along each edge. The 10 cm piece of debris, the smallest thing tracked in orbit round the Earth, is six times bigger.",
  ],
  [
    "debris",
    "rock",
    0.1,
    "En rusbit på 10 cm",
    "A 10 cm piece of debris",
    "#94a3b8",
    "Det minste som spores i bane rundt jorda. Den treffer med opptil 15 km/s, med kraften til en bilbombe.",
    "The smallest thing tracked in orbit round the Earth. It hits at up to 15 km/s, with the force of a car bomb.",
  ],
  [
    "person",
    "human",
    1.75,
    "Et menneske",
    "A person",
    "#e2ecf7",
    "Målestokken for resten.",
    "The yardstick for the rest.",
  ],
  [
    "whale",
    "earthly",
    30,
    "En blåhval",
    "A blue whale",
    "#5d7d9c",
    "Opptil 30 m lang: det største dyret som noen gang har levd, større enn noen dinosaur. Hjertet er på størrelse med en liten bil.",
    "Up to 30 m long: the largest animal that has ever lived, bigger than any dinosaur. Its heart is the size of a small car.",
  ],
  [
    "pitch",
    "earthly",
    105,
    "En fotballbane",
    "A football pitch",
    "#46963f",
    "105 × 68 m, som på Ullevaal. Romstasjonen ISS er omtrent like stor.",
    "105 × 68 m, as at Ullevaal. The space station ISS is about as big.",
  ],
  [
    "eiffel",
    "earthly",
    330,
    "Eiffeltårnet",
    "The Eiffel Tower",
    "#8a6a4c",
    "330 m med antennene. Bygget til verdensutstillingen i 1889, samme år som meteren fikk sin stang av platina i Paris.",
    "330 m with its antennas. Built for the World's Fair of 1889, the same year the metre got its platinum bar in Paris.",
  ],
  [
    "galdhopiggen",
    "earthly",
    2469,
    "Galdhøpiggen",
    "Galdhøpiggen",
    "#6b6660",
    "Norges høyeste fjell, 2 469 m over havet, i Jotunheimen.",
    "Norway's highest mountain, 2,469 m above the sea, in Jotunheimen.",
  ],
  [
    "everest",
    "earthly",
    8849,
    "Mount Everest",
    "Mount Everest",
    "#7a6a5c",
    "Verdens høyeste fjell over havet, 8 849 m. Fly går omtrent så høyt.",
    "The world's highest mountain above the sea, 8,849 m. Airliners fly about this high.",
  ],
  [
    "norway",
    "earthly",
    1.778e6,
    "Norge",
    "Norway",
    "#4d7a54",
    "Fastlands-Norge er 1 778 km i luftlinje fra Lista til Vardø. Langs kysten, med fjorder og øyer, er det over 100 000 km.",
    "Mainland Norway is 1,778 km in a straight line from Lista to Vardø. Along the coast, with fjords and islands, it is over 100,000 km.",
  ],
  [
    "chelyabinsk",
    "rock",
    19,
    "Tsjeljabinsk-meteoren",
    "The Chelyabinsk meteor",
    "#a8a29e",
    "Sprakk 30 km over Russland i 2013. Trykkbølgen knuste vinduer i seks byer.",
    "Burst 30 km above Russia in 2013. The blast broke windows in six towns.",
  ],
  [
    "iss",
    "iss",
    109,
    "Den internasjonale romstasjonen",
    "The International Space Station",
    "#cbd5e1",
    "Det største mennesker har bygd i rommet: 109 meter med solpaneler, som en fotballbane.",
    "The largest thing people have built in space: 109 metres of solar panels, like a football pitch.",
  ],
  [
    "starship",
    "rocket",
    121,
    "Starship",
    "Starship",
    "#d1d5db",
    "Den høyeste raketten som er bygd, 121 meter med boosteren.",
    "The tallest rocket ever built, 121 metres with its booster.",
  ],
  [
    "apophis",
    "rock",
    340,
    "Apophis",
    "Apophis",
    "#a8a29e",
    "Passerer jorda 13. april 2029, nærmere enn de geostasjonære satellittene.",
    "Passes the Earth on 13 April 2029, closer than the geostationary satellites.",
  ],
  [
    "bennu",
    "rock",
    490,
    "Bennu",
    "Bennu",
    "#78716c",
    "OSIRIS-REx hentet støv fra den til jorda i 2023.",
    "OSIRIS-REx brought dust from it back to Earth in 2023.",
  ],
  [
    "67p",
    "rock",
    4100,
    "Komet 67P",
    "Comet 67P",
    "#57534e",
    "Rosetta gikk i bane rundt den i to år, og Philae landet på den.",
    "Rosetta orbited it for two years, and Philae landed on it.",
  ],
  [
    "chicxulub",
    "rock",
    10000,
    "Dinosaur-asteroiden",
    "The dinosaur asteroid",
    "#a8a29e",
    "Rundt 10 km. Traff Mexico for 66 millioner år siden og laget Chicxulub-krateret.",
    "About 10 km. Hit Mexico 66 million years ago and made the Chicxulub crater.",
  ],
  [
    "neutron-star",
    "neutron",
    2.4e4,
    "En nøytronstjerne",
    "A neutron star",
    "#bfdbfe",
    "Mer masse enn sola, presset sammen til en kule på størrelse med en by.",
    "More mass than the Sun, squeezed into a ball the size of a city.",
  ],
  [
    "phobos",
    "rock",
    22533,
    "Fobos",
    "Phobos",
    "#a8a29e",
    "Den største av Mars' to små måner. Den nærmer seg Mars og blir revet i stykker om rundt 50 millioner år.",
    "The larger of Mars' two small moons. It is closing in on Mars and will be torn apart in about 50 million years.",
  ],
  [
    "arrokoth",
    "rock",
    36000,
    "Arrokoth",
    "Arrokoth",
    "#c2410c",
    "Det fjerneste noen sonde har besøkt, 44 AU fra sola. To klumper som har smeltet sammen.",
    "The most distant thing any spacecraft has visited, 44 AU from the Sun. Two lumps stuck together.",
  ],
  [
    "ceres",
    "planet",
    939400,
    "Ceres",
    "Ceres",
    "#9ca3af",
    "Det største i asteroidebeltet, en dvergplanet.",
    "The largest thing in the asteroid belt, a dwarf planet.",
  ],
  [
    "pluto",
    "planet",
    2376600,
    "Pluto",
    "Pluto",
    "#d6c3a5",
    "Mindre enn månen vår. New Horizons fant et hjerte av nitrogenis.",
    "Smaller than our Moon. New Horizons found a heart of nitrogen ice.",
  ],
  [
    "moon",
    "planet",
    3474800,
    "Månen",
    "The Moon",
    "#d4d4d8",
    "En firedel av jorda i diameter.",
    "A quarter of the Earth across.",
  ],
  [
    "mercury",
    "planet",
    4879400,
    "Merkur",
    "Mercury",
    "#a8a29e",
    "Den minste planeten, nesten uten luft.",
    "The smallest planet, with almost no air.",
  ],
  [
    "mars",
    "planet",
    6779000,
    "Mars",
    "Mars",
    "#c2410c",
    "Halvparten av jorda i diameter.",
    "Half the Earth across.",
  ],
  [
    "earth",
    "planet",
    12742000,
    "Jorda",
    "The Earth",
    "#3b82f6",
    "12 742 km. Satellittene på nivå 1 går i et tynt skall rundt den.",
    "12,742 km. The satellites on level 1 go round it in a thin shell.",
  ],
  [
    "sirius-b",
    "star",
    1.17e7,
    "Sirius B, en hvit dverg",
    "Sirius B, a white dwarf",
    "#e0f2fe",
    "Restene av en stjerne: sola sin masse på størrelse med jorda.",
    "What is left of a star: the Sun's mass in the size of the Earth.",
  ],
  [
    "neptune",
    "planet",
    49528000,
    "Neptun",
    "Neptune",
    "#3b5bdb",
    "Fire ganger jorda.",
    "Four times the Earth.",
  ],
  [
    "jupiter",
    "planet",
    139820000,
    "Jupiter",
    "Jupiter",
    "#d9a066",
    "Elleve ganger jorda. Alle de andre planetene får plass inni den.",
    "Eleven times the Earth. All the other planets would fit inside it.",
  ],
  [
    "proxima",
    "star",
    0.1542 * 2 * SUN_RADIUS,
    "Proxima Centauri",
    "Proxima Centauri",
    "#f87171",
    "Den nærmeste stjernen etter sola, en rød dverg bare litt større enn Jupiter.",
    "The nearest star after the Sun, a red dwarf only a little larger than Jupiter.",
  ],
  [
    "sun",
    "star",
    2 * SUN_RADIUS,
    "Sola",
    "The Sun",
    "#fde047",
    "109 ganger jorda. Over en million jorder får plass inni.",
    "109 times the Earth. Over a million Earths would fit inside.",
  ],
  [
    "sgr-a",
    "bh",
    horizonDiameter(4.3e6),
    "Sagittarius A*",
    "Sagittarius A*",
    "#fb923c",
    "Det svarte hullet i sentrum av Melkeveien: fire millioner solmasser innenfor en horisont 18 ganger sola.",
    "The black hole at the centre of the Milky Way: four million solar masses inside a horizon 18 times the Sun.",
  ],
  [
    "rigel",
    "star",
    78.9 * 2 * SUN_RADIUS,
    "Rigel",
    "Rigel",
    "#bfdbfe",
    "Den blå kjempen i Orion, 79 ganger sola.",
    "The blue giant in Orion, 79 times the Sun.",
  ],
  [
    "earth-orbit",
    "region",
    2 * AU,
    "Jordas bane",
    "The Earth's orbit",
    "#22d3ee",
    "300 millioner km på tvers.",
    "300 million km across.",
  ],
  [
    "betelgeuse",
    "star",
    764 * 2 * SUN_RADIUS,
    "Betelgeuse",
    "Betelgeuse",
    "#fb923c",
    "Den røde kjempen i Orion. Satt der sola er, ville den nådd forbi Mars.",
    "The red giant in Orion. Put where the Sun is, it would reach past Mars.",
  ],
  [
    "solar-system",
    "region",
    2 * 30.07 * AU,
    "Solsystemet ut til Neptun",
    "The Solar System out to Neptune",
    "#22d3ee",
    "60 AU. Lyset bruker åtte timer på tvers.",
    "60 AU. Light takes eight hours to cross it.",
  ],
  [
    "m87",
    "bh",
    horizonDiameter(6.5e9),
    "M87*",
    "M87*",
    "#fb923c",
    "Det første svarte hullet som ble avbildet, i 2019: 6,5 milliarder solmasser. Hele solsystemet får plass i horisonten.",
    "The first black hole to be imaged, in 2019: 6.5 billion solar masses. The whole Solar System would fit inside its horizon.",
  ],
  [
    "ton-618",
    "bh",
    horizonDiameter(6.6e10),
    "TON 618",
    "TON 618",
    "#fb923c",
    "Et av de tyngste svarte hullene vi kjenner, rundt 66 milliarder solmasser (usikkert).",
    "One of the heaviest black holes known, about 66 billion solar masses (uncertain).",
  ],
  [
    "lmc",
    "galaxy",
    32200 * LIGHT_YEAR,
    "Den store magellanske sky",
    "The Large Magellanic Cloud",
    "#c4b5fd",
    "En liten nabogalakse, synlig med øynene fra den sørlige halvkula.",
    "A small neighbouring galaxy, visible to the eye from the southern hemisphere.",
  ],
  [
    "milky-way",
    "galaxy",
    100000 * LIGHT_YEAR,
    "Melkeveien",
    "The Milky Way",
    "#e9d5ff",
    "Rundt 100 000 lysår på tvers, med et par hundre milliarder stjerner. Sola er 27 000 lysår fra sentrum.",
    "About 100,000 light years across, with a couple of hundred billion stars. The Sun is 27,000 light years from the centre.",
  ],
  [
    "andromeda",
    "galaxy",
    152000 * LIGHT_YEAR,
    "Andromedagalaksen",
    "The Andromeda Galaxy",
    "#ddd6fe",
    "Vår store nabo, på vei mot oss. De nyeste målingene gir omtrent 50 % sjanse for at de to smelter sammen innen ti milliarder år.",
    "Our big neighbour, heading our way. The newest measurements give about a 50 % chance that the two merge within ten billion years.",
  ],
  [
    "local-group",
    "region",
    1e7 * LIGHT_YEAR,
    "Den lokale gruppen",
    "The Local Group",
    "#a78bfa",
    "Melkeveien, Andromeda og over 80 små galakser.",
    "The Milky Way, Andromeda and over 80 small galaxies.",
  ],
  [
    "laniakea",
    "region",
    5.2e8 * LIGHT_YEAR,
    "Laniakea",
    "Laniakea",
    "#a78bfa",
    "Superhopen vi hører til: 100 000 galakser som strømmer mot det samme punktet.",
    "The supercluster we belong to: 100,000 galaxies flowing towards the same point.",
  ],
  [
    "universe",
    "region",
    9.3e10 * LIGHT_YEAR,
    "Det observerbare universet",
    "The observable universe",
    "#f472b6",
    "93 milliarder lysår på tvers: så langt lyset har nådd oss fra, siden Big Bang, mens rommet utvidet seg.",
    "93 billion light years across: as far as light has reached us from since the Big Bang, while space expanded.",
  ],
];

/** Sizes known only as an upper limit (`<`) or as a guess (`~`). */
const UNSURE: Readonly<Record<string, string>> = { electron: "<", quark: "<", string: "~" };

/** Whether a size is only a limit or a guess, so comparing it says little. */
export const unsure = (thing: Thing): boolean => thing.key in UNSURE;

/** The size as shown, with < or ~ in front where it is a limit or a guess. */
export const sizeLabel = (thing: Thing): string =>
  `${UNSURE[thing.key] ? `${UNSURE[thing.key]} ` : ""}${sizeText(thing.size)}`;

/** Keys from before the site was in English, still found in old links. */
export const LEGACY_THING_KEYS: Readonly<Record<string, string>> = {
  rusk: "debris",
  menneske: "person",
  tsjeljabinsk: "chelyabinsk",
  noytron: "neutron-star",
  fobos: "phobos",
  maanen: "moon",
  merkur: "mercury",
  jorda: "earth",
  siriusb: "sirius-b",
  neptun: "neptune",
  sola: "sun",
  sgra: "sgr-a",
  jordbanen: "earth-orbit",
  solsystemet: "solar-system",
  ton618: "ton-618",
  melkeveien: "milky-way",
  lokale: "local-group",
  universet: "universe",
};

export const KIND_LABELS: Record<ThingKind, string> = {
  quantum: tr("Kvanteskala", "Quantum scale"),
  particle: tr("Partikkel", "Particle"),
  atom: tr("Atom", "Atom"),
  molecule: tr("Molekyl", "Molecule"),
  life: tr("Liv", "Life"),
  small: tr("Lite, men synlig", "Small but visible"),
  rock: tr("Stein og is", "Rock and ice"),
  human: tr("Målestokk", "Yardstick"),
  earthly: tr("På jorda", "On Earth"),
  own: tr("Din ting", "Your thing"),
  iss: tr("Romfart", "Spaceflight"),
  rocket: tr("Romfart", "Spaceflight"),
  neutron: tr("Stjernerest", "Stellar remnant"),
  planet: tr("Planet og måne", "Planet and moon"),
  star: tr("Stjerne", "Star"),
  bh: tr("Svart hull", "Black hole"),
  galaxy: tr("Galakse", "Galaxy"),
  region: tr("Område", "Region"),
};

const OWN_SIZES_FROM_ANCHOR = 1.5;
const GAP = 1.12; // the next thing starts no closer than this many of this thing's sizes

/** The things, smallest first, placed in a row, with your own things (name and size) among them. */
export function layOut(
  english: boolean,
  own: readonly { name: string; size: number }[] = [],
): Thing[] {
  const things: Thing[] = ROWS.map(([key, kind, size, nameNo, nameEn, color, textNo, textEn]) => ({
    key,
    kind,
    size,
    name: english ? nameEn : nameNo,
    color,
    text: english ? textEn : textNo,
    left: 0,
  }));
  own.forEach(({ name, size }, i) =>
    things.push({
      key: `own-${i}`,
      kind: "own",
      size,
      name,
      color: "#fbbf24",
      text: english
        ? "Your own thing, drawn as a ring of its size. It is kept in this browser only."
        : "Din egen ting, tegnet som en ring i sin størrelse. Den er lagret bare i nettleseren din.",
      left: 0,
    }),
  );
  things.sort((a, b) => a.size - b.size);
  let edge = 0;
  for (const thing of things) {
    thing.left = Math.max(OWN_SIZES_FROM_ANCHOR * thing.size, edge);
    edge = thing.left + thing.size * GAP;
  }
  return things;
}

interface ZoomRange {
  min: number;
  max: number;
  /** The zoom at which a thing is in focus. */
  focusOn: (i: number) => number;
}

/** From the smallest thing in focus to the whole row. A thing is in focus with its right edge at four
    fifths of the width, so it fills about a third of it, or more of it when the thing before has
    pushed it to the right. */
export function zoomRange(things: readonly Thing[]): ZoomRange {
  const last = things[things.length - 1];
  const first = things[0];
  const min = Math.log10((first.left + first.size) / 0.8);
  const max = Math.log10(last.left + last.size * 1.08);
  const focusOn = (i: number) => {
    const thing = things[i];
    const span = thing === last ? last.left + last.size * 1.08 : (thing.left + thing.size) / 0.8;
    return Math.max(min, Math.min(max, Math.log10(span)));
  };
  return { min, max, focusOn };
}

const fmt = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 4 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const SUPERSCRIPT = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** An integer in superscript digits, as in 10⁻³⁵. */
export const superscript = (n: number) =>
  `${n < 0 ? "⁻" : ""}${[...String(Math.abs(n))].map((d) => SUPERSCRIPT[Number(d)]).join("")}`;

/** «million» for one, «millioner» for more (in Norwegian). */
const many = (x: number, word: string) => (fmt.format(x) === "1" ? word : `${word}er`);

/** A length in metres, in the unit that suits it, to four digits, or two when `rough`. */
export function sizeText(m: number, rough = false): string {
  const f = rough ? fmt2 : fmt;
  if (m < 1e-16) {
    const e = Math.floor(Math.log10(m) + 1e-9);
    const mantissa = fmt2.format(m / 10 ** e);
    return `${mantissa === "1" ? "" : `${mantissa} · `}10${superscript(e)} m`;
  }
  if (m < 1e-11) return `${f.format(m * 1e15)} fm`;
  if (m < 1e-6) return `${f.format(m * 1e9)} nm`;
  if (m < 1e-3) return `${f.format(m * 1e6)} µm`;
  if (m < 1e-2) return `${f.format(m * 1e3)} mm`;
  if (m < 1) return `${f.format(m * 100)} cm`;
  if (m < 1e4) return `${f.format(m)} m`;
  if (m < 1e9) return `${f.format(m / 1000)} km`;
  if (m < 0.05 * LIGHT_YEAR) {
    if (m >= 1e12) return `${f.format(m / AU)} AU`;
    return tr(
      `${f.format(m / 1e9)} ${many(m / 1e9, "million")} km`,
      `${f.format(m / 1e9)} million km`,
    );
  }
  const ly = m / LIGHT_YEAR;
  if (ly < 1e6) return tr(`${f.format(ly)} lysår`, `${f.format(ly)} light years`);
  if (ly < 1e9)
    return tr(
      `${f.format(ly / 1e6)} ${many(ly / 1e6, "million")} lysår`,
      `${f.format(ly / 1e6)} million light years`,
    );
  return tr(
    `${f.format(ly / 1e9)} ${many(ly / 1e9, "milliard")} lysår`,
    `${f.format(ly / 1e9)} billion light years`,
  );
}

/** The graph paper behind the things: squares of a round length, at least 24 px across. Below
    a metre and up to 100 billion metres the squares are powers of ten metres; then powers of
    ten astronomical units, then of light years. Every tenth line is brighter. */
const GRID_CELLS: readonly number[] = [
  ...Array.from({ length: 48 }, (_, k) => 10 ** (k - 36)),
  ...[1, 10, 100, 1000].map((k) => k * AU),
  ...Array.from({ length: 12 }, (_, k) => 10 ** (k - 1) * LIGHT_YEAR),
];

export interface GridStep {
  /** Px across a small square. */
  minorPx: number;
  /** How clearly the small squares show, 0 to 1: they fade in as they grow. */
  minorAlpha: number;
  /** Metres across the square to name: the small one once it shows well, or else the big one. */
  metres: number;
}

export function gridStep(pxPerMetre: number): GridStep {
  const minor = GRID_CELLS.find((m) => m * pxPerMetre >= 24) ?? GRID_CELLS[GRID_CELLS.length - 1];
  const minorPx = minor * pxPerMetre;
  return {
    minorPx,
    minorAlpha: Math.min(1, Math.max(0, (minorPx - 24) / 36)),
    metres: minorPx >= 45 ? minor : minor * 10,
  };
}

export const timesText = (x: number): string => (x < 10 ? fmt1.format(x) : fmt.format(x));
