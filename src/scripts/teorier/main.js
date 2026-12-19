/* ORBIT, theme: theories. Seven cards, each with a small picture that moves. The picture is
   marked as measured, worked out (fysikk.js) or only an illustration, and each idea with how
   solid it is. */

import { tr, addLanguageButton, LOCALE } from "../shared/language.ts";
import { fate, newton, mond, dark, flamm, H0_MEASURED } from "./fysikk.js";

addLanguageButton();
const nf = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const KIND = {
  measured: tr("Målt", "Measured"),
  computed: tr("Utregnet", "Worked out"),
  illustration: tr("Illustrasjon", "Illustration"),
};

// ---------- worked out once ----------
const FATES = [
  { key: "frys", color: "#22d3ee", parts: [{ O: 0.3111, w: 0 }, { O: 0.6889, w: -1 }] },
  { key: "rip", color: "#fb923c", parts: [{ O: 0.3111, w: 0 }, { O: 0.6889, w: -1.5 }] },
  { key: "crunch", color: "#a78bfa", parts: [{ O: 3, w: 0 }] },
].map((f) => ({ ...f, ...fate({ parts: f.parts, tMin: -16, tMax: 60 }) }));
const [FREEZE, RIP, CRUNCH] = FATES;
const T0 = -16, T1 = 60;

// ---------- drawing helpers ----------
function axes(ctx, w, h, pad, xs, ys, xLabel, yLabel) {
  ctx.strokeStyle = "rgba(148,180,220,0.18)";
  ctx.fillStyle = "#7f93a8";
  ctx.font = "10px JetBrains Mono, ui-monospace, monospace";
  ctx.lineWidth = 1;
  for (const [v, x, label] of xs) {
    ctx.beginPath();
    ctx.moveTo(x, pad.t);
    ctx.lineTo(x, h - pad.b);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillText(label ?? nf.format(v), x, h - pad.b + 14);
  }
  for (const [v, y, label] of ys) {
    ctx.beginPath();
    ctx.moveTo(pad.l, y);
    ctx.lineTo(w - pad.r, y);
    ctx.stroke();
    ctx.textAlign = "right";
    ctx.fillText(label ?? nf.format(v), pad.l - 6, y + 3);
  }
  ctx.textAlign = "left";
  ctx.fillText(yLabel, pad.l, pad.t - 8);
  ctx.textAlign = "right";
  ctx.fillText(xLabel, w - pad.r, h - pad.b + 28);
}
function line(ctx, pts, color, width = 2, dash = []) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.setLineDash([]);
}
function tag(ctx, x, y, text, color, align = "left") {
  ctx.font = "600 11.5px Inter, system-ui, sans-serif";
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}
const hue = (k) => `hsl(${(k * 137.5) % 360} 80% 65%)`;
const rnd = (() => {
  let s = 12345;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
})();

