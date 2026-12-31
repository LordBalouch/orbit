/* ORBIT, theme: the distance ladder, the tab «The journey». A road out from the Earth to the
   background radiation in 3D, a fixed length for each power of ten. Each method on the ladder
   is a coloured lane along the road where it works, so you see where they overlap and hand over
   to each other, and real pictures of the landmarks stand beside the road. */

import * as THREE from "three";
import { EN, tr } from "../shared/language.ts";
import { PREFERS_STILL } from "../shared/environment.ts";
import type { Bilingual } from "../shared/pages.ts";
import { AU_KM, EARTH_RADIUS_KM, LIGHT_YEAR_KM, RUNGS } from "./ladder.ts";
import { RUNG_TEXT } from "./rung-text.ts";
import { shortLightYears } from "./format.ts";

const pick = (words: Bilingual) => words[EN ? 1 : 0];
/** The road runs from the Earth's radius to the background radiation. */
const LOG_FROM = Math.log10(EARTH_RADIUS_KM / LIGHT_YEAR_KM);
const LOG_TO = Math.log10(4.6e10);
const UNITS_PER_DECADE = 14;
/** Where along the road a distance (light years) is. */
const roadAt = (ly: number): number => (Math.log10(ly) - LOG_FROM) * UNITS_PER_DECADE;
const ROAD_END = roadAt(10 ** LOG_TO);
const LANE = 2.2;
const SECONDS_TO_TRAVEL = 45;

interface Landmark {
  ly: number;
  name: Bilingual;
  file: string;
}

const LANDMARKS: readonly Landmark[] = [
  {
    ly: EARTH_RADIUS_KM / LIGHT_YEAR_KM,
    name: ["Jorda", "The Earth"],
    file: "calendar/blue-marble.jpg",
  },
  { ly: 384400 / LIGHT_YEAR_KM, name: ["Månen", "The Moon"], file: "distances/laser.jpg" },
  {
    ly: (0.277 * AU_KM) / LIGHT_YEAR_KM,
    name: ["Venus, nærmest", "Venus, at its nearest"],
    file: "distances/venus-transit.jpg",
  },
  { ly: AU_KM / LIGHT_YEAR_KM, name: ["Sola", "The Sun"], file: "sun/hmi.jpg" },
  {
    ly: (165 * AU_KM) / LIGHT_YEAR_KM,
    name: ["Voyager 1", "Voyager 1"],
    file: "calendar/voyager.jpg",
  },
  { ly: 3000, name: ["Gaias stjerner", "Gaia's stars"], file: "distances/gaia.jpg" },
  { ly: 6500, name: ["RS Puppis", "RS Puppis"], file: "distances/rs-puppis.jpg" },
  { ly: 2.5e6, name: ["Andromeda", "Andromeda"], file: "calendar/andromeda.jpg" },
  { ly: 2.47e7, name: ["NGC 4258", "NGC 4258"], file: "distances/maser.jpg" },
  { ly: 5.5e7, name: ["SN 1994D", "SN 1994D"], file: "distances/sn-1994d.jpg" },
  { ly: 2.9e8, name: ["Stephans kvintett", "Stephan's Quintet"], file: "calendar/quintet.jpg" },
  { ly: 5.1e9, name: ["Linsen HE0435-1223", "The lens HE0435-1223"], file: "distances/lens.jpg" },
  { ly: 3.2e10, name: ["Webbs dype felt", "Webb's deep field"], file: "calendar/dark.jpg" },
  { ly: 4.6e10, name: ["Bakgrunnsstrålingen", "The background radiation"], file: "cosmos/cmb.jpg" },
];

/** A sprite with text, drawn on a canvas. */
function label(text: string, color: string, size = 1): THREE.Sprite {
  const canvas = document.createElement("canvas");
  const g = canvas.getContext("2d") as CanvasRenderingContext2D;
  const font = "600 44px Inter, system-ui, sans-serif";
  g.font = font;
  canvas.width = Math.ceil(g.measureText(text).width) + 24;
  canvas.height = 64;
  g.font = font;
  g.fillStyle = color;
  g.textBaseline = "middle";
  g.fillText(text, 12, 34);
  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  sprite.scale.set((canvas.width / 64) * size, size, 1);
  return sprite;
}

interface Journey {
  show: () => void;
  hide: () => void;
}

