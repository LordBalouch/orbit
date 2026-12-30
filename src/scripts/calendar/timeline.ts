/* ORBIT, theme: the cosmic calendar. The whole history of the universe squeezed into one year
   (Carl Sagan's idea, in The Dragons of Eden, 1977): the Big Bang at midnight on 1 January, today
   at midnight at the end of 31 December. One day is 37.8 million years, one second 437 years.

   The events and their ages (years before now). The ages are the usual ones from the literature;
   the sources are in the README. Historical events are given by their year, so their age follows
   the clock. */

export const AGE_OF_UNIVERSE = 13.787e9; // years, Planck 2018
export const YEAR_SECONDS = 365 * 86400; // a calendar year in seconds (not a leap year)
/** The calendars: how many years the year spans, from an event on 1 January to today. The
    universe's is the cosmic calendar; the others give the Earth, the animals or the humans a year
    of their own, so that what is squeezed into the last day of the first has room. */
export const SCALES = {
  universe: AGE_OF_UNIVERSE, // the Big Bang
  earth: 4.567e9, // the Sun and the planets
  animals: 539e6, // the Cambrian explosion
  humans: 2.8e6, // the genus Homo
} as const;
type Scale = keyof typeof SCALES;
/** The calendar on this page, from #scale= (the universe's if none). */
export const SCALE: Scale = ((): Scale => {
  if (typeof location === "undefined") return "universe";
  const wanted = new URLSearchParams(location.hash.slice(1)).get("scale") ?? "";
  return wanted in SCALES ? (wanted as Scale) : "universe";
})();
/** Years in the calendar's year. */
export const SPAN: number = SCALES[SCALE];
export const YEARS_PER_SECOND = SPAN / YEAR_SECONDS; // about 437 in the universe's calendar
export const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

export type EventKind = "cosmos" | "earth" | "life" | "human" | "future";

interface CalendarEvent {
  key: string;
  kind: EventKind;
  /** Years before now. */
  age: number;
  name: string;
  text: string;
}

/** An age in years, or a calendar year for a historical event. */
type When = number | { year: number };
/** key, kind, when, name in Norwegian and English, text in Norwegian and English. */
type Row = readonly [string, EventKind, When, string, string, string, string];

