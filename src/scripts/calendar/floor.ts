/* ORBIT, theme: the cosmic calendar. The year as a floor to walk on, as in the TV series Cosmos:
   the painted months laid out in 3D, a metre for each day, with a person standing at the end of
   31 December for scale. A day with events has a beam of light, taller the more happened that
   day, so the last day is a tower. «Walk through the year» goes month by month and ends at eye
   level beside the person, looking at the tower. */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { tr } from "../shared/language.ts";
import { SPAN, YEAR_SECONDS, calendarDate, type EventKind } from "./timeline.ts";
import { momentOf } from "./sheets.ts";
import { eraAt } from "./eras.ts";
import { KINDS, MONTHS, dayText, shortAgo, sig, yearsText } from "./words.ts";
import { escapeHtml } from "../shared/explorer.ts";
import { MARGIN, ageOfDay, eventsByDay, paintPoster } from "./poster.ts";
import { unfoldLastDay } from "./unfold.ts";
import { loadPictures } from "./month-pictures.ts";
import { setupWalker } from "./walker.ts";
import { sizeNote } from "../shared/sound.ts";
import {
  FLOOR_DEPTH,
  FLOOR_WIDTH,
  dayAt,
  dayOfMoment,
  dayPlace,
  floorMetres,
  monthMiddle,
  monthOfDay,
} from "./floor-layout.ts";

interface FloorEvent {
  key: string;
  kind: EventKind;
  age: number;
  name: string;
}

interface FloorHooks {
  /** Show an event on the card. */
  pick: (index: number) => void;
}

export interface Floor {
  /** Show or hide the floor; it only draws while shown. */
  show: (on: boolean) => void;
  /** Mark an event, and go to its day unless told to stay. */
  focus: (index: number, go?: boolean) => void;
  /** Back to the whole year, and out of walking yourself. */
  overview: () => void;
  /** Whether you are walking on the floor yourself; the keys are then the floor's. */
  walkingSelf: () => boolean;
}

const PX = 112; // texture pixels per metre
const PERSON = 1.8;
/** Slots from here on are days of the next year. */
const NEXT = 1000;
/** How far to the right the next year's floor lies. */
const NEXT_X = FLOOR_WIDTH + 2 * MARGIN + 4;

/** The middle of a slot's square, on this year's floor or the next. */
const placeOf = (slot: number) => {
  const p = dayPlace(slot % NEXT);
  return slot >= NEXT ? { x: p.x + NEXT_X, z: p.z } : p;
};
/** The slot at a place on either floor, or -1. */
const slotAt = (x: number, z: number): number => {
  const day = dayAt(x, z);
  if (day >= 0) return day;
  const later = dayAt(x - NEXT_X, z);
  return later >= 0 ? NEXT + later : -1;
};
const ageOfSlot = (slot: number) => ageOfDay(slot % NEXT, slot >= NEXT);
/** A slot's date and how long ago, or until, it is. */
const dateOf = (slot: number) =>
  slot >= NEXT
    ? tr(
        `${dayText(calendarDate(SPAN + ageOfSlot(slot)))} neste år`,
        `${dayText(calendarDate(SPAN + ageOfSlot(slot)))} next year`,
      )
    : dayText(calendarDate(ageOfSlot(slot)));
const agoOf = (slot: number) => {
  const age = ageOfSlot(slot);
  return age >= 0 ? tr(`for ${shortAgo(age)} siden`, `${shortAgo(age)} ago`) : shortAgo(age);
};

/** A plain figure of a person, 1.8 m tall, facing +x. */
function person(): THREE.Group {
  const body = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 });
  const group = new THREE.Group();
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.72, 4, 10), body);
    leg.position.set(0, 0.44, side * 0.1);
    group.add(leg);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.55, 4, 10), body);
    arm.position.set(0, 1.12, side * 0.25);
    arm.rotation.x = side * 0.08;
    group.add(arm);
  }
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.45, 4, 12), body);
  chest.position.y = 1.18;
  chest.scale.set(0.75, 1, 1);
  group.add(chest);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), body);
  head.position.y = PERSON - 0.12;
  group.add(head);
  return group;
}

