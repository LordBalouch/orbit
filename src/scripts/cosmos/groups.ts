/* ORBIT, level 5: the parts of the panel in the same four groups as on levels 2 to 4 (what to
   look at, what to try, the history, and the facts), sorted by the start of the heading in
   Norwegian and English; anything not named here is a fact. */

const SEE =
  /^(Kjente hoper|Well-known clusters|Navngitte superhoper|Named superclusters|Hoper i den|Clusters in it|Tomrommet|The void|Gudsfingrene|The Fingers of God|Perseus synger|Perseus sings|Røntgen mot synlig lys|X-rays against visible light|Hopen på himmelen|The cluster in the sky|EROSITA-himmelen|The eROSITA sky)/;
const TRY =
  /^(Vei en hop som Zwicky|Weigh a cluster like Zwicky|Vei hopen som Zwicky|Weigh the cluster like Zwicky|Kulehopen|The Bullet Cluster|Gravitasjonslinse|Gravitational lens|Bygg den kosmiske veven|Build the cosmic web|Skyggen i bakgrunnsstrålingen|The shadow in the background radiation|Maneter i hopen|Jellyfish in the cluster|Hvor varm er hopen|How hot is the cluster|Bundet eller ikke|Bound or not|Kannibalen i midten|The cannibal in the middle|Fra blå til rød|From blue to red)/;
const HISTORY =
  /^(Historien|The story|Den store attraktoren|The Great Attractor|Kakestykket fra 1986|The 1986 slice|Hopenes historie|The story of the clusters|Slik ble Laniakea funnet|How Laniakea was found)/;

/** The group of a part by its short name: see, try, history or facts. */
export function clusterGroupOf(name: string): string {
  if (SEE.test(name)) return "see";
  if (TRY.test(name)) return "try";
  if (HISTORY.test(name)) return "history";
  return "facts";
}