export function setupJourney(): Journey {
  const canvas = document.querySelector<HTMLCanvasElement>("#journey");
  const slider = document.querySelector<HTMLInputElement>("#journey-at");
  const play = document.querySelector<HTMLButtonElement>("#journey-play");
  const where = document.querySelector<HTMLElement>("#journey-where");
  const methods = document.querySelector<HTMLElement>("#journey-methods");
  if (!canvas || !slider || !play || !where || !methods) return { show() {}, hide() {} };
  const whereOut: HTMLElement = where;
  const methodList: HTMLElement = methods;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#02040b");
  scene.fog = new THREE.Fog("#02040b", 40, 150);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);

  // Stars all around, the same each time.
  const stars = new Float32Array(3000 * 3);
  let seed = 11;
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let k = 0; k < 3000; k++) {
    stars[k * 3] = (random() - 0.5) * 300;
    stars[k * 3 + 1] = (random() - 0.3) * 160;
    stars[k * 3 + 2] = random() * (ROAD_END + 120) - 60;
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute("position", new THREE.BufferAttribute(stars, 3));
  scene.add(
    new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xcbd5e1, size: 0.35 })),
  );

  // The road: a faint strip, with a tick and a number at each power of ten.
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(RUNGS.length * LANE + 4, ROAD_END + 20),
    new THREE.MeshBasicMaterial({ color: 0x0f172a }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -0.02, ROAD_END / 2);
  scene.add(road);
  const left = -((RUNGS.length - 1) * LANE) / 2;
  for (let decade = Math.ceil(LOG_FROM); decade <= LOG_TO; decade++) {
    const z = roadAt(10 ** decade);
    const tick = new THREE.Mesh(
      new THREE.PlaneGeometry(RUNGS.length * LANE + 4, 0.06),
      new THREE.MeshBasicMaterial({ color: 0x334155 }),
    );
    tick.rotation.x = -Math.PI / 2;
    tick.position.set(0, 0.01, z);
    scene.add(tick);
    const text = label(shortLightYears(10 ** decade), "#64748b", 0.9);
    text.position.set(left - LANE - 0.8, 0.3, z);
    scene.add(text);
  }

  // The methods: one lane each, lit where they work.
  RUNGS.forEach((rung, k) => {
    const from = roadAt(rung.near);
    const to = roadAt(rung.far);
    const lane = new THREE.Mesh(
      new THREE.PlaneGeometry(LANE * 0.7, to - from),
      new THREE.MeshBasicMaterial({ color: rung.color, transparent: true, opacity: 0.75 }),
    );
    lane.rotation.x = -Math.PI / 2;
    lane.position.set(left + k * LANE, 0.02 + k * 0.001, (from + to) / 2);
    scene.add(lane);
    const name = label(`${k + 1} ${pick(RUNG_TEXT[rung.key].short)}`, rung.color, 0.8);
    name.position.set(left + k * LANE, 0.9 + (k % 2) * 1.2, from + 0.5);
    scene.add(name);
  });

  // The landmarks: real pictures beside the road, turned a little toward it.
  const loader = new THREE.TextureLoader();
  LANDMARKS.forEach((mark, k) => {
    const side = k % 2 ? 1 : -1;
    const z = roadAt(mark.ly);
    const x = side * (RUNGS.length * LANE * 0.5 + 6);
    const picture = new THREE.Mesh(
      new THREE.PlaneGeometry(7, 4.6),
      new THREE.MeshBasicMaterial({ color: 0x1e293b }),
    );
    loader.load(new URL(`img/${mark.file}`, document.baseURI).href, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      picture.material = new THREE.MeshBasicMaterial({ map: texture });
    });
    picture.position.set(x, 3.4, z);
    picture.rotation.y = Math.PI + side * 0.5;
    scene.add(picture);
    const name = label(pick(mark.name), "#e2e8f0", 0.9);
    name.position.set(x, 0.6, z);
    scene.add(name);
  });

  /** Where we are, 0 at the Earth and 1 at the background radiation. */
  let at = 0;
  let running = false;
  let playing = false;
  let last = 0;

  function resize(): void {
    const box = canvas!.getBoundingClientRect();
    renderer.setSize(box.width, box.height, false);
    camera.aspect = box.width / Math.max(1, box.height);
    camera.updateProjectionMatrix();
  }

  function describe(): void {
    const ly = 10 ** (LOG_FROM + at * (LOG_TO - LOG_FROM));
    whereOut.textContent = shortLightYears(ly);
    const here = RUNGS.filter((r) => ly >= r.near && ly <= r.far);
    methodList.innerHTML = here.length
      ? here
          .map(
            (r) => `<li><i style="background:${r.color}"></i>${pick(RUNG_TEXT[r.key].name)}</li>`,
          )
          .join("")
      : `<li class="muted">${tr("Ingen trinn her: ingen stjerner er så nær", "No rung here: no star is this close")}</li>`;
    slider!.value = String(Math.round(at * 1000));
  }

  function frame(now: number): void {
    if (!running) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (playing) {
      at = Math.min(1, at + dt / SECONDS_TO_TRAVEL);
      if (at >= 1) setPlaying(false);
      describe();
    }
    const z = at * ROAD_END;
    camera.position.set(0, 5.5, z - 16);
    camera.lookAt(0, 1.2, z + 14);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  function setPlaying(on: boolean): void {
    playing = on;
    play!.setAttribute("aria-pressed", String(on));
    play!.textContent = on ? tr("❚❚ Stopp", "❚❚ Stop") : tr("▶ Reis ut", "▶ Travel out");
  }

  slider.addEventListener("input", () => {
    setPlaying(false);
    at = Number(slider.value) / 1000;
    describe();
  });
  play.addEventListener("click", () => {
    if (!playing && at >= 1) at = 0;
    setPlaying(!playing);
  });
  addEventListener("resize", () => {
    if (running) resize();
  });

  return {
    show() {
      running = true;
      resize();
      describe();
      setPlaying(playing);
      last = performance.now();
      requestAnimationFrame(frame);
      if (!PREFERS_STILL && at === 0) setPlaying(true);
    },
    hide() {
      running = false;
      setPlaying(false);
    },
  };
}
