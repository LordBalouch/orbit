/* ORBIT level 4: «Navnene på Melkeveien». What people have called the band across the night sky,
   sorted by what they saw in it: milk, a road, a river, the birds' path, spilt straw or meal, or
   dark shapes in the dust. Sources for the less known ones: the Northern Sami Lodderáidaras is the
   title of Britta Marakatt-Labba's 2022 work in the Storting's collection; the Cherokee name and
   its story are in James Mooney's Myths of the Cherokee (1900); the Arabic Darb al-Tabbāna is
   glossed «the straw way» or «the hay sellers' way». The dung beetle fact is Dacke et al. (2013). */

import { tr } from "../shared/language.ts";

interface Name {
  lang: [string, string];
  name: string;
  means: [string, string];
  story?: [string, string];
}

const THEMES: { no: string; en: string; names: Name[] }[] = [
  {
    no: "Melk",
    en: "Milk",
    names: [
      {
        lang: ["Gresk", "Greek"],
        name: "Galaxías kýklos",
        means: ["melkesirkelen", "the milky circle"],
        story: [
          "Melka Hera sølte da hun ammet Herakles. Herfra kommer ordet galakse.",
          "The milk Hera spilt while nursing Heracles. The word galaxy comes from here.",
        ],
      },
      {
        lang: ["Latin", "Latin"],
        name: "Via Lactea",
        means: ["melkeveien", "the milky way"],
        story: [
          "Oversatt til mange språk, også norsk bokmål.",
          "Translated into many languages, Norwegian Bokmål too.",
        ],
      },
    ],
  },
  {
    no: "Vei",
    en: "Road",
    names: [
      {
        lang: ["Norrønt", "Old Norse"],
        name: "Vetrarbraut",
        means: ["vintervegen", "the winter road"],
        story: [
          "Den står høyest og klarest på vinterhimmelen i nord. Lever videre i svensk Vintergatan og nynorsk Vinterbrauta.",
          "It stands highest and clearest in the northern winter sky. It lives on in Swedish Vintergatan and Nynorsk Vinterbrauta.",
        ],
      },
      {
        lang: ["Ungarsk", "Hungarian"],
        name: "Hadak útja",
        means: ["hærenes vei", "the road of the armies"],
      },
    ],
  },
  {
    no: "Elv",
    en: "River",
    names: [
      {
        lang: ["Kinesisk", "Chinese"],
        name: "Yínhé",
        means: ["sølvelva", "the silver river"],
        story: [
          "Vevejenta (Vega) og gjeteren (Altair) er skilt av elva og møtes én natt i året på en bro av skjærer.",
          "The weaver girl (Vega) and the cowherd (Altair) are parted by the river and meet one night a year on a bridge of magpies.",
        ],
      },
      {
        lang: ["Japansk", "Japanese"],
        name: "Amanogawa",
        means: ["himmelelva", "the river of heaven"],
        story: [
          "Samme fortelling, feiret som Tanabata 7. juli.",
          "The same story, celebrated as Tanabata on 7 July.",
        ],
      },
      {
        lang: ["Sanskrit", "Sanskrit"],
        name: "Ākāśagaṅgā",
        means: ["himmelens Ganges", "the Ganges of the sky"],
      },
    ],
  },
  {
    no: "Fugler",
    en: "Birds",
    names: [
      {
        lang: ["Nordsamisk", "Northern Sami"],
        name: "Lodderáidaras",
        means: ["fuglenes vei", "the birds' path"],
        story: [
          "Tittelen på Britta Marakatt-Labbas verk fra 2022 i Stortingets samling.",
          "The title of Britta Marakatt-Labba's 2022 work in the Storting's collection.",
        ],
      },
      {
        lang: ["Finsk", "Finnish"],
        name: "Linnunrata",
        means: ["fuglenes vei", "the birds' path"],
        story: [
          "Trekkfuglene følger den sørover om høsten.",
          "The migrating birds follow it south in autumn.",
        ],
      },
      {
        lang: ["Litauisk", "Lithuanian"],
        name: "Paukščių Takas",
        means: ["fuglenes sti", "the birds' trail"],
      },
    ],
  },
  {
    no: "Halm og mel",
    en: "Straw and meal",
    names: [
      {
        lang: ["Arabisk", "Arabic"],
        name: "Darb al-Tabbāna",
        means: ["halmveien", "the straw way"],
        story: [
          "Halm som falt av lassene på vei hjem fra åkeren.",
          "Straw that fell off the loads on the way home from the fields.",
        ],
      },
      { lang: ["Tyrkisk", "Turkish"], name: "Samanyolu", means: ["halmveien", "the straw road"] },
      {
        lang: ["Cherokee", "Cherokee"],
        name: "Gili Ulisvsdanvyi",
        means: ["der hunden løp", "where the dog ran"],
        story: [
          "En hund stjal maismel og sølte det etter seg da den sprang nordover.",
          "A dog stole cornmeal and spilt it behind it as it ran north.",
        ],
      },
    ],
  },
  {
    no: "Mørke figurer",
    en: "Dark shapes",
    names: [
      {
        lang: ["Aboriginsk, Australia", "Aboriginal, Australia"],
        name: "Emuen på himmelen",
        means: ["laget av mørkt støv", "made of dark dust"],
        story: [
          "Ikke stjernene, men de mørke støvskyene fra Sydkorset til Skorpionen danner en emu.",
          "Not the stars but the dark dust clouds from the Southern Cross to Scorpius make an emu.",
        ],
      },
      {
        lang: ["Inka", "Inca"],
        name: "Mayu",
        means: ["elva", "the river"],
        story: [
          "Med mørke figurer i støvet, som lamaen Yacana.",
          "With dark figures in the dust, such as the llama Yacana.",
        ],
      },
    ],
  },
];

