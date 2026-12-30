/* ORBIT, theme: the cosmic calendar. 31 December unfolds on the floor: in front of the poster lie
   the sheets towards midnight, a metre for each cell: the last day of 24 hours, its last hour of
   60 minutes, its last minute of 60 seconds, then the tenths and the hundredths of the last
   second. Lines of light run from each last cell to the sheet that opens it, as through a
   magnifying glass. */

import * as THREE from "three";
import { tr } from "../shared/language.ts";
import { YEARS_PER_SECOND } from "./timeline.ts";
import { cellAt, cellSpan, momentOf, pathToMidnight, type Sheet } from "./sheets.ts";
import { KINDS, twoDigits, yearsText } from "./words.ts";
import { paintMonth } from "./month-pictures.ts";
import { iconPath } from "./icons.ts";
import type { EventKind } from "./timeline.ts";
import { dayPlace } from "./floor-layout.ts";

interface UnfoldEvent {
  key: string;
  kind: EventKind;
  age: number;
  name: string;
}

/** Where a sheet lies on the floor, and the latest event on it. */
interface Unfolded {
  middle: THREE.Vector3;
  width: number;
  depth: number;
  latest: number;
}

const PX = 128;
const TOP = 0.9; // metres of title over each sheet
const GAP = 2.6;
const SANS = "Inter, system-ui, sans-serif";
const m = (metres: number) => metres * PX;

const UNITS: Record<string, readonly [string, string]> = {
  day: ["én time", "one hour"],
  hour: ["ett minutt", "one minute"],
  minute: ["ett sekund", "one second"],
  second: ["et tidels sekund", "a tenth of a second"],
  tenth: ["et hundredels sekund", "a hundredth of a second"],
};

/** The time of day where a cell begins, as precise as the sheet. */
function label(sheet: Sheet, index: number): string {
  const t = (cellSpan(sheet, index)[0] % 86400) + 1e-6;
  const hh = twoDigits(Math.floor(t / 3600));
  const mm = twoDigits(Math.floor((t % 3600) / 60));
  const ss = twoDigits(Math.floor(t % 60));
  const comma = tr(",", ".");
  switch (sheet.level) {
    case "day":
      return `${hh}:00`;
    case "hour":
      return `${hh}:${mm}`;
    case "minute":
      return `${mm}:${ss}`;
    case "second":
      return `${ss}${comma}${Math.floor((t % 1) * 10)}`;
    default:
      return `${comma}${twoDigits(Math.floor((t % 1) * 100))}`;
  }
}

function title(sheet: Sheet): string {
  const [no, en] = UNITS[sheet.level];
  const years = yearsText(sheet.cell * YEARS_PER_SECOND);
  const name =
    sheet.level === "day"
      ? tr("31. desember", "31 December")
      : tr(`Fra ${label(sheet, 0)}`, `From ${label(sheet, 0)}`);
  return tr(`${name} · hver rute er ${no}: ${years}`, `${name} · each square is ${en}: ${years}`);
}

