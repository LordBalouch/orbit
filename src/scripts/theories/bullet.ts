/* ORBIT, theme: theories. «Kulehopen» on the dark matter card: a button shows the Bullet
   Cluster, two galaxy clusters that have passed through each other. The hot gas (most of the
   ordinary mass) was held back in the middle; the mass, mapped by gravitational lensing, went
   on with the galaxies. A real picture, in the public domain. */

import { tr } from "../shared/language.ts";

export function bulletControls(): string {
  return `<div class="th-drake">
    <button type="button" class="btn" data-bullet aria-expanded="false" aria-controls="bullet-figure">${tr("Se beviset: Kulehopen", "See the evidence: the Bullet Cluster")}</button>
    <figure class="th-figure" id="bullet-figure" hidden>
      <img src="img/theories/bullet-cluster.jpg" width="1400" height="1011" loading="lazy" alt="${tr(
        "Kulehopen: galakser spredt over bildet, en rosa sky av varm gass i midten, og to blå områder med masse, ett på hver side av gassen.",
        "The Bullet Cluster: galaxies spread over the picture, a pink cloud of hot gas in the middle, and two blue regions of mass, one on each side of the gas.",
      )}"/>
      <figcaption>${tr(
        "Kulehopen (1E 0657-56), to galaksehoper som har kollidert, rundt 3,8 milliarder lysår unna. <b>Rosa</b>: den varme gassen, målt i røntgen av Chandra. Den er det meste av den vanlige massen. <b>Blått</b>: hvor massen er, målt ved hvordan lys fra galakser bak bøyes. Gassen ble bremset i midten, men massen gikk rett gjennom sammen med galaksene. Med bare vanlig materie og MOND skulle tyngden ha fulgt gassen.",
        "The Bullet Cluster (1E 0657-56), two galaxy clusters that have collided, about 3.8 billion light years away. <b>Pink</b>: the hot gas, measured in X-rays by Chandra. It is most of the ordinary mass. <b>Blue</b>: where the mass is, measured by how light from galaxies behind is bent. The gas was held back in the middle, but the mass went straight through with the galaxies. With only ordinary matter and MOND, the gravity should have followed the gas.",
      )}<br/><small>${tr("Bilde", "Image")}: NASA/CXC/M. Weiss. X-ray: NASA/CXC/CfA/M. Markevitch et al.; Optical: NASA/STScI, Magellan/U. Arizona/D. Clowe et al.; Lensing: NASA/STScI, ESO WFI, Magellan/U. Arizona/D. Clowe et al. ${tr("Offentlig eiendom, via", "Public domain, via")} <a href="https://commons.wikimedia.org/wiki/File:1e0657_scale.jpg">Wikimedia Commons</a>.</small></figcaption>
    </figure></div>`;
}

export function bulletAct(el: HTMLElement, article: HTMLElement): void {
  if (!el.hasAttribute("data-bullet")) return;
  const figure = article.querySelector<HTMLElement>("#bullet-figure");
  if (!figure) return;
  figure.hidden = !figure.hidden;
  el.setAttribute("aria-expanded", String(!figure.hidden));
}