function starfield(): THREE.Points {
  const positions: number[] = [];
  let s = 99;
  const random = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let k = 0; k < 2500; k++) {
    const u = random() * 2 - 1;
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(1 - u * u) * 150;
    positions.push(r * Math.cos(a), u * 150, r * Math.sin(a));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ color: 0xcbd5e1, size: 1.4, sizeAttenuation: false }),
  );
}

interface Shot {
  at: THREE.Vector3;
  from: THREE.Vector3;
  ms: number;
  hold: number;
  /** Done when the shot starts. */
  arrive?: () => void;
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export function setupFloor(
  canvas: HTMLCanvasElement,
  ui: HTMLElement,
  events: readonly FloorEvent[],
  { pick }: FloorHooks,
): Floor {
  // ---- the events by day: a slot is a day of this year, or NEXT + a day of the next ----
  const byDay = new Map([
    ...eventsByDay(events),
    ...[...eventsByDay(events, true)].map(([day, list]): [number, number[]] => [NEXT + day, list]),
  ]);
  const dayOfEvent = events.map((e) =>
    e.age >= 0 ? dayOfMoment(momentOf(e.age)) : NEXT + dayOfMoment(momentOf(e.age) - YEAR_SECONDS),
  );

  // ---- the scene ----
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02040a);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 400);
  scene.add(starfield());
  scene.add(new THREE.HemisphereLight(0xdbe7ff, 0x1a1a28, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-4, 8, 6);
  scene.add(sun);

  const width = FLOOR_WIDTH + MARGIN * 2;
  const depth = FLOOR_DEPTH + MARGIN * 2;
  const paper = document.createElement("canvas");
  paper.width = Math.round(width * PX);
  paper.height = Math.round(depth * PX);
  const texture = new THREE.CanvasTexture(paper);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  // Next year, dark, to the right of this one.
  const nextPaper = document.createElement("canvas");
  nextPaper.width = paper.width;
  nextPaper.height = paper.height;
  const nextTexture = new THREE.CanvasTexture(nextPaper);
  nextTexture.colorSpace = THREE.SRGBColorSpace;
  nextTexture.anisotropy = texture.anisotropy;
  const paint = () => {
    const g = paper.getContext("2d");
    if (g) paintPoster(g, PX, 0, events);
    texture.needsUpdate = true;
    const n = nextPaper.getContext("2d");
    if (n) paintPoster(n, PX, 0, events, true);
    nextTexture.needsUpdate = true;
  };
  paint();
  // The names are drawn again once the page's fonts are in.
  void document.fonts?.ready.then(paint);
  // And the pictures once they are in.
  void loadPictures().then(paint);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: texture }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const nextFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: nextTexture }),
  );
  nextFloor.rotation.x = -Math.PI / 2;
  nextFloor.position.x = NEXT_X;
  scene.add(nextFloor);

  // ---- the beams ----
  const beams = new Map<number, { group: THREE.Group; height: number; glow: THREE.Mesh }>();
  for (const [day, list] of byDay) {
    const colour = new THREE.Color(KINDS[events[list[list.length - 1]].kind].color);
    const height = 0.5 + 0.55 * Math.sqrt(list.length);
    const group = new THREE.Group();
    const p = placeOf(day);
    group.position.set(p.x, 0, p.z);
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, height, 8),
      new THREE.MeshBasicMaterial({ color: colour }),
    );
    core.position.y = height / 2;
    const glow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, height, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: colour,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    glow.position.y = height / 2;
    glow.userData.day = day;
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 14, 10),
      new THREE.MeshBasicMaterial({ color: colour }),
    );
    cap.position.y = height;
    group.add(core, glow, cap);
    scene.add(group);
    beams.set(day, { group, height, glow });
  }
  const glows = [...beams.values()].map((b) => b.glow);

  const last = dayPlace(364);
  const figure = person();
  figure.position.set(last.x - 0.62, 0, last.z + 0.15);
  scene.add(figure);

  // ---- the camera ----
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.screenSpacePanning = false;
  controls.maxPolarAngle = 1.48;
  controls.minDistance = 1.2;
  controls.maxDistance = 70;
  const OVERVIEW: Shot = {
    at: new THREE.Vector3(0, 0, 1.5),
    from: new THREE.Vector3(0, 30, 24),
    ms: 1400,
    hold: 0,
  };
  camera.position.copy(OVERVIEW.from);
  controls.target.copy(OVERVIEW.at);

  const NEXT_OVERVIEW: Shot = {
    ...OVERVIEW,
    at: OVERVIEW.at.clone().setX(NEXT_X),
    from: OVERVIEW.from.clone().setX(NEXT_X),
  };
  const shotOfDay = (day: number): Shot => {
    const p = placeOf(day);
    const top = beams.get(day)?.height ?? 0;
    return {
      at: new THREE.Vector3(p.x, top * 0.5, p.z),
      from: new THREE.Vector3(p.x + 1.6, 3.6 + top * 0.6, p.z + 5.2),
      ms: 1300,
      hold: 0,
    };
  };
  const FINALE: Shot = {
    at: new THREE.Vector3(last.x - 0.2, 2.3, last.z - 0.3),
    from: new THREE.Vector3(last.x + 3, 2.6, last.z + 7),
    ms: 2600,
    hold: 0,
  };

  let queue: Shot[] = [];
  let flight: { shot: Shot; fromPos: THREE.Vector3; fromAt: THREE.Vector3; start: number } | null =
    null;
  const fly = (shots: Shot[]) => {
    queue = shots;
    next();
  };
  function next(): void {
    const shot = queue.shift();
    if (!shot) {
      flight = null;
      setWalking(false);
      return;
    }
    shot.arrive?.();
    flight = {
      shot,
      fromPos: camera.position.clone(),
      fromAt: controls.target.clone(),
      start: performance.now(),
    };
  }
  const stopFlying = () => {
    queue = [];
    flight = null;
    setWalking(false);
  };
  controls.addEventListener("start", stopFlying);

  // ---- what is shown on top: the bar, and tags on the floor ----
  ui.innerHTML = `<div class="hud sz-bar cal-floor-bar">
      <button type="button" class="btn primary" data-floor="walk">${tr("▶ Gå gjennom året", "▶ Walk through the year")}</button>
      <button type="button" class="btn" data-floor="overview">${tr("Hele året", "The whole year")}</button>
      <button type="button" class="btn" data-floor="last">${tr("31. desember", "31 December")}</button>
      <button type="button" class="btn" data-floor="unfold">${tr("⤵ Åpne 31. desember", "⤵ Open 31 December")}</button>
      <button type="button" class="btn" data-floor="next">${tr("Neste år →", "Next year →")}</button>
      <button type="button" class="btn" data-floor="self">${tr("🚶 Gå selv", "🚶 Walk yourself")}</button>
      <span class="cal-floor-note">${scaleText()}</span>
    </div>
    <div class="cal-floor-tag" data-tag="focus" hidden></div>
    <div class="cal-floor-tag hover" data-tag="hover" hidden></div>`;
  const walkButton = ui.querySelector<HTMLElement>("[data-floor=walk]");
  const selfButton = ui.querySelector<HTMLElement>("[data-floor=self]");
  const note = ui.querySelector<HTMLElement>(".cal-floor-note");
  const focusTag = ui.querySelector<HTMLElement>("[data-tag=focus]");
  const hoverTag = ui.querySelector<HTMLElement>("[data-tag=hover]");
  let walking = false;
  function setWalking(on: boolean): void {
    walking = on;
    if (walkButton)
      walkButton.textContent = on
        ? tr("❚❚ Stopp", "❚❚ Stop")
        : tr("▶ Gå gjennom året", "▶ Walk through the year");
  }

  function walk(): void {
    if (walking) {
      stopFlying();
      return;
    }
    const months: Shot[] = MONTHS.map((_, month) => {
      const middle = monthMiddle(month);
      const inMonth = events.flatMap((_e, i) =>
        dayOfEvent[i] < 364 && monthOfDay(dayOfEvent[i]) === month ? [i] : [],
      );
      return {
        at: new THREE.Vector3(middle.x, 0, middle.z),
        from: new THREE.Vector3(middle.x, 9, middle.z + 9),
        ms: 1500,
        hold: 1100,
        arrive: () => {
          if (inMonth.length) mark(inMonth[inMonth.length - 1], true);
        },
      };
    });
    const lastDay = byDay.get(364) ?? [];
    fly([
      ...months,
      {
        ...FINALE,
        hold: 400,
        arrive: () => {
          if (lastDay.length) mark(lastDay[lastDay.length - 1], true);
        },
      },
    ]);
    setWalking(true);
  }

  // ---- the last day, unfolded in front of the floor, made the first time it is opened ----
  let unfolded: ReturnType<typeof unfoldLastDay> | null = null;
  /** On the unfolded sheets the tags of the floor are hidden. */
  let onSheets = false;
  let reach = FLOOR_DEPTH / 2 + 2;
  function unfold(): void {
    stopFlying();
    if (!unfolded) {
      unfolded = unfoldLastDay(events, FLOOR_DEPTH / 2 + MARGIN + 2);
      scene.add(unfolded.group);
      const end = unfolded.sheets[unfolded.sheets.length - 1];
      reach = end.middle.z + end.depth / 2 + 2;
    }
    unfolded.group.visible = true;
    onSheets = true;
    fly([
      { ...FINALE, hold: 300 },
      ...unfolded.sheets.map((sheet): Shot => ({
        at: sheet.middle.clone(),
        from: sheet.middle
          .clone()
          .add(
            new THREE.Vector3(0, Math.max(sheet.width, sheet.depth) * 0.9, sheet.depth * 0.8 + 2),
          ),
        ms: 1800,
        hold: 2000,
        arrive: () => {
          if (sheet.latest >= 0) mark(sheet.latest, true);
        },
      })),
    ]);
    setWalking(true);
  }

  // ---- walking on the floor yourself ----
  let standing = -2;
  const walker = setupWalker(
    camera,
    canvas,
    () => ({
      left: -FLOOR_WIDTH / 2 - MARGIN,
      right: NEXT_X + FLOOR_WIDTH / 2 + MARGIN,
      far: -FLOOR_DEPTH / 2 - MARGIN,
      near: Math.max(FLOOR_DEPTH / 2 + MARGIN, reach - 2),
    }),
    (x, z, metres) => {
      const day = slotAt(x, z);
      const years = metres / floorMetres(1);
      const steps = Math.floor(metres / 0.75);
      const walked = tr(
        `${steps} skritt: ${yearsText(years)}`,
        `${steps} ${steps === 1 ? "step" : "steps"}: ${yearsText(years)}`,
      );
      if (note)
        note.textContent =
          day >= 0
            ? tr(
                `Du står på ${dateOf(day)}, ${agoOf(day)}. Du har gått ${walked}.`,
                `You are standing on ${dateOf(day)}, ${agoOf(day)}. You have walked ${walked}.`,
              )
            : tr(`Du har gått ${walked}.`, `You have walked ${walked}.`);
      if (day === standing) return;
      standing = day;
      if (day < 0) return;
      // A note for each new day, higher the nearer to today, and its latest event on the card.
      sizeNote(1 - (day % NEXT) / 364);
      const list = byDay.get(day);
      if (list) mark(list[list.length - 1], true);
    },
  );
  function walkSelf(on: boolean): void {
    if (on === walker.active()) return;
    if (on) {
      stopFlying();
      onSheets = false;
      controls.enabled = false;
      const first = dayPlace(0);
      walker.start(first.x - 1.2, first.z, Math.PI / 2);
      canvas.focus();
    } else {
      const ahead = walker.stop();
      controls.enabled = true;
      controls.target.set(ahead.x, 0, ahead.z);
      if (note) note.textContent = scaleText();
      standing = -2;
    }
    if (selfButton)
      selfButton.textContent = on
        ? tr("✕ Slutt å gå", "✕ Stop walking")
        : tr("🚶 Gå selv", "🚶 Walk yourself");
    selfButton?.setAttribute("aria-pressed", String(on));
  }

  ui.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-floor]");
    if (!button) return;
    const act = button.dataset.floor;
    if (act === "self") {
      walkSelf(!walker.active());
      return;
    }
    walkSelf(false);
    if (act !== "unfold") onSheets = false;
    if (act === "unfold") unfold();
    else if (act === "walk") walk();
    else if (act === "overview" || act === "next") {
      stopFlying();
      fly([act === "next" ? NEXT_OVERVIEW : OVERVIEW]);
    } else if (act === "last") {
      stopFlying();
      const lastDay = byDay.get(364) ?? [];
      if (lastDay.length) mark(lastDay[lastDay.length - 1], true);
      fly([FINALE]);
    }
  });

  // ---- the event in focus ----
  let focused = -1;
  function mark(index: number, tell: boolean): void {
    focused = index;
    const event = events[index];
    if (focusTag && event) {
      focusTag.innerHTML = `<b>${escapeHtml(event.name)}</b><span>${dateOf(dayOfEvent[index])}</span>`;
      focusTag.style.setProperty("--kind", KINDS[event.kind].color);
    }
    for (const [day, beam] of beams)
      beam.group.scale.setScalar(event && day === dayOfEvent[index] ? 1.25 : 1);
    if (tell) pick(index);
  }

  // ---- pointing at the floor ----
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function dayUnder(clientX: number, clientY: number): number {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    const beam = raycaster.intersectObjects(glows)[0];
    if (beam) return beam.object.userData.day as number;
    const hit = raycaster.ray.intersectPlane(ground, new THREE.Vector3());
    return hit ? slotAt(hit.x, hit.z) : -1;
  }
  let hovered = -1;
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || e.buttons || walker.active()) return;
    hovered = dayUnder(e.clientX, e.clientY);
    canvas.classList.toggle("over-thing", byDay.has(hovered));
    if (!hoverTag) return;
    hoverTag.hidden = hovered < 0;
    if (hovered < 0) return;
    const age = ageOfSlot(hovered);
    const count = byDay.get(hovered)?.length ?? 0;
    const what = count
      ? tr(
          ` · ${count} ${count === 1 ? "hendelse" : "hendelser"}`,
          ` · ${count} ${count === 1 ? "event" : "events"}`,
        )
      : "";
    hoverTag.innerHTML = `<b>${dateOf(hovered)}</b><span>${agoOf(hovered)} · ${escapeHtml(eraAt(momentOf(age)).name)}${what}</span>`;
    hoverTag.style.left = `${e.clientX + 14}px`;
    hoverTag.style.top = `${e.clientY + 14}px`;
  });
  canvas.addEventListener("pointerleave", () => {
    if (hoverTag) hoverTag.hidden = true;
  });
  let down: { x: number; y: number } | null = null;
  canvas.addEventListener("pointerdown", (e) => {
    down = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!down || walker.active() || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    down = null;
    const day = dayUnder(e.clientX, e.clientY);
    if (day < 0) return;
    stopFlying();
    onSheets = false;
    const list = byDay.get(day);
    if (list) mark(list[list.length - 1], true);
    fly([shotOfDay(day)]);
  });

  // ---- drawing ----
  let shown = false;
  let size = { w: 0, h: 0, left: 0 };
  const where = new THREE.Vector3();
  let lastFrame = performance.now();
  function resize(): void {
    const w = innerWidth;
    const h = innerHeight;
    // The card covers the left of the screen: the middle of the picture is moved right.
    const left = w > 900 ? 380 : 0;
    if (w === size.w && h === size.h) return;
    size = { w, h, left };
    renderer.setSize(w, h, false);
    camera.aspect = (w + left) / h;
    camera.setViewOffset(w + left, h, 0, 0, w, h);
    camera.updateProjectionMatrix();
  }
  function frame(now: number): void {
    if (!shown) return;
    resize();
    const dt = Math.min(0.25, (now - lastFrame) / 1000);
    lastFrame = now;
    if (walker.active()) walker.step(dt);
    else if (flight) {
      const { shot, fromPos, fromAt, start } = flight;
      const t = ease(Math.min(1, (now - start) / shot.ms));
      camera.position.lerpVectors(fromPos, shot.from, t);
      controls.target.lerpVectors(fromAt, shot.at, t);
      if (now - start >= shot.ms + shot.hold) next();
    }
    const half = { x: FLOOR_WIDTH / 2 + 2, z: FLOOR_DEPTH / 2 + 2 };
    controls.target.x = Math.max(-half.x, Math.min(NEXT_X + half.x, controls.target.x));
    controls.target.z = Math.max(-half.z, Math.min(reach, controls.target.z));
    controls.target.y = Math.max(0, Math.min(4, controls.target.y));
    if (!walker.active()) controls.update();
    const pulse = 0.85 + Math.sin(now / 300) * 0.15;
    for (const [day, beam] of beams)
      (beam.glow.material as THREE.MeshBasicMaterial).opacity =
        focused >= 0 && day === dayOfEvent[focused] ? 0.45 * pulse : 0.2;
    renderer.render(scene, camera);
    // The tag of the event in focus sits on top of its beam.
    if (focusTag) focusTag.hidden = focused < 0 || onSheets;
    if (focusTag && focused >= 0 && !onSheets) {
      const day = dayOfEvent[focused];
      const p = placeOf(day);
      where.set(p.x, (beams.get(day)?.height ?? 0) * 1.25 + 0.2, p.z).project(camera);
      const visible = where.z < 1 && Math.abs(where.x) < 1.1 && Math.abs(where.y) < 1.1;
      focusTag.hidden = !visible;
      focusTag.style.left = `${((where.x + 1) / 2) * size.w}px`;
      focusTag.style.top = `${((1 - where.y) / 2) * size.h}px`;
    }
    requestAnimationFrame(frame);
  }

  return {
    show(on) {
      if (on === shown) return;
      shown = on;
      canvas.hidden = !on;
      ui.hidden = !on;
      if (on) {
        lastFrame = performance.now();
        requestAnimationFrame(frame);
      } else {
        stopFlying();
        walkSelf(false);
      }
    },
    focus(index, go = true) {
      if (index === focused || index < 0 || index >= events.length) return;
      mark(index, false);
      if (go && !walking) {
        onSheets = false;
        fly([shotOfDay(dayOfEvent[index])]);
      }
    },
    walkingSelf: () => walker.active(),
    overview() {
      walkSelf(false);
      stopFlying();
      onSheets = false;
      fly([OVERVIEW]);
    },
  };
}

/** How big the year is as a floor, at a metre a day. */
function scaleText(): string {
  const step = sig.format(0.75 / floorMetres(1) / 1e6);
  const writing = sig.format(floorMetres(5000) * 1000);
  return tr(
    `Hver dag er én meter, og personen er 1,8 m. Ett skritt er ${step} millioner år. All skrevet historie er de siste ${writing} millimeterne av gulvet.`,
    `Each day is a metre, and the person is 1.8 m tall. One step is ${step} million years. All of written history is the last ${writing} millimetres of the floor.`,
  );
}
