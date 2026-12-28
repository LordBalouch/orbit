/* ORBIT level 5: «Hopenes historie». How the galaxy clusters were found, from Messier's
   nebulae to eROSITA, one step at a time, with how many clusters were known after each big
   catalogue: Abell 1958 (2,712), Abell, Corwin and Olowin 1989 (4,073 over the whole sky), the
   eROSITA all-sky survey 2024 (12,247 in the first half of the sky). */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

interface Step {
  year: number;
  no: string;
  en: string;
  /** clusters known after this step, when a catalogue counted them */
  known?: number;
}

export const FINDINGS: readonly Step[] = [
  {
    year: 1781,
    no: "Charles Messier og Pierre Méchain finner mange «tåker» samlet i Jomfruen og Berenikes hår. De vet ikke at det er galakser: det er Virgohopen.",
    en: "Charles Messier and Pierre Méchain find many «nebulae» gathered in Virgo and Coma Berenices. They do not know they are galaxies: it is the Virgo Cluster.",
  },
  {
    year: 1785,
    no: "William Herschel ser at tåkene i Berenikes hår ligger i et eget lag på himmelen.",
    en: "William Herschel sees that the nebulae in Coma Berenices lie in a layer of their own in the sky.",
  },
  {
    year: 1901,
    no: "Max Wolf fotograferer Comahopen og teller over hundre små tåker på ett bilde.",
    en: "Max Wolf photographs the Coma Cluster and counts over a hundred small nebulae on one plate.",
  },
  {
    year: 1933,
    no: "Fritz Zwicky måler farten til galaksene i Coma og finner at hopen må veie hundrevis av ganger mer enn stjernene: mørk materie.",
    en: "Fritz Zwicky measures the speeds of the galaxies in Coma and finds that the cluster must weigh hundreds of times more than its stars: dark matter.",
  },
  {
    year: 1958,
    no: "George Abell går gjennom fotografiske plater fra Palomar og lager en katalog med 2 712 hoper.",
    en: "George Abell goes through photographic plates from Palomar and makes a catalogue of 2,712 clusters.",
    known: 2712,
  },
  {
    year: 1971,
    no: "Satellitten Uhuru finner at hopene lyser i røntgen. Det er varm gass mellom galaksene, mer enn alle stjernene til sammen.",
    en: "The Uhuru satellite finds that the clusters shine in X-rays. It is hot gas between the galaxies, more than all the stars put together.",
  },
  {
    year: 1972,
    no: "Rashid Sunyaev og Jakov Zeldovitsj forutsier at gassen kaster en skygge i bakgrunnsstrålingen.",
    en: "Rashid Sunyaev and Yakov Zeldovich predict that the gas casts a shadow in the background radiation.",
  },
  {
    year: 1986,
    no: "De første lysende buene sees i Abell 370: galakser langt bak, bøyd av hopens masse. Samme år kommer kakestykket fra CfA.",
    en: "The first luminous arcs are seen in Abell 370: galaxies far behind, bent by the cluster's mass. The same year brings the slice from CfA.",
  },
  {
    year: 1989,
    no: "Abell, Corwin og Olowin legger til den sørlige himmelen: 4 073 hoper.",
    en: "Abell, Corwin and Olowin add the southern sky: 4,073 clusters.",
    known: 4073,
  },
  {
    year: 2003,
    no: "Chandra hører Perseus synge: lydbølger i gassen fra det sorte hullet i midten.",
    en: "Chandra hears Perseus sing: sound waves in the gas from the black hole in the middle.",
  },
  {
    year: 2006,
    no: "Kulehopen: massen og gassen er skilt i et sammenstøt. Det beste beviset for mørk materie.",
    en: "The Bullet Cluster: the mass and the gas are split in a collision. The best evidence for dark matter.",
  },
  {
    year: 2014,
    no: "Laniakea: superhopen vår blir tegnet ut fra hvordan galaksene beveger seg.",
    en: "Laniakea: our supercluster is drawn from how the galaxies move.",
  },
  {
    year: 2015,
    no: "Planck finner over 1 600 hoper fra skyggen de kaster, mange langt ute.",
    en: "Planck finds over 1,600 clusters from the shadow they cast, many far out.",
  },
  {
    year: 2024,
    no: "eROSITA kartlegger halve himmelen i røntgen og finner 12 247 hoper.",
    en: "eROSITA maps half the sky in X-rays and finds 12,247 clusters.",
    known: 12247,
  },
];

/** How many clusters were known after step k. */
export function knownAt(k: number): number {
  let n = 0;
  for (let i = 0; i <= k; i++) n = FINDINGS[i].known ?? n;
  return n;
}

const FIRST = FINDINGS[0].year;
const LAST = FINDINGS[FINDINGS.length - 1].year;
const xOf = (year: number) => 14 + ((year - FIRST) / (LAST - FIRST)) * 272;

function line(k: number): string {
  const dots = FINDINGS.map(
    (s, i) =>
      `<circle class="${i === k ? "hs-dot on" : i < k ? "hs-dot past" : "hs-dot"}" data-act="cluster-history" data-k="${i}" cx="${xOf(s.year).toFixed(1)}" cy="${20 + (i % 2) * 10}" r="${i === k ? 7 : 5}"/>`,
  ).join("");
  return `<svg class="hs-line" viewBox="0 0 300 52" role="img" aria-label="${tr("Tidslinje", "Timeline")}">
    <line class="hs-axis" x1="14" x2="286" y1="25" y2="25"/>${dots}
    <text class="hs-label" x="14" y="50">${FIRST}</text><text class="hs-label" x="286" y="50" text-anchor="end">${LAST}</text>
  </svg>`;
}

/** The live part. */
export function historyOut(k: number): string {
  const s = FINDINGS[k];
  const known = knownAt(k);
  return `${line(k)}
    <p><b>${s.year}</b> · ${tr(s.no, s.en)}</p>
    <p class="muted">${
      known
        ? tr(
            `Kjente hoper i katalogene: ${fmt.format(known)}. I kartet her: 6 689.`,
            `Clusters known in the catalogues: ${fmt.format(known)}. In the map here: 6,689.`,
          )
        : tr("Ingen katalog over hoper ennå.", "No catalogue of clusters yet.")
    }</p>`;
}

/** The box. */
export function clusterHistoryHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Hopenes historie", "The story of the clusters")}</div>
    <div data-cluster-history-out>${historyOut(k)}</div>
    <div class="row">
      <button type="button" class="btn ghost" data-act="cluster-history-step" data-step="-1" aria-label="${tr("Forrige", "Previous")}">◀</button>
      <button type="button" class="btn ghost" data-act="cluster-history-step" data-step="1" aria-label="${tr("Neste", "Next")}">▶</button>
    </div>`;
}
