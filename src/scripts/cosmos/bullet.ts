/* ORBIT level 5: «Kulehopen». The Bullet Cluster, 1E 0657-56, 3.7 billion light years away:
   a small cluster has shot through a big one at about 3,000 km/s. The hot gas, which is most of
   the ordinary matter and shines in X-rays, bumped into itself and was slowed in the middle. The
   galaxies, and the mass measured by how it bends the light behind (Clowe et al. 2006), went
   straight through. Most of the mass is where there is almost no ordinary matter: dark matter
   that does not collide. A slider runs the collision; the picture is drawn after the Chandra
   and Hubble images, not the images themselves. */

import { tr } from "../shared/language.ts";

const W = 300;
const H = 150;
const CY = 75;
/** Where the collision happens along the slider (0–1000). */
const HIT = 500;

/** Where the two clusters' mass is at phase p (0–1): the small one moves fast, the big one slow. */
export function massAt(p: number): { small: number; big: number } {
  const t = p - HIT / 1000;
  return { small: 150 + t * 220, big: 150 - t * 40 };
}

/** Where the gas is: with the mass before the collision, held back near the middle after. */
export function gasAt(p: number): { small: number; big: number } {
  const m = massAt(p);
  if (p <= HIT / 1000) return m;
  const hold = 0.3;
  return { small: 150 + (m.small - 150) * hold + 10, big: 150 + (m.big - 150) * hold - 6 };
}

const blob = (x: number, r: number, kind: string) =>
  `<circle cx="${x.toFixed(1)}" cy="${CY}" r="${r}" class="bc-${kind}"/>`;

function galaxies(x: number, n: number, spread: number, seed: number): string {
  return Array.from({ length: n }, (_, k) => {
    const a = (k * 2.4 + seed) % (2 * Math.PI);
    const r = spread * Math.sqrt(((k * 7 + seed) % n) / n);
    return `<circle cx="${(x + r * Math.cos(a)).toFixed(1)}" cy="${(CY + r * Math.sin(a)).toFixed(1)}" r="1.1" class="bc-galaxy"/>`;
  }).join("");
}

/** The picture at slider position s (0–1000). */
export function bulletSvg(s: number): string {
  const p = s / 1000;
  const m = massAt(p);
  const g = gasAt(p);
  const after = p > HIT / 1000;
  // After the hit the small cluster's gas is pushed into a bow, like a bullet's shock wave.
  const bow = after
    ? `<path d="M${(g.small + 16).toFixed(1)},${CY - 22} Q${(g.small + 30).toFixed(1)},${CY} ${(g.small + 16).toFixed(1)},${CY + 22}" class="bc-bow"/>`
    : "";
  return `<svg class="bullet" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Kulehopen", "The Bullet Cluster")}">
    <defs>
      <radialGradient id="bc-dm"><stop offset="0%" stop-color="#60a5fa" stop-opacity="0.75"/><stop offset="100%" stop-color="#60a5fa" stop-opacity="0"/></radialGradient>
      <radialGradient id="bc-gas"><stop offset="0%" stop-color="#f472b6" stop-opacity="0.85"/><stop offset="100%" stop-color="#f472b6" stop-opacity="0"/></radialGradient>
    </defs>
    ${blob(m.big, 46, "dm")}${blob(m.small, 26, "dm")}
    ${blob(g.big, 34, "gas")}${blob(g.small, 20, "gas")}${bow}
    ${galaxies(m.big, 26, 28, 1)}${galaxies(m.small, 12, 14, 3)}
    <text x="8" y="${H - 8}" class="bc-key dm">${tr("Masse (fra linsing)", "Mass (from lensing)")}</text>
    <text x="${W - 8}" y="${H - 8}" class="bc-key gas" text-anchor="end">${tr("Varm gass (røntgen)", "Hot gas (X-rays)")}</text></svg>`;
}

/** The words under the picture. */
export function bulletOut(s: number): string {
  const p = s / 1000;
  if (p < 0.42)
    return tr(
      "Før: to hoper på vei mot hverandre. Massen, gassen og galaksene ligger samlet.",
      "Before: two clusters heading for each other. The mass, the gas and the galaxies lie together.",
    );
  if (p <= 0.58)
    return tr(
      "Sammenstøtet: gassen i de to hopene krasjer og bremser. Galaksene er så langt fra hverandre at de nesten aldri treffer noe.",
      "The crash: the gas in the two clusters collides and slows. The galaxies are so far apart that they almost never hit anything.",
    );
  return tr(
    "Etter, slik vi ser den nå: gassen ble liggende igjen i midten, men massen fulgte galaksene videre. Det meste av massen er altså noe som verken lyser eller krasjer: mørk materie.",
    "After, as we see it now: the gas was left behind in the middle, but the mass followed the galaxies on. So most of the mass is something that neither shines nor collides: dark matter.",
  );
}

/** The box. */
export function bulletHtml(s: number): string {
  return `<div class="kicker spaced">${tr("Kulehopen", "The Bullet Cluster")}</div>
    <p class="muted">${tr(
      "3,7 milliarder lysår unna har en liten hop skutt tvers gjennom en stor med rundt 3 000 km/s. Det er det beste beviset vi har for at mørk materie finnes. Dra og se hvorfor.",
      "3.7 billion light years away a small cluster has shot straight through a big one at about 3,000 km/s. It is the best evidence we have that dark matter exists. Drag and see why.",
    )}</p>
    <label class="roche-slider"><span>${tr("Tid", "Time")}</span><input type="range" min="0" max="1000" step="1" data-bullet value="${s}"/></label>
    <div data-bullet-out>${bulletSvg(s)}<p>${bulletOut(s)}</p></div>
    <p class="note">${tr(
      "Tegnet etter bildene fra Chandra (gassen) og Hubble og Magellan (massen fra linsing), Clowe mfl. 2006. Gassen er mer enn det dobbelte av massen i galaksene, så uten mørk materie skulle massen ha ligget der gassen er.",
      "Drawn after the images from Chandra (the gas) and Hubble and Magellan (the mass from lensing), Clowe et al. 2006. The gas weighs more than twice the galaxies, so without dark matter the mass should lie where the gas is.",
    )}</p>`;
}