const AGE = AGE_OF_UNIVERSE;
const ROWS: readonly Row[] = [
  [
    "big-bang",
    "cosmos",
    AGE,
    "Big Bang",
    "The Big Bang",
    "Universet begynner, varmt og tett. Alderen, 13,8 milliarder år, er målt fra bakgrunnsstrålingen.",
    "The universe begins, hot and dense. Its age, 13.8 billion years, is measured from the background radiation.",
  ],
  [
    "background",
    "cosmos",
    AGE - 380e3,
    "Universet blir gjennomsiktig",
    "The universe turns transparent",
    "380 000 år etter Big Bang kan lyset slippe fri. Det ser vi fortsatt, som mikrobølger fra hele himmelen.",
    "380,000 years after the Big Bang, light breaks free. We still see it, as microwaves from the whole sky.",
  ],
  [
    "first-stars",
    "cosmos",
    AGE - 200e6,
    "De første stjernene",
    "The first stars",
    "Et par hundre millioner år etter Big Bang tenner de første stjernene. Ingen av dem er sett ennå.",
    "A couple of hundred million years after the Big Bang the first stars light up. None of them has been seen yet.",
  ],
  [
    "jades",
    "cosmos",
    AGE - 290e6,
    "En av de eldste galaksene vi har sett",
    "One of the oldest galaxies we have seen",
    "JADES-GS-z14-0, funnet med James Webb-teleskopet i 2024. Vi ser den slik den var 290 millioner år etter Big Bang.",
    "JADES-GS-z14-0, found with the James Webb Space Telescope in 2024. We see it as it was 290 million years after the Big Bang.",
  ],
  [
    "star-peak",
    "cosmos",
    10.3e9,
    "Flest nye stjerner",
    "The most new stars",
    "Rundt 3,5 milliarder år etter Big Bang ble det født flest stjerner. Siden har det gått nedover.",
    "About 3.5 billion years after the Big Bang, the most stars were being born. It has gone downhill since.",
  ],
  [
    "sun",
    "earth",
    4.567e9,
    "Sola og planetene",
    "The Sun and the planets",
    "Solsystemet blir til av en sky av gass og støv. Alderen er fra de eldste kornene i meteoritter.",
    "The Solar System forms from a cloud of gas and dust. The age is from the oldest grains in meteorites.",
  ],
  [
    "moon",
    "earth",
    4.5e9,
    "Månen",
    "The Moon",
    "En planet på størrelse med Mars treffer den unge jorda, og restene samler seg til Månen.",
    "A planet the size of Mars hits the young Earth, and the debris gathers into the Moon.",
  ],
  [
    "zircon",
    "earth",
    4.4e9,
    "Det eldste vi har fra jorda",
    "The oldest thing we have from the Earth",
    "Små zirkonkrystaller fra Jack Hills i Australia. De tyder på at det alt fantes vann.",
    "Tiny zircon crystals from Jack Hills in Australia. They suggest there was already water.",
  ],
  [
    "life",
    "life",
    3.48e9,
    "De eldste sikre sporene av liv",
    "The oldest sure traces of life",
    "Lagdelte matter av mikrober, stromatolitter, i Australia. Livet kan være enda eldre.",
    "Layered mats of microbes, stromatolites, in Australia. Life may be older still.",
  ],
  [
    "oxygen",
    "life",
    2.4e9,
    "Oksygen i lufta",
    "Oxygen in the air",
    "Blågrønnbakterier har laget oksygen lenge nok til at det hoper seg opp i lufta.",
    "Cyanobacteria have made oxygen long enough for it to build up in the air.",
  ],
  [
    "nucleus",
    "life",
    1.8e9,
    "Celler med kjerne",
    "Cells with a nucleus",
    "De første eukaryote cellene, forfedrene til alle planter, sopper og dyr. Tidspunktet er usikkert.",
    "The first eukaryotic cells, ancestors of all plants, fungi and animals. The date is uncertain.",
  ],
  [
    "cambrian",
    "life",
    539e6,
    "Den kambriske eksplosjonen",
    "The Cambrian explosion",
    "Dyr med skall og skjelett dukker opp, og nesten alle dyregruppene vi kjenner i dag.",
    "Animals with shells and skeletons appear, and almost all the animal groups we know today.",
  ],
  [
    "land-plants",
    "life",
    470e6,
    "Planter på land",
    "Plants on land",
    "De første plantene vokser på land.",
    "The first plants grow on land.",
  ],
  [
    "tetrapods",
    "life",
    375e6,
    "Fisk med bein",
    "Fish with legs",
    "Fisker som Tiktaalik kryper opp på land. Fra dem stammer alle firbente dyr.",
    "Fish like Tiktaalik crawl onto land. All four-legged animals descend from them.",
  ],
  [
    "great-dying",
    "life",
    252e6,
    "Den store utryddelsen",
    "The Great Dying",
    "Over 80 % av artene i havet dør ut, den verste masseutryddelsen i jordas historie.",
    "Over 80 % of the species in the sea die out, the worst mass extinction in the Earth's history.",
  ],
  [
    "dinosaurs",
    "life",
    233e6,
    "De første dinosaurene",
    "The first dinosaurs",
    "Dinosaurene dukker opp, og de skal styre i 165 millioner år.",
    "The dinosaurs appear, and they will rule for 165 million years.",
  ],
  [
    "flowers",
    "life",
    130e6,
    "De første blomstene",
    "The first flowers",
    "Blomsterplantene dukker opp, og sammen med dem insektene som bestøver dem.",
    "Flowering plants appear, and with them the insects that pollinate them.",
  ],
  [
    "asteroid",
    "earth",
    66e6,
    "Asteroiden",
    "The asteroid",
    "En asteroide treffer Mexico. Dinosaurene dør ut, unntatt fuglene, og pattedyrene tar over.",
    "An asteroid hits Mexico. The dinosaurs die out, except the birds, and the mammals take over.",
  ],
  [
    "homo",
    "human",
    2.8e6,
    "Slekten Homo",
    "The genus Homo",
    "Den eldste kjente kjeven av slekten vår, fra Etiopia.",
    "The oldest known jaw of our genus, from Ethiopia.",
  ],
  [
    "sapiens",
    "human",
    300e3,
    "Homo sapiens",
    "Homo sapiens",
    "De eldste kjente fossilene av vår art, fra Jebel Irhoud i Marokko.",
    "The oldest known fossils of our species, from Jebel Irhoud in Morocco.",
  ],
  [
    "art",
    "human",
    51.2e3,
    "Den eldste kjente kunsten",
    "The oldest known art",
    "Et hulemaleri av mennesker og en gris på Sulawesi i Indonesia.",
    "A cave painting of people and a pig on Sulawesi in Indonesia.",
  ],
  [
    "farming",
    "human",
    11.5e3,
    "Jordbruket",
    "Farming",
    "I Midtøsten begynner folk å dyrke korn og temme dyr.",
    "In the Middle East people begin to grow grain and tame animals.",
  ],
  [
    "writing",
    "human",
    { year: -3200 },
    "Skriften",
    "Writing",
    "Kileskrift i Mesopotamia. Herfra begynner historien.",
    "Cuneiform in Mesopotamia. History begins here.",
  ],
  [
    "pyramid",
    "human",
    { year: -2560 },
    "Den store pyramiden",
    "The Great Pyramid",
    "Bygd for farao Khufu i Giza.",
    "Built for the pharaoh Khufu at Giza.",
  ],
  [
    "common-era",
    "human",
    { year: 1 },
    "Vår tidsregning",
    "The Common Era",
    "År 1 i kalenderen vår.",
    "Year 1 in our calendar.",
  ],
  [
    "vikings",
    "human",
    { year: 793 },
    "Vikingtiden",
    "The Viking Age",
    "Angrepet på Lindisfarne i 793 regnes som starten på vikingtiden.",
    "The raid on Lindisfarne in 793 is counted as the start of the Viking Age.",
  ],
  [
    "copernicus",
    "human",
    { year: 1543 },
    "Sola i midten",
    "The Sun in the middle",
    "Kopernikus flytter sola til midten av verdensbildet.",
    "Copernicus moves the Sun to the middle of the world.",
  ],
  [
    "telescope",
    "human",
    { year: 1610 },
    "Teleskopet",
    "The telescope",
    "Galilei ser fire måner gå rundt Jupiter.",
    "Galileo sees four moons going round Jupiter.",
  ],
  [
    "hubble",
    "human",
    { year: 1929 },
    "Universet utvider seg",
    "The universe is expanding",
    "Edwin Hubble viser at galaksene fjerner seg fra oss.",
    "Edwin Hubble shows that the galaxies are moving away from us.",
  ],
  [
    "moon-landing",
    "human",
    { year: 1969.55 },
    "Mennesker på Månen",
    "People on the Moon",
    "Apollo 11 lander. Hele romfarten får plass i det siste kvarte sekundet.",
    "Apollo 11 lands. All of spaceflight fits into the last quarter of a second.",
  ],
  [
    "reionization",
    "cosmos",
    AGE - 1e9,
    "Tåka letter",
    "The fog lifts",
    "Lyset fra de første galaksene har spaltet gassen mellom dem, og rommet blir klart for ultrafiolett lys.",
    "Light from the first galaxies has split the gas between them, and space turns clear to ultraviolet light.",
  ],
  [
    "quasars",
    "cosmos",
    11e9,
    "Kvasarenes tid",
    "The age of quasars",
    "De svarte hullene i sentrum av galaksene vokser raskest nå, og flest kvasarer lyser.",
    "The black holes at the centres of galaxies grow fastest now, and the most quasars shine.",
  ],
  [
    "gaia-enceladus",
    "cosmos",
    10e9,
    "Melkeveien sluker en nabo",
    "The Milky Way swallows a neighbour",
    "En mindre galakse, Gaia-Enceladus, smelter inn i Melkeveien. Stjernene fra den skiller seg ut i banene sine ennå.",
    "A smaller galaxy, Gaia-Enceladus, merges into the Milky Way. Its stars still stand out by their orbits.",
  ],
  [
    "dark-energy",
    "cosmos",
    6e9,
    "Utvidelsen går fortere",
    "The expansion speeds up",
    "Den mørke energien tar over, og universet utvider seg stadig fortere. Det ble oppdaget i 1998.",
    "Dark energy takes over, and the universe expands ever faster. This was discovered in 1998.",
  ],
  [
    "oldest-rocks",
    "earth",
    4.03e9,
    "De eldste bergartene",
    "The oldest rocks",
    "Acasta-gneisen i Nord-Canada, den eldste fjellgrunnen vi kjenner.",
    "The Acasta gneiss in northern Canada, the oldest bedrock we know.",
  ],
  [
    "multicellular",
    "life",
    1.6e9,
    "Flercellet liv",
    "Many-celled life",
    "Rødalger fra India er det eldste sikre livet med mange celler.",
    "Red algae from India are the oldest sure life with many cells.",
  ],
  [
    "snowball",
    "earth",
    717e6,
    "Snøballjorda",
    "Snowball Earth",
    "Isen når nesten helt til ekvator, kanskje to ganger, fram til for 635 millioner år siden.",
    "Ice reaches almost to the equator, perhaps twice, until 635 million years ago.",
  ],
  [
    "ediacara",
    "life",
    575e6,
    "De første store dyrene",
    "The first large animals",
    "Bløte, flate skapninger på havbunnen, Ediacara-faunaen. Mange ligner ikke noe som lever i dag.",
    "Soft, flat creatures on the sea floor, the Ediacaran biota. Many look like nothing alive today.",
  ],
  [
    "vertebrates",
    "life",
    518e6,
    "De første virveldyrene",
    "The first vertebrates",
    "Små fisker uten kjever, som Haikouichthys fra Kina. Alle dyr med ryggrad stammer fra slike.",
    "Small fish without jaws, like Haikouichthys from China. Every animal with a backbone descends from them.",
  ],
  [
    "forests",
    "life",
    385e6,
    "De første skogene",
    "The first forests",
    "Trær med røtter og blader dekker landet, og de binder så mye karbon at klimaet endrer seg.",
    "Trees with roots and leaves cover the land, and they lock away so much carbon that the climate changes.",
  ],
  [
    "pangaea",
    "earth",
    335e6,
    "Pangea",
    "Pangaea",
    "Nesten alt land samles i ett superkontinent.",
    "Almost all the land comes together in one supercontinent.",
  ],
  [
    "reptiles",
    "life",
    312e6,
    "De første krypdyrene",
    "The first reptiles",
    "Hylonomus, et lite dyr som ligner en øgle, legger egg med skall og kan leve langt fra vann.",
    "Hylonomus, a small lizard-like animal, lays eggs with shells and can live far from water.",
  ],
  [
    "mammals",
    "life",
    225e6,
    "De første pattedyrene",
    "The first mammals",
    "Små dyr som er våkne om natta, i skyggen av dinosaurene.",
    "Small animals awake at night, in the shadow of the dinosaurs.",
  ],
  [
    "birds",
    "life",
    150e6,
    "Urfuglen",
    "The first bird we know",
    "Archaeopteryx, med fjær og tenner, fra Tyskland. Fuglene er dinosaurer.",
    "Archaeopteryx, with feathers and teeth, from Germany. Birds are dinosaurs.",
  ],
  [
    "primates",
    "life",
    55e6,
    "De første primatene",
    "The first primates",
    "Små klatredyr i trærne, forfedrene til aper og mennesker.",
    "Small climbers in the trees, the ancestors of apes and people.",
  ],
  [
    "whales",
    "life",
    50e6,
    "Hvalene går tilbake i havet",
    "Whales go back to sea",
    "Pakicetus, et firbent dyr på størrelse med en ulv, er en forfar til hvalene.",
    "Pakicetus, a four-legged animal the size of a wolf, is an ancestor of the whales.",
  ],
  [
    "antarctica",
    "earth",
    34e6,
    "Is over Antarktis",
    "Ice over Antarctica",
    "Jorda kjøles ned, og et isdekke legger seg over Sydpolen.",
    "The Earth cools, and an ice sheet settles over the South Pole.",
  ],
  [
    "chimps",
    "human",
    7e6,
    "Vi skilles fra sjimpansene",
    "We part from the chimpanzees",
    "Den siste felles forfaren til oss og sjimpansene lever rundt nå. Tidspunktet er usikkert.",
    "The last common ancestor of us and the chimpanzees lives about now. The date is uncertain.",
  ],
  [
    "tools",
    "human",
    3.3e6,
    "De eldste steinredskapene",
    "The oldest stone tools",
    "Funnet ved Lomekwi i Kenya. De er eldre enn slekten vår.",
    "Found at Lomekwi in Kenya. They are older than our genus.",
  ],
  [
    "lucy",
    "human",
    3.2e6,
    "Lucy",
    "Lucy",
    "En Australopithecus som gikk på to bein, funnet i Etiopia i 1974.",
    "An Australopithecus who walked on two legs, found in Ethiopia in 1974.",
  ],
  [
    "ice-ages",
    "earth",
    2.58e6,
    "Istidene begynner",
    "The ice ages begin",
    "Isen kommer og går over Nord-Europa, rundt femti ganger.",
    "The ice comes and goes over northern Europe, about fifty times.",
  ],
  [
    "out-of-africa",
    "human",
    1.85e6,
    "Ut av Afrika for første gang",
    "Out of Africa for the first time",
    "Homo erectus når Georgia i Kaukasus. Fossilene er fra Dmanisi.",
    "Homo erectus reaches Georgia in the Caucasus. The fossils are from Dmanisi.",
  ],
  [
    "fire",
    "human",
    1e6,
    "Ilden",
    "Fire",
    "De eldste sikre sporene etter ild som noen holdt ved like, i Wonderwerk-hulen i Sør-Afrika.",
    "The oldest sure traces of a fire someone kept going, in the Wonderwerk Cave in South Africa.",
  ],
  [
    "spread",
    "human",
    60e3,
    "Vi sprer oss over verden",
    "We spread over the world",
    "Moderne mennesker vandrer ut av Afrika og når etter hvert alle kontinenter unntatt Antarktis.",
    "Modern humans walk out of Africa and in time reach every continent but Antarctica.",
  ],
  [
    "neanderthals",
    "human",
    40e3,
    "Neandertalerne dør ut",
    "The Neanderthals die out",
    "Men de lever litt videre i oss: folk utenfor Afrika har et par prosent neandertal-DNA.",
    "But they live on a little in us: people outside Africa carry a couple of per cent Neanderthal DNA.",
  ],
  [
    "dog",
    "human",
    15e3,
    "Hunden",
    "The dog",
    "Ulver blir til hunder, det første dyret vi temmer. Det kan ha skjedd enda tidligere.",
    "Wolves become dogs, the first animal we tame. It may have happened even earlier.",
  ],
  [
    "norway",
    "human",
    { year: -9500 },
    "De første i Norge",
    "The first people in Norway",
    "Isen har trukket seg tilbake fra kysten, og jegere og fangstfolk kommer langs kysten.",
    "The ice has drawn back from the coast, and hunters and fishers come along the shore.",
  ],
  [
    "wheel",
    "human",
    { year: -3500 },
    "Hjulet",
    "The wheel",
    "De eldste hjulene, i Mesopotamia og Europa.",
    "The oldest wheels, in Mesopotamia and Europe.",
  ],
  [
    "eratosthenes",
    "human",
    { year: -240 },
    "Eratosthenes måler jorda",
    "Eratosthenes measures the Earth",
    "Med skyggene i to byer i Egypt regner han ut omkretsen til jorda, nesten riktig.",
    "From the shadows in two cities in Egypt he works out the Earth's circumference, nearly right.",
  ],
  [
    "vinland",
    "human",
    { year: 1021 },
    "Norrøne i Amerika",
    "The Norse in America",
    "Tre hogd med jernøks ved L'Anse aux Meadows på Newfoundland er datert til år 1021.",
    "Wood cut with iron axes at L'Anse aux Meadows on Newfoundland is dated to the year 1021.",
  ],
  [
    "printing",
    "human",
    { year: 1450 },
    "Boktrykkerkunsten",
    "Printing",
    "Gutenberg trykker med løse typer i Mainz.",
    "Gutenberg prints with movable type in Mainz.",
  ],
  [
    "columbus",
    "human",
    { year: 1492.8 },
    "Columbus krysser Atlanterhavet",
    "Columbus crosses the Atlantic",
    "Europa og Amerika knyttes sammen for godt.",
    "Europe and the Americas are joined for good.",
  ],
  [
    "newton",
    "human",
    { year: 1687.5 },
    "Tyngdeloven",
    "The law of gravity",
    "Newton gir ut Principia: den samme kraften styrer et eple og Månen.",
    "Newton publishes the Principia: the same force moves an apple and the Moon.",
  ],
  [
    "constitution",
    "human",
    { year: 1814.38 },
    "Grunnloven",
    "The Norwegian constitution",
    "Norge får sin grunnlov på Eidsvoll 17. mai 1814.",
    "Norway gets its constitution at Eidsvoll on 17 May 1814.",
  ],
  [
    "darwin",
    "human",
    { year: 1859.9 },
    "Artenes opprinnelse",
    "On the Origin of Species",
    "Darwin forklarer hvordan livet utvikler seg.",
    "Darwin explains how life evolves.",
  ],
  [
    "relativity",
    "human",
    { year: 1915.9 },
    "Den generelle relativitetsteorien",
    "General relativity",
    "Einstein viser at tyngdekraften er krummet tid og rom.",
    "Einstein shows that gravity is curved space and time.",
  ],
  [
    "sputnik",
    "human",
    { year: 1957.76 },
    "Sputnik",
    "Sputnik",
    "Den første satellitten, fra Sovjetunionen, 4. oktober 1957.",
    "The first satellite, from the Soviet Union, on 4 October 1957.",
  ],
  [
    "web",
    "human",
    { year: 1991.6 },
    "Verdensveven",
    "The World Wide Web",
    "Tim Berners-Lee legger ut den første nettsiden.",
    "Tim Berners-Lee puts up the first web page.",
  ],
  [
    "exoplanet",
    "human",
    { year: 1995.8 },
    "En planet ved en annen sol",
    "A planet round another sun",
    "Mayor og Queloz finner 51 Pegasi b, den første planeten rundt en stjerne som sola.",
    "Mayor and Queloz find 51 Pegasi b, the first planet round a star like the Sun.",
  ],
  [
    "gravitational-waves",
    "human",
    { year: 2015.7 },
    "Gravitasjonsbølger",
    "Gravitational waves",
    "LIGO fanger opp to svarte hull som smelter sammen, 14. september 2015.",
    "LIGO picks up two black holes merging, on 14 September 2015.",
  ],
  [
    "webb",
    "human",
    { year: 2021.98 },
    "James Webb-teleskopet",
    "The James Webb Space Telescope",
    "Skutt opp 25. desember 2021. Det ser galakser fra universets første par hundre millioner år.",
    "Launched on 25 December 2021. It sees galaxies from the universe's first few hundred million years.",
  ],
];

