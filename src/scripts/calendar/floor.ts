/* ORBIT, theme: the cosmic calendar. The year as a floor to walk on, as in the TV series Cosmos:
   the painted months laid out in 3D, a metre for each day, with a person standing at the end of
   31 December for scale. A day with events has a beam of light, taller the more happened that
   day, so the last day is a tower. «Walk through the year» goes month by month and ends at eye
   level beside the person, looking at the tower. */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { tr } from "../shared/language.ts";
import { YEARS_PER_SECOND, YEAR_SECONDS, calendarDate, type EventKind } from "./timeline.ts";
import { momentOf, todayCell } from "./sheets.ts";
import { eraAt } from "./eras.ts";
import { KINDS, MONTHS, dayText, shortAgo, sig } from "./words.ts";
import { escapeHtml } from "../shared/explorer.ts";
import { paintMonth } from "./month-art.ts";
import { iconPath } from "./icons.ts";
import {
  FLOOR_DEPTH,
  FLOOR_WIDTH,
  HEADER,
  MONTH_WIDTH,
  dayAt,
  dayOfMoment,
  dayPlace,
  firstDay,
  floorMetres,
  monthCorner,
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
  /** Back to the whole year. */
  overview: () => void;
}

const DAY = 86400;
const MARGIN = 0.6; // metres of dark floor around the months
const PX = 112; // texture pixels per metre
const PERSON = 1.8;
const SANS = "Inter, system-ui, sans-serif";

/** The age in years of the middle of a day of the year. */
const ageOfDay = (day: number) => (YEAR_SECONDS - (day + 0.5) * DAY) * YEARS_PER_SECOND;

/** Cut a text to a width, with an ellipsis. */
function fit(g: CanvasRenderingContext2D, text: string, width: number): string {
  if (g.measureText(text).width <= width) return text;
  let cut = text;
  while (cut.length > 1 && g.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1);
  return `${cut}…`;
}

/** Metres on the floor as pixels in its texture. */
const m = (metres: number) => metres * PX;