/** How many names there are. */
export const NAME_COUNT = THEMES.reduce((n, t) => n + t.names.length, 0);

/** The part that changes with the theme. */
export function namesOut(k: number): string {
  return `<table class="travel names-list">${THEMES[k].names
    .map(
      (n) =>
        `<tr><td>${tr(...n.lang)}</td><td><b>${n.name}</b>, «${tr(...n.means)}»${n.story ? `<br><small>${tr(...n.story)}</small>` : ""}</td></tr>`,
    )
    .join("")}</table>`;
}

/** The box. */
export function namesHtml(k: number): string {
  const buttons = THEMES.map(
    (t, i) =>
      `<button type="button" class="btn" data-act="names-theme" data-k="${i}" aria-pressed="${i === k}">${tr(t.no, t.en)}</button>`,
  ).join("");
  return `<div class="kicker spaced">${tr("Navnene på Melkeveien", "The names of the Milky Way")}</div>
    <p class="muted">${tr(
      "Før lysforurensningen så alle mennesker Melkeveien, og alle ga den et navn. Hva de så i den, sier noe om livet deres: melk, en vei, en elv, fugler, halm eller figurer i det mørke støvet.",
      "Before light pollution everyone saw the Milky Way, and everyone gave it a name. What they saw in it says something about their lives: milk, a road, a river, birds, straw, or figures in the dark dust.",
    )}</p>
    <div class="row life-presets">${buttons}</div>
    <div data-names-out>${namesOut(k)}</div>
    <p class="note">${tr(
      "Fuglene er ikke helt ved siden av: trekkfugler navigerer blant annet etter stjernehimmelen, og møkkbiller i Sør-Afrika bruker Melkeveien til å gå rett fram om natta (Dacke m.fl. 2013).",
      "The birds are not far off: migrating birds navigate partly by the starry sky, and dung beetles in South Africa use the Milky Way to walk straight at night (Dacke et al. 2013).",
    )}</p>`;
}
