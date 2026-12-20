/* The constellations: who has what in orbit, and how high. */

import * as THREE from "three";
import { tr } from "../../shared/language.ts";
import { esc, nf } from "../format.ts";
import { FAMS, GEO_COLOR } from "../words.ts";
import type { App } from "../app.ts";

type FamRow = [k: number, name: string, color: string, owner: string, what: string];

export function createConstellations(app: App) {
  const { scene, D, n, panel } = app;
  // Which constellation each object belongs to: an index in FAMS, FAMS.length for the rest of
  // the geostationary belt, or -1.
  const famOf = new Int8Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const k = FAMS.findIndex((f) => f[0] === D.family[i]);
    famOf[i] = k >= 0 ? k : D.class[i] === "GEO" ? FAMS.length : -1;
  }
  const famHidden = new Set<number>();
  // ---------- constellations ----------
  const famCount: number[] = Array.from({ length: FAMS.length + 1 }, () => 0),
    famHeights: number[][] = Array.from({ length: FAMS.length + 1 }, () => []);
  for (let i = 0; i < n; i++) {
    if (famOf[i] < 0 || D.event[i]) continue;
    famCount[famOf[i]]++;
    famHeights[famOf[i]].push(D.height[i]);
  }
  const famHeight = famHeights.map(
    (h) => (h.sort((a, b) => a - b), h.length ? h[h.length >> 1] : 0),
  );
  function famPanel() {
    panel.hidden = false;
    const rows = [
      ...FAMS.map(([name, color, owner, what], k): FamRow => [k, name, color, owner, tr(...what)]),
      [
        FAMS.length,
        tr("Det geostasjonære beltet", "The geostationary belt"),
        GEO_COLOR,
        tr("mange land", "many countries"),
        tr(
          "35 786 km over ekvator går de rundt like fort som jorda snurrer og står stille på himmelen: TV, vær og kommunikasjon.",
          "At 35,786 km above the equator they go round as fast as the Earth turns and stand still in the sky: TV, weather and communications.",
        ),
      ] as FamRow,
    ];
    panel.innerHTML = `<div class="kicker">${tr("Svermer i bane", "Constellations in orbit")}</div><h2>${tr("Hvem som har hva, og hvor høyt", "Who has what, and how high")}</h2>
      <p class="muted">${tr("Hver sverm har sin farge, resten er dempet. Klikk en for å vise bare den, klikk igjen for alle. Navigasjonssatellittene går rundt 20 000 km opp, så kloden er langt unna.", "Each constellation has its colour, the rest are dimmed. Click one to show only it, again for all. The navigation satellites go round some 20,000 km up, so the globe is far away.")}</p>
      <div class="fams">${rows
        .map(
          ([
            k,
            name,
            color,
            owner,
            what,
          ]) => `<button type="button" class="fam${famHidden.has(k) ? " off" : ""}" data-fam-solo="${k}">
        <i style="background:${color}"></i><b>${esc(name)}</b><span class="mono">${nf.format(famCount[k])}</span>
        <small>${esc(owner)} · ${tr("rundt", "about")} ${nf.format(Math.round(famHeight[k] / 10) * 10)} km</small><small class="muted">${esc(what)}</small></button>`,
        )
        .join("")}</div>
      <p class="note">${tr("Antallet er aktive satellitter i katalogen fra CelesTrak nå. Høyden er midtverdien for svermen.", "The counts are active satellites in the CelesTrak catalogue now. The height is the median for the constellation.")}</p>`;
  }
  function famSolo(k: number) {
    // Showing only one hides the others and the satellites outside the constellations (-1).
    const all = FAMS.length + 1,
      solo = famHidden.size === all && !famHidden.has(k);
    famHidden.clear();
    if (!solo) for (let j = -1; j < all; j++) if (j !== k) famHidden.add(j);
    famPanel();
    app.filters.apply();
  }
  // The geostationary belt as a faint ring, 6.62 Earth radii out in the plane of the equator.
  const geoRing = (() => {
    const pts = [];
    for (let k = 0; k <= 256; k++) {
      const f = (k / 256) * 2 * Math.PI;
      pts.push(new THREE.Vector3(Math.cos(f) * 6.618, 0, Math.sin(f) * 6.618));
    }
    const l = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({
        color: GEO_COLOR,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
    );
    l.visible = false;
    scene.scene.add(l);
    return l;
  })();
  return {
    /** Which constellation each object belongs to (see above). */
    of: famOf,
    hidden: famHidden,
    count: famCount,
    panel: famPanel,
    solo: famSolo,
    ring: geoRing,
  };
}