// ---------- the cards ----------
const CARDS = [
  {
    id: "skjebne", kind: "computed", level: "solid",
    title: tr("Hvordan ender universet?", "How will the universe end?"),
    status: tr("Målt: utvidelsen går fortere. Slutten er en framskriving.", "Measured: the expansion is speeding up. The end is an extrapolation."),
    text: tr(`Utvidelsen styres av hva universet inneholder. Med mørk energi som en konstant (ΛCDM), det som passer målingene best, vokser det for alltid og kjøles ned mot <b>varmedøden</b>: stjernene slukner, og til slutt er alt kaldt og tomt. Hvis den mørke energien vokser, river den alt i stykker i en <b>Big Rip</b>, her om ${nf.format(RIP.tEnd)} milliarder år. Hvis tyngdekraften vinner, faller alt sammen i en <b>Big Crunch</b>. DESI-målingene fra 2024 og 2025 antyder at den mørke energien kan ha svekket seg over tid, men det er ikke avgjort.`,
      `The expansion is ruled by what the universe contains. With dark energy as a constant (ΛCDM), which fits the measurements best, it grows for ever and cools towards the <b>heat death</b>: the stars go out, and in the end all is cold and empty. If the dark energy grows, it tears everything apart in a <b>Big Rip</b>, here in ${nf.format(RIP.tEnd)} billion years. If gravity wins, everything falls back together in a <b>Big Crunch</b>. The DESI measurements of 2024 and 2025 hint that dark energy may have weakened over time, but it is not settled.`),
    note: tr(`Friedmann-likningene, regnet ut i nettleseren. Cyan: Planck 2018 (Ωm 0,31, ΩΛ 0,69), alder ${nf.format(FREEZE.age)} milliarder år. Oransje: samme, men mørk energi med w = −1,5. Lilla: et tenkt univers med tre ganger så mye materie og ingen mørk energi, som målingene utelukker.`,
      `The Friedmann equations, worked out in the browser. Cyan: Planck 2018 (Ωm 0.31, ΩΛ 0.69), age ${nf.format(FREEZE.age)} billion years. Orange: the same, but dark energy with w = −1.5. Purple: an imagined universe with three times as much matter and no dark energy, which the measurements rule out.`),
    draw(ctx, w, h, t) {
      const pad = { l: 38, r: 14, t: 22, b: 34 }, A = 4;
      const X = (v) => pad.l + ((v - T0) / (T1 - T0)) * (w - pad.l - pad.r), Y = (a) => h - pad.b - (Math.min(a, A) / A) * (h - pad.t - pad.b);
      axes(ctx, w, h, pad, [[-10, X(-10)], [0, X(0), tr("nå", "now")], [20, X(20)], [40, X(40)], [60, X(60)]], [[0, Y(0)], [1, Y(1)], [2, Y(2)], [3, Y(3)]], tr("milliarder år", "billion years"), tr("størrelse (i dag = 1)", "size (today = 1)"));
      const until = T0 + Math.min(1, (t / 8) % 1.6) * (T1 - T0);
      for (const f of FATES) {
        const pts = f.pts.filter(([tt, a]) => tt <= until && a <= A * 1.02).map(([tt, a]) => [X(tt), Y(a)]);
        if (pts.length > 1) line(ctx, pts, f.color, 2);
      }
      const at = (f, a) => f.pts.find(([tt, aa]) => tt > 0 && aa >= a)?.[0] ?? 0;
      if (until > at(FREEZE, 2.6)) tag(ctx, X(at(FREEZE, 2.6)) + 8, Y(2.6), tr("Varmedøden", "Heat death"), FREEZE.color);
      if (until > at(RIP, 3.4)) tag(ctx, X(at(RIP, 3.4)) - 8, Y(3.4), "Big Rip", RIP.color, "right");
      if (CRUNCH.tEnd && until > CRUNCH.tEnd) tag(ctx, X(CRUNCH.tEnd) + 6, Y(0) - 8, "Big Crunch", CRUNCH.color);
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(X(0), Y(1), 3.5, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: "hubble", kind: "measured", level: "open",
    title: tr("Hubble-spenningen", "The Hubble tension"),
    status: tr("Uløst. Kanskje en feil, kanskje ny fysikk.", "Unsolved. Perhaps an error, perhaps new physics."),
    text: tr("Hvor fort universet utvider seg i dag, H0, kan finnes på to måter. Fra bakgrunnsstrålingen og det tidlige universet, regnet fram med standardmodellen, blir det rundt 67–68 km/s per megaparsek. Målt direkte med avstandsstigen, cefeider og supernovaer, blir det 73. Forskjellen er langt større enn usikkerheten. Enten skjuler det seg en feil i en av målingene, eller så mangler noe i modellen, kanskje en mørk energi som virket tidlig. JWST-målinger av røde kjemper ligger midt imellom.",
      "How fast the universe expands today, H0, can be found in two ways. From the background radiation and the early universe, carried forward with the standard model, it comes out at about 67–68 km/s per megaparsec. Measured directly with the distance ladder, Cepheids and supernovae, it comes out at 73. The difference is far larger than the uncertainty. Either one of the measurements hides an error, or something is missing from the model, perhaps a dark energy that acted early. JWST measurements of red giants land in between."),
    note: tr("Streken er én standardavvik. Cyan: fra det tidlige universet. Oransje: målt i dag, i nabolaget vårt.", "The bar is one standard deviation. Cyan: from the early universe. Orange: measured today, in our neighbourhood."),
    draw(ctx, w, h, t) {
      const pad = { l: 14, r: 14, t: 44, b: 34 }, lo = 65, hi = 76;
      const X = (v) => pad.l + ((v - lo) / (hi - lo)) * (w - pad.l - pad.r);
      axes(ctx, w, h, pad, [66, 68, 70, 72, 74].map((v) => [v, X(v)]), [], "km/s/Mpc", "");
      const rowH = (h - pad.t - pad.b) / H0_MEASURED.length;
      H0_MEASURED.forEach((m, k) => {
        const y = pad.t + rowH * (k + 0.7), c = m.early ? "#22d3ee" : "#fb923c";
        const pulse = 1 + 0.25 * Math.sin(t * 2 + k);
        ctx.fillStyle = m.early ? "rgba(34,211,238,0.14)" : "rgba(251,146,60,0.14)";
        ctx.fillRect(X(m.value - m.err), y - 7, X(m.value + m.err) - X(m.value - m.err), 14);
        line(ctx, [[X(m.value - m.err), y], [X(m.value + m.err), y]], c, 2);
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(X(m.value), y, 4 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "11px Inter, system-ui, sans-serif";
        ctx.fillStyle = "#cbd5e1";
        ctx.textAlign = "left";
        ctx.fillText(`${tr(m.no, m.en)} · ${nf2.format(m.value)} ± ${nf2.format(m.err)}`, pad.l + 4, y - 13);
      });
    },
  },
  {
    id: "morkmaterie", kind: "computed", level: "solid",
    title: tr("Mørk materie, eller en annen tyngdekraft?", "Dark matter, or a different gravity?"),
    status: tr("Mørk materie er standardmodellen. MOND er et alternativ.", "Dark matter is the standard model. MOND is an alternative."),
    text: tr("Stjernene ytterst i galaksene går like fort rundt som de lenger inne. Med bare tyngdekraften fra det vi ser, skulle de gått saktere (grått). Vera Rubin målte det på 1970-tallet. Forklaring én: en usynlig sky av <b>mørk materie</b> rundt galaksen (cyan). Forklaring to: tyngdekraften virker annerledes ved svært små akselerasjoner, <b>MOND</b> (rosa). Begge gir flate kurver. Galaksehopene, gravitasjonslinsene og bakgrunnsstrålingen passer best med mørk materie, men ingen har funnet partikkelen.",
      "The stars at the edges of galaxies go round as fast as those further in. With only the gravity of what we see, they should go slower (grey). Vera Rubin measured it in the 1970s. Explanation one: an invisible cloud of <b>dark matter</b> round the galaxy (cyan). Explanation two: gravity works differently at very small accelerations, <b>MOND</b> (pink). Both give flat curves. The galaxy clusters, gravitational lenses and the background radiation fit dark matter best, but no one has found the particle."),
    note: tr("En galakse med 60 milliarder solmasser i stjerner og gass. MOND med a0 = 1,2 × 10⁻¹⁰ m/s². Mørk materie som en kule med flat fart ytterst. Kurvene er regnet ut, ikke målt.", "A galaxy with 60 billion solar masses in stars and gas. MOND with a0 = 1.2 × 10⁻¹⁰ m/s². Dark matter as a sphere with a flat speed far out. The curves are worked out, not measured."),
    draw(ctx, w, h, t) {
      const pad = { l: 38, r: 14, t: 22, b: 34 }, R = 40, V = 260;
      const X = (r) => pad.l + (r / R) * (w - pad.l - pad.r), Y = (v) => h - pad.b - (v / V) * (h - pad.t - pad.b);
      axes(ctx, w, h, pad, [0, 10, 20, 30, 40].map((v) => [v, X(v)]), [0, 100, 200].map((v) => [v, Y(v)]), tr("avstand fra sentrum, tusen lysår × 3,26", "distance from the centre, kpc"), "km/s");
      const rs = Array.from({ length: 160 }, (_, k) => 0.25 + (k / 159) * (R - 0.25));
      line(ctx, rs.map((r) => [X(r), Y(newton(r))]), "#94a3b8", 1.6, [5, 4]);
      line(ctx, rs.map((r) => [X(r), Y(dark(r))]), "#22d3ee", 2);
      line(ctx, rs.map((r) => [X(r), Y(mond(r))]), "#f472b6", 2);
      tag(ctx, X(R) - 2, Y(newton(R)) + 16, tr("Bare det vi ser", "Only what we see"), "#94a3b8", "right");
      tag(ctx, X(R) - 2, Y(dark(R)) + 16, tr("Med mørk materie", "With dark matter"), "#22d3ee", "right");
      tag(ctx, X(R) - 2, Y(mond(R)) - 8, "MOND", "#f472b6", "right");
      // A star going round, at the speed each curve gives
      const r = 5 + ((t * 3) % (R - 5));
      for (const [f, c] of [[newton, "#94a3b8"], [dark, "#22d3ee"], [mond, "#f472b6"]]) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(X(r), Y(f(r)), 3, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  },
  {
    id: "multivers", kind: "illustration", level: "speculative",
    title: tr("Multiverset", "The multiverse"),
    status: tr("Spekulativt. Følger av noen modeller, kan kanskje aldri testes.", "Speculative. Follows from some models, may never be testable."),
    text: tr("I mange modeller for inflasjonen, den voldsomme utvidelsen i universets første brøkdel av et sekund, slutter den aldri helt. Den stopper bare her og der, og hver slik boble blir et eget univers med sin egen Big Bang, kanskje med andre naturkonstanter. Vi lever inni én boble og kan aldri se de andre, med mindre to bobler har kollidert og satt merker i bakgrunnsstrålingen. Slike merker er lett etter, men ikke funnet.",
      "In many models of inflation, the violent expansion in the universe's first fraction of a second, it never quite ends. It only stops here and there, and each such bubble becomes a universe of its own with its own Big Bang, perhaps with other constants of nature. We live inside one bubble and can never see the others, unless two bubbles have collided and left marks in the background radiation. Such marks have been looked for, but not found."),
    note: tr("Bobler som oppstår og vokser i et rom som selv utvider seg. Fargene står for andre naturlover.", "Bubbles that appear and grow in a space that is itself expanding. The colours stand for other laws of nature."),
    setup(w, h) {
      this.bubbles = [];
    },
    draw(ctx, w, h, t, dt) {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.7);
      g.addColorStop(0, "rgba(99,102,241,0.10)");
      g.addColorStop(1, "rgba(2,4,10,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      if (rnd() < dt * 1.6) this.bubbles.push({ x: rnd() * w, y: rnd() * h, r: 0, k: Math.floor(rnd() * 1000) });
      this.bubbles = this.bubbles.filter((b) => b.r < w * 0.6);
      for (const b of this.bubbles) {
        b.r += dt * (8 + b.r * 0.35);
        // the space between them expands too
        b.x += (b.x - w / 2) * dt * 0.08;
        b.y += (b.y - h / 2) * dt * 0.08;
        const c = hue(b.k), a = Math.max(0, 1 - b.r / (w * 0.6));
        const fill = ctx.createRadialGradient(b.x, b.y, b.r * 0.2, b.x, b.y, b.r);
        fill.addColorStop(0, `rgba(255,255,255,${0.05 * a})`);
        fill.addColorStop(1, `rgba(255,255,255,0)`);
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.85 * a;
        ctx.strokeStyle = c;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      tag(ctx, 12, h - 12, tr("Hver boble: et eget univers", "Each bubble: a universe of its own"), "#cbd5e1");
    },
  },
  {
    id: "mangeverdener", kind: "illustration", level: "interpretation",
    title: tr("Mange verdener", "Many worlds"),
    status: tr("En tolkning av kvantemekanikken. Gir samme spådommer som de andre.", "An interpretation of quantum mechanics. Makes the same predictions as the others."),
    text: tr("Kvantemekanikken sier at en partikkel kan være i flere tilstander på en gang, til den blir målt. Hugh Everett foreslo i 1957 at målingen ikke velger én av dem: verden deler seg, og hvert utfall skjer i sin egen gren, med en kopi av den som målte. Tolkningen gir nøyaktig de samme spådommene som de andre, så forsøk kan ikke skille dem. Mange fysikere liker den fordi den ikke trenger et eget sammenbrudd av bølgefunksjonen.",
      "Quantum mechanics says a particle can be in several states at once, until it is measured. Hugh Everett proposed in 1957 that the measurement does not pick one of them: the world splits, and each outcome happens in its own branch, with a copy of whoever measured. The interpretation makes exactly the same predictions as the others, so experiments cannot tell them apart. Many physicists like it because it needs no separate collapse of the wave function."),
    note: tr("Hver deling er en måling med to mulige utfall. Etter ti målinger er det over tusen grener.", "Each split is a measurement with two possible outcomes. After ten measurements there are over a thousand branches."),
    draw(ctx, w, h, t) {
      const levels = 6, span = (t / 1.2) % (levels + 2), x0 = 24, dx = (w - 60) / levels;
      const grow = (lvl, y, spread, k) => {
        if (lvl >= Math.min(levels, span)) return;
        const part = Math.min(1, span - lvl);
        for (const s of [-1, 1]) {
          const y1 = y + s * spread, x1 = x0 + dx * lvl, x2 = x1 + dx * part, y2 = y + (y1 - y) * part;
          ctx.strokeStyle = hue(k * 2 + (s > 0)) ;
          ctx.globalAlpha = 0.85 - lvl * 0.08;
          ctx.lineWidth = Math.max(0.8, 2.4 - lvl * 0.25);
          ctx.beginPath();
          ctx.moveTo(x1, y);
          ctx.bezierCurveTo(x1 + dx * 0.5 * part, y, x2 - dx * 0.5 * part, y2, x2, y2);
          ctx.stroke();
          if (part >= 1) grow(lvl + 1, y1, spread / 2, k * 2 + (s > 0));
        }
        ctx.globalAlpha = 1;
      };
      grow(0, h / 2 + 8, h / 5, 1);
      ctx.fillStyle = "#f0fbff";
      ctx.beginPath();
      ctx.arc(x0, h / 2 + 8, 4, 0, Math.PI * 2);
      ctx.fill();
      tag(ctx, 12, h - 12, tr(`${Math.min(2 ** Math.floor(span), 2 ** levels)} grener`, `${Math.min(2 ** Math.floor(span), 2 ** levels)} branches`), "#cbd5e1");
    },
  },
  {
    id: "ormehull", kind: "computed", level: "speculative",
    title: tr("Ormehull", "Wormholes"),
    status: tr("Tillatt av likningene, aldri sett.", "Allowed by the equations, never seen."),
    text: tr("Einstein og Rosen fant i 1935 at likningene for et svart hull kan fortsettes til en bro over til et annet sted. Tegningen er rommets form rundt et svart hull, Flamms paraboloide, speilet: en trakt inn og en trakt ut. En slik bro klemmes igjen før noe rekker gjennom. For å holde den åpen trengs materie med negativ energi, og vi vet ikke om den finnes i store nok mengder.",
      "Einstein and Rosen found in 1935 that the equations for a black hole can be continued into a bridge to another place. The drawing is the shape of space round a black hole, Flamm's paraboloid, mirrored: one funnel in and one out. Such a bridge pinches off before anything gets through. Keeping it open needs matter with negative energy, and we do not know if it exists in large enough amounts."),
    note: tr("Formen er regnet ut (z = 2√(rs(r − rs))). At den kobles til et annet sted, er tenkt.", "The shape is worked out (z = 2√(rs(r − rs))). That it connects to another place is imagined."),
    draw(ctx, w, h, t) {
      const cx = w / 2, cy = h / 2, rot = t * 0.35, tilt = 0.42, scale = Math.min(w, h) / 11;
      const proj = (r, ang, z) => {
        const x = r * Math.cos(ang + rot), y = r * Math.sin(ang + rot);
        return [cx + x * scale, cy - z * scale * 0.55 + y * scale * tilt];
      };
      ctx.lineWidth = 1;
      for (const side of [1, -1]) {
        for (let r = 1; r <= 6; r += 0.5) {
          const z = side * flamm(r);
          ctx.strokeStyle = side > 0 ? "rgba(34,211,238,0.55)" : "rgba(167,139,250,0.55)";
          ctx.beginPath();
          for (let k = 0; k <= 48; k++) {
            const [x, y] = proj(r, (k / 48) * Math.PI * 2, z);
            k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.stroke();
        }
        for (let k = 0; k < 16; k++) {
          const ang = (k / 16) * Math.PI * 2;
          ctx.strokeStyle = side > 0 ? "rgba(34,211,238,0.35)" : "rgba(167,139,250,0.35)";
          ctx.beginPath();
          for (let r = 1; r <= 6.001; r += 0.25) {
            const [x, y] = proj(r, ang, side * flamm(r));
            r === 1 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
      tag(ctx, 12, 18, tr("Her", "Here"), "#22d3ee");
      tag(ctx, 12, h - 12, tr("Et annet sted", "Somewhere else"), "#a78bfa");
    },
  },
  {
    id: "dimensjoner", kind: "illustration", level: "speculative",
    title: tr("Skjulte dimensjoner", "Hidden dimensions"),
    status: tr("Krevd av strengteori, ikke funnet i forsøk.", "Required by string theory, not found in experiments."),
    text: tr("Strengteori, et forsøk på å forene tyngdekraften med kvantefysikken, trenger ti dimensjoner. De ekstra kan være kveilet så små at vi ikke merker dem. En hageslange ser ut som en linje på avstand, men en maur på den kan gå rundt. LHC har lett etter tegn til ekstra dimensjoner, som energi som forsvinner ut av dem, uten å finne noen.",
      "String theory, an attempt to unite gravity with quantum physics, needs ten dimensions. The extra ones may be curled up so small that we do not notice them. A garden hose looks like a line from far away, but an ant on it can walk round. The LHC has looked for signs of extra dimensions, such as energy vanishing into them, without finding any."),
    note: tr("Zoomer inn på en linje, og den viser seg å være et rør. Ekte ekstra dimensjoner kan være 10³⁵ ganger mindre enn et atom.", "Zooming in on a line, and it turns out to be a tube. Real extra dimensions may be 10³⁵ times smaller than an atom."),
    draw(ctx, w, h, t) {
      const phase = (Math.sin(t * 0.6) + 1) / 2, R = 2 + phase * 46, cy = h / 2;
      // the tube: ellipses along its length
      for (let x = -20; x < w + 20; x += 18 - phase * 6) {
        ctx.strokeStyle = `rgba(34,211,238,${0.12 + phase * 0.3})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(x, cy, R * 0.32, R, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      line(ctx, [[0, cy - R], [w, cy - R]], "#22d3ee", 1.6);
      line(ctx, [[0, cy + R], [w, cy + R]], "#22d3ee", 1.6);
      // the ant walks along and round
      const ax = (t * 40) % w, ang = t * 2.4;
      const ay = cy + Math.sin(ang) * R, front = Math.cos(ang) > 0;
      ctx.fillStyle = front ? "#fbbf24" : "rgba(251,191,36,0.4)";
      ctx.beginPath();
      ctx.arc(ax + Math.cos(ang) * R * 0.32, ay, 3.5, 0, Math.PI * 2);
      ctx.fill();
      tag(ctx, 12, h - 12, phase < 0.25 ? tr("Langt unna: en linje", "From far away: a line") : tr("Nær: et rør du kan gå rundt", "Close up: a tube you can walk round"), "#cbd5e1");
    },
  },
];

const LEVEL = {
  solid: tr("Godt underbygd", "Well supported"),
  open: tr("Uavklart", "Open question"),
  interpretation: tr("Tolkning", "Interpretation"),
  speculative: tr("Spekulativt", "Speculative"),
};

// ---------- the page ----------
const box = document.getElementById("cards");
box.innerHTML = CARDS.map((c) => `<article class="th-card" id="${c.id}">
  <div class="th-pic"><canvas></canvas><span class="th-badge ${c.kind}">${KIND[c.kind]}</span></div>
  <div class="th-body">
    <span class="th-level ${c.level}">${LEVEL[c.level]}</span>
    <h2>${c.title}</h2>
    <p class="th-status">${c.status}</p>
    <p>${c.text}</p>
    <p class="note">${c.note}</p>
  </div></article>`).join("");

const live = new Set();
const io = new IntersectionObserver((entries) => entries.forEach((e) => (e.isIntersecting ? live.add(e.target.id) : live.delete(e.target.id))), { rootMargin: "100px" });
const items = CARDS.map((c) => {
  const el = document.getElementById(c.id), canvas = el.querySelector("canvas");
  io.observe(el);
  return { c, canvas, ctx: canvas.getContext("2d"), w: 0, h: 0 };
});
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  for (const it of items) {
    const r = it.canvas.getBoundingClientRect();
    it.w = r.width;
    it.h = r.height;
    it.canvas.width = r.width * dpr;
    it.canvas.height = r.height * dpr;
    it.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    it.c.setup?.(it.w, it.h);
  }
}
addEventListener("resize", resize);
resize();
let last = performance.now();
function frame(now) {
  const t = now / 1000, dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  for (const it of items) {
    if (!live.has(it.c.id) && it.drawn) continue;
    it.ctx.clearRect(0, 0, it.w, it.h);
    it.c.draw(it.ctx, it.w, it.h, t, dt);
    it.drawn = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__theories = items; // for testing
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
