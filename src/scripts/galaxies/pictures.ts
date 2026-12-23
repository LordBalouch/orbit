/* ORBIT level 4: «Ekte bilder». Which search to send to NASA's image library for a nearby
   galaxy: its English name if it has one, or its Messier, NGC or IC number. The many small
   dwarfs known only by survey numbers get none, since the library has no pictures of them and a
   search would bring back unrelated ones. The pictures are fetched by solar-system/gallery.ts. */

/** The search for a galaxy, or null for none. */
export function galleryQuery(catalogue: string, wiki: string): string | null {
  const m = /^MESSIER0*(\d+)$/.exec(catalogue);
  if (m) return /galaxy|cloud/i.test(wiki) ? wiki : `Messier ${m[1]}`;
  if (/galaxy|cloud|dwarf/i.test(wiki)) return wiki;
  const n = /^(NGC|IC)0*(\d+)$/.exec(catalogue);
  return n ? `${n[1]} ${n[2]}` : null;
}