/** A sheet as a texture: December's painting, the cells, and the events written in them. */
function paintSheet(
  sheet: Sheet,
  rows: number,
  events: readonly UnfoldEvent[],
  moments: readonly number[],
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = m(sheet.columns);
  canvas.height = m(rows + TOP);
  const g = canvas.getContext("2d") as CanvasRenderingContext2D;
  paintMonth(g, 11, 0, 0, canvas.width, canvas.height);
  g.fillStyle = "rgba(2,6,14,0.45)";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.shadowColor = "rgba(0,0,0,0.9)";
  g.shadowBlur = m(0.05);
  g.fillStyle = "#fff";
  g.font = `300 ${m(0.42)}px ${SANS}`;
  g.fillText(title(sheet), m(0.15), m(0.62));
  g.shadowBlur = 0;
  g.strokeStyle = "rgba(255,255,255,0.35)";
  g.lineWidth = 2;
  g.beginPath();
  for (let c = 0; c <= sheet.columns; c++) {
    g.moveTo(m(c), m(TOP));
    g.lineTo(m(c), m(TOP + rows));
  }
  for (let r = 0; r <= rows; r++) {
    g.moveTo(0, m(TOP + r));
    g.lineTo(canvas.width, m(TOP + r));
  }
  g.stroke();
  g.shadowBlur = m(0.05);
  for (let i = 0; i < sheet.count; i++) {
    const x = m(i % sheet.columns);
    const y = m(TOP + Math.floor(i / sheet.columns));
    const list = moments.flatMap((at, k) => (cellAt(sheet, at) === i ? [k] : []));
    if (list.length) {
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.fillRect(x + 1, y + 1, m(1) - 2, m(1) - 2);
    }
    if (i === sheet.count - 1) {
      g.strokeStyle = "#7dd3fc";
      g.lineWidth = m(0.04);
      g.strokeRect(x + m(0.03), y + m(0.03), m(0.94), m(0.94));
    }
    g.fillStyle = "rgba(255,255,255,0.9)";
    g.font = `italic 300 ${m(0.2)}px ${SANS}`;
    g.fillText(label(sheet, i), x + m(0.06), y + m(0.22));
    const path = list.length ? iconPath(events[list[list.length - 1]].key) : "";
    if (path) {
      g.save();
      g.translate(x + m(0.62), y + m(0.06));
      g.scale(m(0.3) / 24, m(0.3) / 24);
      g.strokeStyle = "rgba(255,255,255,0.9)";
      g.lineWidth = 1.6;
      g.lineCap = "round";
      g.stroke(new Path2D(path));
      g.restore();
    }
    g.font = `600 ${m(0.12)}px ${SANS}`;
    let line = y + m(0.46);
    const shown = list.slice(-3);
    if (list.length > shown.length) {
      g.fillStyle = "rgba(255,255,255,0.75)";
      g.fillText(tr(`+ ${list.length - 3} til`, `+ ${list.length - 3} more`), x + m(0.1), line);
      line += m(0.16);
    }
    for (const k of shown) {
      g.fillStyle = KINDS[events[k].kind].color;
      g.fillRect(x + m(0.06), line - m(0.11), m(0.025), m(0.14));
      g.fillStyle = "#fff";
      let name = events[k].name;
      while (name.length > 3 && g.measureText(name).width > m(0.84)) name = name.slice(0, -1);
      g.fillText(name === events[k].name ? name : `${name}…`, x + m(0.1), line);
      line += m(0.16);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The sheets of the last day, laid out in front of the floor from z on, with the lines between. */
export function unfoldLastDay(
  events: readonly UnfoldEvent[],
  from: number,
): { group: THREE.Group; sheets: Unfolded[] } {
  const group = new THREE.Group();
  const moments = events.map((e) => momentOf(e.age));
  const sheets = pathToMidnight().slice(2);
  const placed: Unfolded[] = [];
  const glow = new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.8 });
  // The parent's last cell, as its left and right edges and its near side.
  const last = dayPlace(364);
  let parent = { left: last.x - 0.5, right: last.x + 0.5, near: last.z + 0.5 };
  let z = from;
  for (const sheet of sheets) {
    const rows = Math.ceil(sheet.count / sheet.columns);
    const width = sheet.columns;
    const depth = rows + TOP;
    const texture = paintSheet(sheet, rows, events, moments);
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(width, depth),
      new THREE.MeshBasicMaterial({ map: texture }),
    );
    plane.rotation.x = -Math.PI / 2;
    const middle = new THREE.Vector3(0, 0.005, z + depth / 2);
    plane.position.copy(middle);
    group.add(plane);
    // From the last cell above to the corners of this sheet.
    const left = -width / 2;
    const right = width / 2;
    for (const [a, b] of [
      [parent.left, left],
      [parent.right, right],
    ])
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(a, 0.02, parent.near),
            new THREE.Vector3(b, 0.02, z),
          ]),
          glow,
        ),
      );
    const lastIndex = sheet.count - 1;
    const cellLeft = left + (lastIndex % sheet.columns);
    parent = {
      left: cellLeft,
      right: cellLeft + 1,
      near: z + TOP + Math.floor(lastIndex / sheet.columns) + 1,
    };
    // The latest event on the sheet that is not in its last cell, which the next sheet opens;
    // on the last sheet, the latest of all.
    const here = moments.flatMap((at, k) => (cellAt(sheet, at) >= 0 ? [k] : []));
    const before = here.filter((k) => cellAt(sheet, moments[k]) < lastIndex);
    const shown = sheet === sheets[sheets.length - 1] || !before.length ? here : before;
    placed.push({ middle, width, depth, latest: shown.length ? shown[shown.length - 1] : -1 });
    z += depth + GAP;
  }
  group.visible = false;
  return { group, sheets: placed };
}
