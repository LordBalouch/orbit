/* ORBIT, theme: sizes. More about each thing, for the panel on the right: a few facts beyond
   the size, and the titles of its Wikipedia articles, for the picture and the story. */

import { tr } from "../shared/language.ts";

const LABELS = {
  what: ["Hva", "What"],
  mass: ["Masse", "Mass"],
  made: ["Består av", "Made of"],
  age: ["Alder", "Age"],
  when: ["Når", "When"],
  found: ["Oppdaget", "Discovered"],
  far: ["Avstand", "Distance"],
  hot: ["Temperatur", "Temperature"],
  speed: ["Fart", "Speed"],
  count: ["Hvor mange", "How many"],
  life: ["Levetid", "Lifetime"],
  visit: ["Besøkt", "Visited"],
  year: ["Døgn og år", "Day and year"],
  odd: ["Visste du", "Did you know"],
} as const;

type Line = readonly [label: keyof typeof LABELS, no: string, en: string];
interface Info {
  /** The Wikipedia titles in Norwegian (empty: there is none) and English. */
  wiki: readonly [no: string, en: string];
  facts: readonly Line[];
}

export const INFO: Record<string, Info> = {
  planck: {
    wiki: ["", "Planck units"],
    facts: [
      [
        "found",
        "Regnet ut av Max Planck i 1899, bare fra naturkonstanter.",
        "Worked out by Max Planck in 1899, from the constants of nature alone.",
      ],
      [
        "count",
        "Rundt 10²⁰ plancklengder side om side er like bredt som et proton.",
        "About 10²⁰ Planck lengths side by side span a proton.",
      ],
      [
        "odd",
        "Lyset bruker 5,4 × 10⁻⁴⁴ sekunder over den: plancktiden, den korteste tiden med mening.",
        "Light crosses it in 5.4 × 10⁻⁴⁴ seconds: the Planck time, the shortest time that means anything.",
      ],
    ],
  },
  string: {
    wiki: ["Strengteori", "String theory"],
    facts: [
      [
        "what",
        "En hypotese. Ingen forsøk har sett en streng.",
        "A hypothesis. No experiment has seen a string.",
      ],
      [
        "odd",
        "Teorien trenger ti dimensjoner. De seks vi ikke merker, må være krøllet sammen.",
        "The theory needs ten dimensions. The six we do not notice must be curled up small.",
      ],
      [
        "when",
        "Begynte rundt 1970, som et forsøk på å forstå kjernekraften.",
        "Began around 1970, as an attempt to understand the nuclear force.",
      ],
    ],
  },
  electron: {
    wiki: ["Elektron", "Electron"],
    facts: [
      [
        "mass",
        "9,11 × 10⁻³¹ kg, 1836 ganger lettere enn et proton.",
        "9.11 × 10⁻³¹ kg, 1,836 times lighter than a proton.",
      ],
      ["found", "1897, av J. J. Thomson i Cambridge.", "1897, by J. J. Thomson in Cambridge."],
      [
        "odd",
        "Ingen har målt noen størrelse. Så langt vi kan se, er det et punkt.",
        "Nobody has measured any size. As far as we can see, it is a point.",
      ],
    ],
  },
  quark: {
    wiki: ["Kvark", "Quark"],
    facts: [
      [
        "count",
        "Seks typer: opp, ned, sjarm, sær, topp og bunn.",
        "Six kinds: up, down, charm, strange, top and bottom.",
      ],
      [
        "found",
        "Foreslått i 1964 av Gell-Mann og Zweig, sett inne i protoner i 1968.",
        "Proposed in 1964 by Gell-Mann and Zweig, seen inside protons in 1968.",
      ],
      [
        "odd",
        "Finnes aldri alene: prøver du å dra en ut, blir energien til nye kvarker.",
        "Never found alone: pull one out and the energy turns into new quarks.",
      ],
    ],
  },
  proton: {
    wiki: ["Proton", "Proton"],
    facts: [
      [
        "made",
        "To opp-kvarker og én ned-kvark, holdt sammen av gluoner.",
        "Two up quarks and one down quark, held together by gluons.",
      ],
      [
        "mass",
        "1,67 × 10⁻²⁷ kg. Det meste er energien i gluonene, ikke kvarkene.",
        "1.67 × 10⁻²⁷ kg. Most of it is the energy of the gluons, not the quarks.",
      ],
      [
        "life",
        "Ingen har sett et proton gå i stykker. Det lever minst 10³⁴ år.",
        "Nobody has seen a proton fall apart. It lives at least 10³⁴ years.",
      ],
    ],
  },
  "gold-nucleus": {
    wiki: ["Atomkjerne", "Atomic nucleus"],
    facts: [
      ["made", "79 protoner og 118 nøytroner.", "79 protons and 118 neutrons."],
      [
        "found",
        "1911: Rutherford skjøt alfapartikler mot gullfolie, og noen spratt rett tilbake.",
        "1911: Rutherford fired alpha particles at gold foil, and a few bounced straight back.",
      ],
      [
        "odd",
        "Kjernen har over 99,9 % av atomets masse, men bare en tjuetusendel av bredden.",
        "The nucleus holds over 99.9% of the atom's mass but only a twenty-thousandth of its width.",
      ],
    ],
  },
  hydrogen: {
    wiki: ["Hydrogen", "Hydrogen atom"],
    facts: [
      [
        "made",
        "Ett proton og ett elektron. Det enkleste atomet.",
        "One proton and one electron. The simplest atom.",
      ],
      [
        "count",
        "Om lag tre firedeler av all vanlig masse i universet.",
        "About three quarters of all ordinary mass in the universe.",
      ],
      [
        "when",
        "De første atomene ble til 380 000 år etter Big Bang.",
        "The first atoms formed 380,000 years after the Big Bang.",
      ],
    ],
  },
  water: {
    wiki: ["Vann", "Water"],
    facts: [
      [
        "made",
        "To hydrogenatomer og ett oksygenatom, i en vinkel på 104,5°.",
        "Two hydrogen atoms and one oxygen atom, at an angle of 104.5°.",
      ],
      [
        "count",
        "Et glass vann har rundt 8 × 10²⁴ molekyler.",
        "A glass of water holds about 8 × 10²⁴ molecules.",
      ],
      ["odd", "Om lag 60 % av kroppen din er vann.", "About 60% of your body is water."],
    ],
  },
  buckyball: {
    wiki: ["Buckminsterfulleren", "Buckminsterfullerene"],
    facts: [
      [
        "made",
        "60 karbonatomer i 12 femkanter og 20 sekskanter, som en fotball.",
        "60 carbon atoms in 12 pentagons and 20 hexagons, like a football.",
      ],
      ["found", "1985. Nobelprisen i kjemi i 1996.", "1985. The Nobel Prize in Chemistry in 1996."],
      [
        "odd",
        "Funnet ute i rommet i 2010, i en gassky rundt en døende stjerne.",
        "Found out in space in 2010, in a cloud of gas round a dying star.",
      ],
    ],
  },
  dna: {
    wiki: ["DNA", "DNA"],
    facts: [
      [
        "count",
        "Rundt 3 milliarder basepar i hvert sett av arvestoffet ditt.",
        "About 3 billion base pairs in each copy of your genome.",
      ],
      [
        "odd",
        "Strukket ut er DNA-et i én celle rundt 2 meter langt.",
        "Stretched out, the DNA in one cell is about 2 metres long.",
      ],
      [
        "found",
        "Formen ble funnet i 1953, av Watson og Crick, fra Rosalind Franklins røntgenbilder.",
        "Its shape was found in 1953 by Watson and Crick, from Rosalind Franklin's X-ray pictures.",
      ],
    ],
  },
  hemoglobin: {
    wiki: ["Hemoglobin", "Hemoglobin"],
    facts: [
      [
        "what",
        "Proteinet som bærer oksygen fra lungene ut i kroppen.",
        "The protein that carries oxygen from the lungs out into the body.",
      ],
      [
        "made",
        "Fire proteinkjeder, hver med et jernatom som holder ett oksygenmolekyl.",
        "Four protein chains, each with an iron atom that holds one oxygen molecule.",
      ],
      [
        "count",
        "Rundt 270 millioner i hvert rødt blodlegeme.",
        "About 270 million in each red blood cell.",
      ],
    ],
  },
  virus: {
    wiki: ["SARS-CoV-2", "SARS-CoV-2"],
    facts: [
      [
        "made",
        "RNA med rundt 30 000 bokstaver, i en fettkappe med pigger.",
        "RNA with about 30,000 letters, in a fatty coat with spikes.",
      ],
      ["found", "Identifisert i januar 2020.", "Identified in January 2020."],
      [
        "odd",
        "Et virus lever ikke alene: det må inn i en celle for å lage nye kopier.",
        "A virus does not live on its own: it has to get into a cell to make copies.",
      ],
    ],
  },
  bacterium: {
    wiki: ["Escherichia coli", "Escherichia coli"],
    facts: [
      [
        "what",
        "En stavformet bakterie i tarmen hos mennesker og dyr. De fleste typene er ufarlige.",
        "A rod-shaped bacterium in the gut of people and animals. Most kinds are harmless.",
      ],
      [
        "made",
        "Rundt 4 300 gener, i én ring av DNA.",
        "About 4,300 genes, in a single ring of DNA.",
      ],
      [
        "odd",
        "Den mest studerte livsformen: forskerne bruker den til å lage insulin.",
        "The most studied form of life: it is used to make insulin.",
      ],
    ],
  },
  "red-blood-cell": {
    wiki: ["Erytrocytt", "Red blood cell"],
    facts: [
      [
        "count",
        "Rundt 25 billioner i kroppen, flere enn alle andre celler til sammen.",
        "About 25 trillion in the body, more than all other cells together.",
      ],
      [
        "life",
        "Rundt 120 dager. Benmargen lager to millioner nye hvert sekund.",
        "About 120 days. The bone marrow makes two million new ones every second.",
      ],
      [
        "odd",
        "Den har ingen cellekjerne, for å få plass til mer hemoglobin.",
        "It has no nucleus, to make room for more hemoglobin.",
      ],
    ],
  },
  hair: {
    wiki: ["Hår", "Hair"],
    facts: [
      ["made", "Keratin, det samme proteinet som negler.", "Keratin, the same protein as nails."],
      ["speed", "Vokser rundt 1 cm i måneden.", "Grows about 1 cm a month."],
      ["count", "Rundt 100 000 hårstrå på et hode.", "About 100,000 hairs on a head."],
    ],
  },
  sand: {
    wiki: ["Sand", "Sand"],
    facts: [
      [
        "what",
        "Korn mellom 0,06 og 2 millimeter. Mindre er silt, større er grus.",
        "Grains between 0.06 and 2 millimetres. Smaller is silt, bigger is gravel.",
      ],
      [
        "made",
        "Oftest kvarts, men også skjell, koraller og vulkansk stein.",
        "Mostly quartz, but also shells, coral and volcanic rock.",
      ],
      [
        "count",
        "Et grovt anslag: 7,5 × 10¹⁸ korn på alle jordas strender.",
        "A rough guess: 7.5 × 10¹⁸ grains on all the Earth's beaches.",
      ],
    ],
  },
  flea: {
    wiki: ["Lopper", "Flea"],
    facts: [
      ["count", "Rundt 2 500 arter.", "About 2,500 species."],
      [
        "speed",
        "Hopper rundt hundre ganger sin egen lengde, med en fjær av protein i beina.",
        "Jumps about a hundred times its own length, with a spring of protein in its legs.",
      ],
      [
        "odd",
        "Rottelopper spredte pesten, svartedauden, i middelalderen.",
        "Rat fleas spread the plague, the Black Death, in the Middle Ages.",
      ],
    ],
  },
  ant: {
    wiki: ["Maur", "Ant"],
    facts: [
      [
        "count",
        "Rundt 20 billiarder maur på jorda, over to millioner per menneske.",
        "About 20 quadrillion ants on Earth, over two million per person.",
      ],
      [
        "age",
        "Maur har funnets i over 100 millioner år.",
        "Ants have been around for over 100 million years.",
      ],
      [
        "odd",
        "Kan bære 10 til 50 ganger sin egen vekt.",
        "Can carry 10 to 50 times their own weight.",
      ],
    ],
  },
  "sugar-cube": {
    wiki: ["Sukkerbit", "Sugar cube"],
    facts: [
      [
        "found",
        "Oppfunnet i 1843 av Jakub Kryštof Rad, i Dačice i Tsjekkia.",
        "Invented in 1843 by Jakub Kryštof Rad, in Dačice in today's Czech Republic.",
      ],
      ["mass", "Rundt 4 gram.", "About 4 grams."],
      ["count", "Rundt 7 × 10²¹ sukkermolekyler.", "About 7 × 10²¹ sugar molecules."],
    ],
  },
  debris: {
    wiki: ["Romsøppel", "Space debris"],
    facts: [
      [
        "count",
        "Rundt 40 000 biter følges fra bakken, og over en million mellom 1 og 10 cm.",
        "About 40,000 pieces are tracked from the ground, and over a million between 1 and 10 cm.",
      ],
      [
        "speed",
        "Rundt 7,5 km/s i lav bane: 27 000 km/t.",
        "About 7.5 km/s in low orbit: 27,000 km/h.",
      ],
      [
        "odd",
        "ISS må av og til flytte seg for å unngå en bit.",
        "The ISS now and then has to move out of the way of a piece.",
      ],
    ],
  },
  person: {
    wiki: ["Menneske", "Human"],
    facts: [
      ["count", "Over 8 milliarder mennesker.", "Over 8 billion people."],
      [
        "made",
        "Rundt 37 billioner celler og 7 × 10²⁷ atomer.",
        "About 37 trillion cells and 7 × 10²⁷ atoms.",
      ],
      [
        "age",
        "Arten vår, Homo sapiens, er rundt 300 000 år gammel.",
        "Our species, Homo sapiens, is about 300,000 years old.",
      ],
    ],
  },
  whale: {
    wiki: ["Blåhval", "Blue whale"],
    facts: [
      [
        "mass",
        "Opptil nær 200 tonn: det største dyret vi vet har levd.",
        "Up to nearly 200 tonnes: the largest animal known to have lived.",
      ],
      ["odd", "Hjertet veier rundt 180 kg.", "Its heart weighs about 180 kg."],
      [
        "count",
        "Kan spise opptil 16 tonn krill på en dag.",
        "Can eat up to 16 tonnes of krill in a day.",
      ],
    ],
  },
  pitch: {
    wiki: ["Fotballbane", "Football pitch"],
    facts: [
      [
        "what",
        "105 × 68 meter, slik FIFA anbefaler. Reglene tillater 90–120 × 45–90 m.",
        "105 × 68 metres, as FIFA recommends. The rules allow 90–120 × 45–90 m.",
      ],
      [
        "count",
        "Rundt 7 100 m², om lag tre fjerdedeler av en hektar.",
        "About 7,100 m², roughly three quarters of a hectare.",
      ],
      [
        "odd",
        "Banen brukes ofte som mål på hvor mye regnskog som hugges.",
        "The pitch is often used to measure how much rainforest is cut down.",
      ],
    ],
  },
  eiffel: {
    wiki: ["Eiffeltårnet", "Eiffel Tower"],
    facts: [
      [
        "when",
        "Bygd 1887–1889 til verdensutstillingen i Paris.",
        "Built 1887–1889 for the World's Fair in Paris.",
      ],
      [
        "made",
        "7 300 tonn smijern i 18 000 deler og 2,5 millioner nagler.",
        "7,300 tonnes of wrought iron in 18,000 parts and 2.5 million rivets.",
      ],
      [
        "odd",
        "Blir rundt 15 cm høyere i sommervarmen.",
        "Grows about 15 cm taller in the summer heat.",
      ],
    ],
  },
  galdhopiggen: {
    wiki: ["Galdhøpiggen", "Galdhøpiggen"],
    facts: [
      [
        "what",
        "Nord-Europas høyeste fjell, 2 469 meter, i Jotunheimen.",
        "The highest mountain in Northern Europe, 2,469 metres, in Jotunheimen.",
      ],
      ["when", "Første kjente tur til toppen: 1850.", "First known climb to the top: 1850."],
      [
        "odd",
        "Toppen kan nås på en dagstur fra Juvasshytta, over breen med fører.",
        "The top can be reached in a day from Juvasshytta, across the glacier with a guide.",
      ],
    ],
  },
  everest: {
    wiki: ["Mount Everest", "Mount Everest"],
    facts: [
      [
        "what",
        "8 848,86 meter, målt av Kina og Nepal i 2020.",
        "8,848.86 metres, measured by China and Nepal in 2020.",
      ],
      [
        "when",
        "Først på toppen: Edmund Hillary og Tenzing Norgay, 29. mai 1953.",
        "First to the top: Edmund Hillary and Tenzing Norgay, 29 May 1953.",
      ],
      [
        "odd",
        "Lufttrykket på toppen er bare en tredjedel av det ved havet.",
        "The air pressure at the top is only a third of that at sea level.",
      ],
    ],
  },
  norway: {
    wiki: ["Norge", "Norway"],
    facts: [
      ["count", "Rundt 5,6 millioner innbyggere.", "About 5.6 million people."],
      [
        "what",
        "385 207 km² med Svalbard og Jan Mayen.",
        "385,207 km² with Svalbard and Jan Mayen.",
      ],
      [
        "odd",
        "Med alle øyene er kysten over 100 000 km: to og en halv ganger rundt jorda.",
        "With all the islands the coast is over 100,000 km: two and a half times round the Earth.",
      ],
    ],
  },
  chelyabinsk: {
    wiki: ["", "Chelyabinsk meteor"],
    facts: [
      [
        "when",
        "15. februar 2013, over Uralfjellene i Russland.",
        "15 February 2013, over the Urals in Russia.",
      ],
      ["mass", "Rundt 10 000 tonn, med fart på 19 km/s.", "About 10,000 tonnes, at 19 km/s."],
      [
        "odd",
        "Smellet tilsvarte rundt 30 Hiroshima-bomber, og rundt 1 500 ble skadet, mest av glass.",
        "The blast was about 30 Hiroshima bombs, and about 1,500 people were hurt, mostly by glass.",
      ],
    ],
  },
  iss: {
    wiki: ["Den internasjonale romstasjonen", "International Space Station"],
    facts: [
      ["mass", "Rundt 420 tonn.", "About 420 tonnes."],
      [
        "speed",
        "7,7 km/s, en runde rundt jorda på 92 minutter, rundt 400 km oppe.",
        "7.7 km/s, once round the Earth in 92 minutes, about 400 km up.",
      ],
      [
        "when",
        "Bebodd hele tiden siden november 2000. Skal tas ned rundt 2030.",
        "Lived in without a break since November 2000. To be brought down around 2030.",
      ],
    ],
  },
  starship: {
    wiki: ["SpaceX Starship", "SpaceX Starship"],
    facts: [
      [
        "made",
        "To trinn: Super Heavy med 33 Raptor-motorer, og romskipet Starship.",
        "Two stages: Super Heavy with 33 Raptor engines, and the Starship spacecraft.",
      ],
      ["when", "Første testflyging 20. april 2023.", "First test flight on 20 April 2023."],
      [
        "odd",
        "Boosteren kan fanges i lufta av armene på oppskytingstårnet.",
        "The booster can be caught in the air by the arms of the launch tower.",
      ],
    ],
  },
  apophis: {
    wiki: ["99942 Apophis", "99942 Apophis"],
    facts: [
      [
        "found",
        "2004. En stund så det ut til at den kunne treffe jorda.",
        "2004. For a while it looked as if it might hit the Earth.",
      ],
      [
        "when",
        "Fredag 13. april 2029 går den 32 000 km over bakken, synlig med øynene.",
        "On Friday 13 April 2029 it passes 32,000 km above the ground, visible to the eye.",
      ],
      [
        "odd",
        "Ingen fare for treff de neste hundre årene.",
        "No risk of a hit for the next hundred years.",
      ],
    ],
  },
  bennu: {
    wiki: ["", "101955 Bennu"],
    facts: [
      [
        "visit",
        "OSIRIS-REx landet 121,6 gram av den i Utah 24. september 2023.",
        "OSIRIS-REx landed 121.6 grams of it in Utah on 24 September 2023.",
      ],
      [
        "made",
        "En løs haug av steiner og grus, holdt sammen av tyngdekraften.",
        "A loose pile of rocks and gravel, held together by gravity.",
      ],
      [
        "odd",
        "Sjansen for at den treffer jorda i 2182, er rundt 1 av 2 700.",
        "The chance that it hits the Earth in 2182 is about 1 in 2,700.",
      ],
    ],
  },
  "67p": {
    wiki: ["67P/Tsjurjumov–Gerasimenko", "67P/Churyumov–Gerasimenko"],
    facts: [
      [
        "what",
        "En komet formet som en gummiand: to klumper som har vokst sammen.",
        "A comet shaped like a rubber duck: two lumps grown together.",
      ],
      [
        "visit",
        "Philae landet 12. november 2014, den første landingen på en komet.",
        "Philae landed on 12 November 2014, the first landing on a comet.",
      ],
      ["year", "Går rundt sola på 6,4 år.", "Goes round the Sun in 6.4 years."],
    ],
  },
  chicxulub: {
    wiki: ["Chicxulubkrateret", "Chicxulub crater"],
    facts: [
      ["when", "For 66 millioner år siden.", "66 million years ago."],
      [
        "what",
        "Krateret er rundt 180 km bredt, begravd under Yucatán i Mexico.",
        "The crater is about 180 km across, buried under Yucatán in Mexico.",
      ],
      [
        "odd",
        "Rundt tre firedeler av alle arter døde ut, også dinosaurene.",
        "About three quarters of all species died out, the dinosaurs too.",
      ],
    ],
  },
  "neutron-star": {
    wiki: ["Nøytronstjerne", "Neutron star"],
    facts: [
      ["mass", "1,4 til 2 ganger sola.", "1.4 to 2 times the Sun."],
      [
        "found",
        "Den første ble funnet i 1967 av Jocelyn Bell Burnell, som en pulsar.",
        "The first was found in 1967 by Jocelyn Bell Burnell, as a pulsar.",
      ],
      [
        "speed",
        "Den raskeste vi kjenner, snurrer 716 ganger i sekundet.",
        "The fastest one we know spins 716 times a second.",
      ],
    ],
  },
  phobos: {
    wiki: ["", "Phobos (moon)"],
    facts: [
      [
        "what",
        "Den største av Mars' to måner, 27 × 22 × 18 km.",
        "The larger of the two moons of Mars, 27 × 22 × 18 km.",
      ],
      [
        "speed",
        "Går rundt Mars på 7 timer og 39 minutter, bare 6 000 km over bakken.",
        "Goes round Mars in 7 hours 39 minutes, only 6,000 km above the ground.",
      ],
      [
        "odd",
        "Den synker innover og blir revet i stykker om 30 til 50 millioner år.",
        "It is sinking inwards and will be torn apart in 30 to 50 million years.",
      ],
    ],
  },
  arrokoth: {
    wiki: ["486958 Arrokoth", "486958 Arrokoth"],
    facts: [
      [
        "far",
        "Rundt 6,6 milliarder km fra sola, i Kuiperbeltet.",
        "About 6.6 billion km from the Sun, in the Kuiper belt.",
      ],
      [
        "visit",
        "New Horizons fløy forbi 1. januar 2019: det fjerneste som er besøkt.",
        "New Horizons flew past on 1 January 2019: the farthest thing ever visited.",
      ],
      [
        "odd",
        "Navnet betyr «himmel» på powhatan, et språk i Maryland.",
        "The name means 'sky' in Powhatan, a language of Maryland.",
      ],
    ],
  },
  ceres: {
    wiki: ["Ceres (dvergplanet)", "Ceres (dwarf planet)"],
    facts: [
      ["found", "1. januar 1801, av Giuseppe Piazzi.", "1 January 1801, by Giuseppe Piazzi."],
      ["mass", "Nesten 40 % av hele asteroidebeltet.", "Nearly 40% of the whole asteroid belt."],
      [
        "visit",
        "Dawn gikk i bane rundt den 2015–2018 og fant lyse saltflekker.",
        "Dawn orbited it 2015–2018 and found bright salt patches.",
      ],
    ],
  },
  pluto: {
    wiki: ["Pluto", "Pluto"],
    facts: [
      [
        "found",
        "1930, av Clyde Tombaugh. Dvergplanet siden 2006.",
        "1930, by Clyde Tombaugh. A dwarf planet since 2006.",
      ],
      ["year", "Et år på Pluto varer 248 jordår.", "A year on Pluto lasts 248 Earth years."],
      [
        "visit",
        "New Horizons fløy forbi 14. juli 2015 og så et stort hjerte av nitrogenis.",
        "New Horizons flew past on 14 July 2015 and saw a great heart of nitrogen ice.",
      ],
    ],
  },
  moon: {
    wiki: ["Månen", "Moon"],
    facts: [
      ["far", "384 400 km. Lyset bruker 1,3 sekunder.", "384,400 km. Light takes 1.3 seconds."],
      [
        "visit",
        "Tolv mennesker gikk på månen, 1969–1972.",
        "Twelve people walked on the Moon, 1969–1972.",
      ],
      [
        "odd",
        "Den flytter seg 3,8 cm lenger bort hvert år.",
        "It moves 3.8 cm further away every year.",
      ],
    ],
  },
  mercury: {
    wiki: ["Merkur", "Mercury (planet)"],
    facts: [
      [
        "year",
        "Et år er 88 døgn, men fra soloppgang til soloppgang tar det 176.",
        "A year is 88 days, but sunrise to sunrise takes 176.",
      ],
      [
        "hot",
        "Fra −180 °C om natta til 430 °C om dagen.",
        "From −180 °C at night to 430 °C in the day.",
      ],
      [
        "odd",
        "Planeten har krympet mens den kjølnet, og overflaten har fått rynker.",
        "The planet has shrunk as it cooled, and its surface has wrinkled.",
      ],
    ],
  },
  mars: {
    wiki: ["Mars (planet)", "Mars"],
    facts: [
      [
        "year",
        "Døgnet er 24 timer og 37 minutter, året 687 døgn.",
        "The day is 24 hours 37 minutes, the year 687 days.",
      ],
      [
        "odd",
        "Olympus Mons er rundt 22 km høy: nesten tre Everest.",
        "Olympus Mons is about 22 km high: nearly three Everests.",
      ],
      ["mass", "Tyngdekraften er 38 % av jordas.", "Gravity is 38% of the Earth's."],
    ],
  },
  earth: {
    wiki: ["Jorden", "Earth"],
    facts: [
      ["mass", "5,97 × 10²⁴ kg.", "5.97 × 10²⁴ kg."],
      ["age", "4,54 milliarder år.", "4.54 billion years."],
      [
        "speed",
        "Farer rundt sola med 30 km/s, 107 000 km/t.",
        "Races round the Sun at 30 km/s, 107,000 km/h.",
      ],
      ["odd", "71 % av overflaten er hav.", "71% of the surface is ocean."],
    ],
  },
  "sirius-b": {
    wiki: ["Sirius", "Sirius"],
    facts: [
      [
        "far",
        "8,6 lysår, ved siden av Sirius A, den klareste stjernen på himmelen.",
        "8.6 light years, beside Sirius A, the brightest star in the sky.",
      ],
      ["hot", "Rundt 25 000 °C på overflaten.", "About 25,000 °C at the surface."],
      [
        "found",
        "Forutsagt av Bessel i 1844 fordi Sirius vinglet, sett i 1862.",
        "Predicted by Bessel in 1844 because Sirius wobbled, seen in 1862.",
      ],
    ],
  },
  neptune: {
    wiki: ["Neptun (planet)", "Neptune"],
    facts: [
      [
        "found",
        "1846, regnet ut på papiret av Le Verrier før noen hadde sett den.",
        "1846, worked out on paper by Le Verrier before anyone had seen it.",
      ],
      [
        "speed",
        "Vinder på over 2 000 km/t, de raskeste i solsystemet.",
        "Winds of over 2,000 km/h, the fastest in the solar system.",
      ],
      ["year", "Et år er 165 jordår.", "A year is 165 Earth years."],
    ],
  },
  jupiter: {
    wiki: ["Jupiter", "Jupiter"],
    facts: [
      [
        "mass",
        "318 jorder, over dobbelt så mye som alle de andre planetene til sammen.",
        "318 Earths, over twice all the other planets together.",
      ],
      [
        "year",
        "Døgnet er under 10 timer, det korteste av planetene.",
        "The day is under 10 hours, the shortest of the planets.",
      ],
      [
        "odd",
        "Den store røde flekken er en storm bredere enn jorda.",
        "The Great Red Spot is a storm wider than the Earth.",
      ],
    ],
  },
  proxima: {
    wiki: ["Proxima Centauri", "Proxima Centauri"],
    facts: [
      [
        "far",
        "4,25 lysår: den nærmeste stjernen etter sola.",
        "4.25 light years: the nearest star after the Sun.",
      ],
      ["mass", "En rød dverg med 12 % av solas masse.", "A red dwarf with 12% of the Sun's mass."],
      [
        "life",
        "Kan lyse i rundt fire billioner år, mange hundre ganger lenger enn sola.",
        "Can shine for about four trillion years, hundreds of times longer than the Sun.",
      ],
    ],
  },
  sun: {
    wiki: ["Solen", "Sun"],
    facts: [
      [
        "mass",
        "333 000 jorder: 99,86 % av all masse i solsystemet.",
        "333,000 Earths: 99.86% of all the mass in the solar system.",
      ],
      [
        "hot",
        "5 500 °C på overflaten, 15 millioner °C i kjernen.",
        "5,500 °C at the surface, 15 million °C in the core.",
      ],
      [
        "age",
        "4,6 milliarder år, omtrent halvveis i livet.",
        "4.6 billion years, about halfway through its life.",
      ],
    ],
  },
  "sgr-a": {
    wiki: ["Sagittarius A*", "Sagittarius A*"],
    facts: [
      [
        "far",
        "Rundt 26 700 lysår, i sentrum av Melkeveien.",
        "About 26,700 light years, at the centre of the Milky Way.",
      ],
      [
        "found",
        "Stjernene som går rundt den, ga Nobelprisen i fysikk i 2020.",
        "The stars that orbit it won the Nobel Prize in Physics in 2020.",
      ],
      [
        "odd",
        "Det første bildet kom 12. mai 2022, fra Event Horizon Telescope.",
        "The first picture came on 12 May 2022, from the Event Horizon Telescope.",
      ],
    ],
  },
  rigel: {
    wiki: ["Rigel", "Rigel"],
    facts: [
      ["far", "Rundt 860 lysår, i foten til Orion.", "About 860 light years, at Orion's foot."],
      [
        "mass",
        "Rundt 21 ganger sola, og lyser som 120 000 soler.",
        "About 21 times the Sun, and shines like 120,000 Suns.",
      ],
      [
        "hot",
        "Rundt 12 000 °C, derfor er den blåhvit.",
        "About 12,000 °C, which is why it is blue-white.",
      ],
    ],
  },
  "earth-orbit": {
    wiki: ["", "Earth's orbit"],
    facts: [
      [
        "far",
        "Én astronomisk enhet til sola: 149 597 871 km.",
        "One astronomical unit to the Sun: 149,597,871 km.",
      ],
      [
        "count",
        "Rundt 940 millioner km rundt, hvert år.",
        "About 940 million km round, every year.",
      ],
      [
        "odd",
        "Nesten en sirkel. Vi er nærmest sola i januar, ikke om sommeren.",
        "Nearly a circle. We are closest to the Sun in January, not in summer.",
      ],
    ],
  },
  betelgeuse: {
    wiki: ["Betelgeuse", "Betelgeuse"],
    facts: [
      [
        "far",
        "Rundt 550 lysår, i skulderen til Orion.",
        "About 550 light years, at Orion's shoulder.",
      ],
      [
        "when",
        "Den blir en supernova en gang de neste 100 000 årene.",
        "It will become a supernova some time in the next 100,000 years.",
      ],
      [
        "odd",
        "Den ble mye svakere i 2019–2020, da den kastet ut en sky av støv.",
        "It grew much fainter in 2019–2020, when it threw out a cloud of dust.",
      ],
    ],
  },
  "solar-system": {
    wiki: ["Solsystemet", "Solar System"],
    facts: [
      ["age", "4,57 milliarder år.", "4.57 billion years."],
      [
        "count",
        "Åtte planeter, fem dvergplaneter og over 400 måner, med flere i vente.",
        "Eight planets, five dwarf planets and over 400 moons, with more to come.",
      ],
      [
        "visit",
        "Voyager 1 forlot solvinden i 2012, 121 AU ute.",
        "Voyager 1 left the solar wind in 2012, 121 AU out.",
      ],
    ],
  },
  m87: {
    wiki: ["Messier 87", "Messier 87"],
    facts: [
      ["far", "55 millioner lysår, i Jomfruen.", "55 million light years, in Virgo."],
      [
        "when",
        "Bildet ble vist 10. april 2019: det første av et svart hull.",
        "The picture was shown on 10 April 2019: the first of a black hole.",
      ],
      [
        "odd",
        "Det skyter ut en stråle av gass som er rundt 5 000 lysår lang.",
        "It shoots out a jet of gas about 5,000 light years long.",
      ],
    ],
  },
  "ton-618": {
    wiki: ["", "TON 618"],
    facts: [
      [
        "what",
        "En kvasar: et svart hull som sluker gass og lyser sterkere enn hele galakser.",
        "A quasar: a black hole swallowing gas and shining brighter than whole galaxies.",
      ],
      [
        "far",
        "Lyset har reist i 10,8 milliarder år for å nå oss.",
        "Its light has travelled for 10.8 billion years to reach us.",
      ],
      [
        "found",
        "Katalogisert i 1957 ved Tonantzintla-observatoriet i Mexico, derav navnet.",
        "Catalogued in 1957 at the Tonantzintla Observatory in Mexico, hence the name.",
      ],
    ],
  },
  lmc: {
    wiki: ["", "Large Magellanic Cloud"],
    facts: [
      ["far", "Rundt 160 000 lysår.", "About 160,000 light years."],
      [
        "when",
        "Supernova 1987A lyste opp her i 1987, den nærmeste på nesten 400 år.",
        "Supernova 1987A lit up here in 1987, the nearest in almost 400 years.",
      ],
      [
        "odd",
        "Den vil kollidere med Melkeveien om rundt 2,5 milliarder år.",
        "It will collide with the Milky Way in about 2.5 billion years.",
      ],
    ],
  },
  "milky-way": {
    wiki: ["Melkeveien", "Milky Way"],
    facts: [
      ["count", "100 til 400 milliarder stjerner.", "100 to 400 billion stars."],
      [
        "year",
        "Sola bruker rundt 230 millioner år på en runde.",
        "The Sun takes about 230 million years to go round once.",
      ],
      [
        "age",
        "De eldste stjernene er rundt 13,6 milliarder år.",
        "The oldest stars are about 13.6 billion years old.",
      ],
    ],
  },
  andromeda: {
    wiki: ["Andromedagalaksen", "Andromeda Galaxy"],
    facts: [
      [
        "far",
        "2,5 millioner lysår. Synlig med øynene en mørk høstkveld.",
        "2.5 million light years. Visible to the eye on a dark autumn night.",
      ],
      ["count", "Rundt en billion stjerner.", "About a trillion stars."],
      ["speed", "Nærmer seg med 110 km/s.", "Coming closer at 110 km/s."],
    ],
  },
  "local-group": {
    wiki: ["Den lokale gruppen", "Local Group"],
    facts: [
      [
        "count",
        "Over 80 galakser, de fleste små dverggalakser.",
        "Over 80 galaxies, most of them small dwarfs.",
      ],
      [
        "mass",
        "Rundt 2 billioner soler, mest mørk materie.",
        "About 2 trillion Suns, mostly dark matter.",
      ],
      [
        "odd",
        "Andromeda og Melkeveien har mesteparten av massen.",
        "Andromeda and the Milky Way hold most of the mass.",
      ],
    ],
  },
  laniakea: {
    wiki: ["", "Laniakea Supercluster"],
    facts: [
      [
        "found",
        "Kartlagt i 2014 fra hvordan 8 000 galakser beveger seg.",
        "Mapped in 2014 from how 8,000 galaxies move.",
      ],
      ["mass", "Rundt 10¹⁷ soler.", "About 10¹⁷ Suns."],
      [
        "odd",
        "Navnet er hawaiisk og betyr «umålelig himmel».",
        "The name is Hawaiian for 'immeasurable heaven'.",
      ],
    ],
  },
  universe: {
    wiki: ["Det observerbare universet", "Observable universe"],
    facts: [
      ["age", "13,8 milliarder år.", "13.8 billion years."],
      ["count", "Hundrevis av milliarder galakser.", "Hundreds of billions of galaxies."],
      [
        "hot",
        "Bakgrunnsstrålingen fra Big Bang holder 2,7 grader over det absolutte nullpunktet.",
        "The glow left over from the Big Bang is 2.7 degrees above absolute zero.",
      ],
    ],
  },
};

/** The facts as a list, in the language shown. */
export function factsHtml(key: string): string {
  const info = INFO[key];
  if (!info) return "";
  return `<dl class="facts">${info.facts
    .map(
      ([label, no, en]) =>
        `<dt>${tr(LABELS[label][0], LABELS[label][1])}</dt><dd>${tr(no, en)}</dd>`,
    )
    .join("")}</dl>`;
}