/** The poster, as a texture: the paintings, lines, names, and events written in the days. */
function paintFloor(
  canvas: HTMLCanvasElement,
  byDay: ReadonlyMap<number, number[]>,
  events: readonly FloorEvent[],
): void {
  const g = canvas.getContext("2d");
  if (!g) return;
  const left = -FLOOR_WIDTH / 2 - MARGIN;
  const top = -FLOOR_DEPTH / 2 - MARGIN;
  const x = (metres: number) => m(metres - left);
  const z = (metres: number) => m(metres - top);
  g.fillStyle = "#03060c";
  g.fillRect(0, 0, canvas.width, canvas.height);
  const today = todayCell();
  const todayDay = firstDay(today.month) + today.day - 1;
  for (let month = 0; month < 12; month++) {
    const c = monthCorner(month);
    const [mx, mz, mw, md] = [x(c.x), z(c.z), m(MONTH_WIDTH), m(HEADER + 6)];
    paintMonth(g, month, mx, mz, mw, md);
    g.fillStyle = "rgba(2,6,14,0.3)";
    g.fillRect(mx, mz, mw, md);
    g.shadowColor = "rgba(0,0,0,0.9)";
    g.shadowBlur = m(0.05);
    g.fillStyle = "#fff";
    g.textBaseline = "alphabetic";
    g.font = `300 ${m(0.8)}px ${SANS}`;
    g.fillText(MONTHS[month].toUpperCase(), mx + m(0.2), mz + m(0.92));
    g.font = `${m(0.2)}px JetBrains Mono, ui-monospace, monospace`;
    g.textAlign = "right";
    g.fillStyle = "rgba(255,255,255,0.8)";
    g.fillText(shortAgo(ageOfDay(firstDay(month))), mx + mw - m(0.15), mz + m(0.4));
    g.textAlign = "left";
    // The lines between the days.
    g.shadowBlur = 0;
    g.strokeStyle = "rgba(255,255,255,0.3)";
    g.lineWidth = 2;
    g.beginPath();
    for (let k = 0; k <= 7; k++) {
      g.moveTo(mx + m(k), mz + m(HEADER));
      g.lineTo(mx + m(k), mz + md);
    }
    for (let k = 0; k <= 6; k++) {
      g.moveTo(mx, mz + m(HEADER + k));
      g.lineTo(mx + mw, mz + m(HEADER + k));
    }
    g.stroke();
    g.shadowBlur = m(0.05);
    const days = month === 11 ? 31 : firstDay(month + 1) - firstDay(month);
    for (let d = 0; d < days; d++) {
      const day = firstDay(month) + d;
      const p = dayPlace(day);
      const [dx, dz] = [x(p.x - 0.5), z(p.z - 0.5)];
      const list = byDay.get(day) ?? [];
      if (list.length) {
        g.shadowBlur = 0;
        g.fillStyle = "rgba(0,0,0,0.3)";
        g.fillRect(dx + 1, dz + 1, m(1) - 2, m(1) - 2);
        g.shadowBlur = m(0.05);
      }
      g.fillStyle = "rgba(255,255,255,0.9)";
      g.font = `italic 300 ${m(0.22)}px ${SANS}`;
      g.fillText(String(d + 1), dx + m(0.06), dz + m(0.24));
      if (day === todayDay) {
        g.strokeStyle = "#7dd3fc";
        g.lineWidth = m(0.04);
        g.strokeRect(dx + m(0.03), dz + m(0.03), m(0.94), m(0.94));
        g.fillStyle = "#7dd3fc";
        g.font = `600 ${m(0.13)}px ${SANS}`;
        g.textAlign = "right";
        g.fillText(tr("I DAG", "TODAY"), dx + m(0.92), dz + m(0.22));
        g.textAlign = "left";
      }
      // The latest three events, the name running on into empty days of the week.
      let room = 1;
      while (
        dayPlace(day + room).z === p.z &&
        room < 4 &&
        d + room < days &&
        !byDay.has(day + room)
      )
        room++;
      // The latest event's picture in the top right corner.
      const path = list.length ? iconPath(events[list[list.length - 1]].key) : "";
      if (path) {
        g.save();
        g.translate(dx + m(0.6), dz + m(0.06));
        g.scale(m(0.33) / 24, m(0.33) / 24);
        g.strokeStyle = "rgba(255,255,255,0.9)";
        g.lineWidth = 1.6;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.stroke(new Path2D(path));
        g.restore();
      }
      const shown = list.slice(-3);
      const more = list.length - shown.length;
      let line = dz + m(0.44);
      g.font = `600 ${m(0.13)}px ${SANS}`;
      if (more) {
        g.fillStyle = "rgba(255,255,255,0.75)";
        g.fillText(tr(`+ ${more} tidligere`, `+ ${more} earlier`), dx + m(0.1), line);
        line += m(0.17);
      }
      for (const i of shown) {
        g.fillStyle = KINDS[events[i].kind].color;
        g.fillRect(dx + m(0.06), line - m(0.12), m(0.025), m(0.15));
        g.fillStyle = "#fff";
        g.fillText(fit(g, events[i].name, m(room - 0.18)), dx + m(0.11), line);
        line += m(0.17);
      }
    }
    g.shadowBlur = 0;
  }
}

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
  // ---- the events by day ----
  const byDay = new Map<number, number[]>();
  events.forEach((e, i) => {
    const day = dayOfMoment(momentOf(e.age));
    byDay.set(day, [...(byDay.get(day) ?? []), i]);
  });
  const dayOfEvent = events.map((e) => dayOfMoment(momentOf(e.age)));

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
  const paint = () => {
    paintFloor(paper, byDay, events);
    texture.needsUpdate = true;
  };
  paint();
  // The names are drawn again once the page's fonts are in.
  void document.fonts?.ready.then(paint);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: texture }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // ---- the beams ----
  const beams = new Map<number, { group: THREE.Group; height: number; glow: THREE.Mesh }>();
  for (const [day, list] of byDay) {
    const colour = new THREE.Color(KINDS[events[list[list.length - 1]].kind].color);
    const height = 0.5 + 0.55 * Math.sqrt(list.length);
    const group = new THREE.Group();
    const p = dayPlace(day);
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

  const shotOfDay = (day: number): Shot => {
    const p = dayPlace(day);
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
      <span class="cal-floor-note">${scaleText()}</span>
    </div>
    <div class="cal-floor-tag" data-tag="focus" hidden></div>
    <div class="cal-floor-tag hover" data-tag="hover" hidden></div>`;
  const walkButton = ui.querySelector<HTMLElement>("[data-floor=walk]");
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
        monthOfDay(dayOfEvent[i]) === month && dayOfEvent[i] < 364 ? [i] : [],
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

  ui.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-floor]");
    if (!button) return;
    const act = button.dataset.floor;
    if (act === "walk") walk();
    else if (act === "overview") {
      stopFlying();
      fly([OVERVIEW]);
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
      focusTag.innerHTML = `<b>${escapeHtml(event.name)}</b><span>${dayText(calendarDate(event.age))}</span>`;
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
    return hit ? dayAt(hit.x, hit.z) : -1;
  }
  let hovered = -1;
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || e.buttons) return;
    hovered = dayUnder(e.clientX, e.clientY);
    canvas.classList.toggle("over-thing", byDay.has(hovered));
    if (!hoverTag) return;
    hoverTag.hidden = hovered < 0;
    if (hovered < 0) return;
    const age = ageOfDay(hovered);
    const count = byDay.get(hovered)?.length ?? 0;
    const what = count
      ? tr(
          ` · ${count} ${count === 1 ? "hendelse" : "hendelser"}`,
          ` · ${count} ${count === 1 ? "event" : "events"}`,
        )
      : "";
    hoverTag.innerHTML = `<b>${dayText(calendarDate(age))}</b><span>${tr(`for ${shortAgo(age)} siden`, `${shortAgo(age)} ago`)} · ${escapeHtml(eraAt(momentOf(age)).name)}${what}</span>`;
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
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    down = null;
    const day = dayUnder(e.clientX, e.clientY);
    if (day < 0) return;
    stopFlying();
    const list = byDay.get(day);
    if (list) mark(list[list.length - 1], true);
    fly([shotOfDay(day)]);
  });

  // ---- drawing ----
  let shown = false;
  let size = { w: 0, h: 0, left: 0 };
  const where = new THREE.Vector3();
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
    if (flight) {
      const { shot, fromPos, fromAt, start } = flight;
      const t = ease(Math.min(1, (now - start) / shot.ms));
      camera.position.lerpVectors(fromPos, shot.from, t);
      controls.target.lerpVectors(fromAt, shot.at, t);
      if (now - start >= shot.ms + shot.hold) next();
    }
    const half = { x: FLOOR_WIDTH / 2 + 2, z: FLOOR_DEPTH / 2 + 2 };
    controls.target.x = Math.max(-half.x, Math.min(half.x, controls.target.x));
    controls.target.z = Math.max(-half.z, Math.min(half.z, controls.target.z));
    controls.target.y = Math.max(0, Math.min(4, controls.target.y));
    controls.update();
    const pulse = 0.85 + Math.sin(now / 300) * 0.15;
    for (const [day, beam] of beams)
      (beam.glow.material as THREE.MeshBasicMaterial).opacity =
        focused >= 0 && day === dayOfEvent[focused] ? 0.45 * pulse : 0.2;
    renderer.render(scene, camera);
    // The tag of the event in focus sits on top of its beam.
    if (focusTag && focused >= 0) {
      const day = dayOfEvent[focused];
      const p = dayPlace(day);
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
      if (on) requestAnimationFrame(frame);
      else stopFlying();
    },
    focus(index, go = true) {
      if (index === focused || index < 0 || index >= events.length) return;
      mark(index, false);
      if (go && !walking) fly([shotOfDay(dayOfEvent[index])]);
    },
    overview() {
      stopFlying();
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