/** Event keys from before the site was in English, still found in old links. */
export const LEGACY_EVENT_KEYS: Readonly<Record<string, string>> = {
  bigbang: "big-bang",
  bakgrunn: "background",
  stjerner: "first-stars",
  middag: "star-peak",
  sola: "sun",
  maanen: "moon",
  zirkon: "zircon",
  liv: "life",
  oksygen: "oxygen",
  kjerne: "nucleus",
  kambrium: "cambrian",
  planter: "land-plants",
  firbente: "tetrapods",
  utryddelse: "great-dying",
  dinosaurer: "dinosaurs",
  blomster: "flowers",
  asteroiden: "asteroid",
  kunst: "art",
  jordbruk: "farming",
  skrift: "writing",
  pyramiden: "pyramid",
  tidsregning: "common-era",
  vikinger: "vikings",
  kopernikus: "copernicus",
  teleskopet: "telescope",
  maanelanding: "moon-landing",
};

/** The current year as a decimal, so recent events keep their age as the years go by. */
function currentYear(date = new Date()): number {
  const year = date.getUTCFullYear();
  return year + (date.getTime() - Date.UTC(year, 0, 1)) / (365.25 * 864e5);
}

/** All events in the calendar's year, oldest first. */
export function calendarEvents(english = false, now = currentYear()): CalendarEvent[] {
  return ROWS.map(([key, kind, when, nameNo, nameEn, textNo, textEn]) => ({
    key,
    kind,
    age: typeof when === "number" ? when : now - when.year,
    name: english ? nameEn : nameNo,
    text: english ? textEn : textNo,
  }))
    .filter((e) => e.age <= SPAN * (1 + 1e-9))
    .sort((a, b) => b.age - a.age);
}

/** What is to come, as the calendar's next year: years from now (negative ages), names and texts
    in Norwegian and English. The far future is uncertain; the texts say how much. */
const FUTURE: readonly (readonly [string, number, string, string, string, string])[] = [
  [
    "betelgeuse",
    -1e5,
    "Betelgeuse eksploderer",
    "Betelgeuse explodes",
    "Den røde kjempen i Orion blir en supernova en gang de neste 100 000 årene, kanskje i morgen. Her står den på det seneste.",
    "The red giant in Orion becomes a supernova some time in the next 100,000 years, perhaps tomorrow. Here it stands at the latest.",
  ],
  [
    "phobos",
    -4e7,
    "Fobos går i stykker",
    "Phobos breaks up",
    "Mars-månen synker innover og blir revet i stykker om 30 til 50 millioner år, kanskje til en ring.",
    "The moon of Mars sinks inwards and is torn apart in 30 to 50 million years, perhaps into a ring.",
  ],
  [
    "next-pangaea",
    -2.5e8,
    "Et nytt superkontinent",
    "A new supercontinent",
    "Kontinentene samles igjen om 200 til 300 millioner år. Hvordan det ser ut, er det flere modeller for.",
    "The continents gather again in 200 to 300 million years. There are several models of what it will look like.",
  ],
  [
    "last-eclipse",
    -6e8,
    "Den siste totale solformørkelsen",
    "The last total solar eclipse",
    "Månen fjerner seg 3,8 cm i året. Om rundt 600 millioner år er den for liten på himmelen til å dekke hele sola.",
    "The Moon moves 3.8 cm further away each year. In about 600 million years it is too small in the sky to cover the whole Sun.",
  ],
  [
    "oceans",
    -1e9,
    "Havene begynner å forsvinne",
    "The oceans begin to go",
    "Sola lyser stadig sterkere. Om rundt en milliard år er det så varmt at havene fordamper. Tidspunktet er usikkert.",
    "The Sun keeps getting brighter. In about a billion years it is so hot that the oceans boil away. The date is uncertain.",
  ],
  [
    "andromeda",
    -4.5e9,
    "Andromeda og Melkeveien",
    "Andromeda and the Milky Way",
    "De to galaksene kan smelte sammen omtrent nå, men de nyeste målingene gir bare rundt 50 % sjanse innen ti milliarder år.",
    "The two galaxies may merge about now, but the latest measurements give only about a 50 % chance within ten billion years.",
  ],
  [
    "red-giant",
    -5e9,
    "Sola blir en rød kjempe",
    "The Sun becomes a red giant",
    "Hydrogenet i kjernen tar slutt, og sola sveller. Om rundt 7,6 milliarder år er den størst, og kanskje sluker den jorda.",
    "The hydrogen in the core runs out, and the Sun swells. In about 7.6 billion years it is largest, and it may swallow the Earth.",
  ],
  [
    "white-dwarf",
    -8e9,
    "Sola blir en hvit dverg",
    "The Sun becomes a white dwarf",
    "Sola kaster av seg de ytre lagene. Igjen blir en glødende kjerne på størrelse med jorda, som kjøles ned i milliarder av år.",
    "The Sun sheds its outer layers. Left behind is a glowing core the size of the Earth, cooling for billions of years.",
  ],
];

/** The next year: what is to come, soonest first. */
export function futureEvents(english = false): CalendarEvent[] {
  return FUTURE.map(([key, age, nameNo, nameEn, textNo, textEn]) => ({
    key,
    kind: "future" as const,
    age,
    name: english ? nameEn : nameNo,
    text: english ? textEn : textNo,
  }))
    .filter((e) => -e.age <= SPAN)
    .sort((a, b) => b.age - a.age);
}

/** Calendar seconds before midnight on 31 December, for an age in years. */
export const secondsBeforeMidnight = (age: number): number => age / YEARS_PER_SECOND;

export interface CalendarDate {
  /** 0 to 11. */
  month: number;
  /** 1 to 31. */
  day: number;
  /** Seconds since midnight. */
  time: number;
}

/** Where an age falls in the calendar year. */
export function calendarDate(age: number): CalendarDate {
  const s = Math.max(0, Math.min(YEAR_SECONDS, YEAR_SECONDS - secondsBeforeMidnight(age)));
  let day = Math.min(364, Math.floor(s / 86400));
  let month = 0;
  const time = s - day * 86400;
  while (day >= MONTH_DAYS[month]) day -= MONTH_DAYS[month++];
  return { month, day: day + 1, time };
}
