/**
 * Where everything on the system sheet goes, in sheet millimetres (D34).
 *
 * A board or device is a symbol whose pins are its connectors (name = refdes,
 * number = pin count); a package is a hierarchical sheet whose sheet pins are
 * its ports. A b2b connection is an orthogonal wire between two pin ends with
 * the mate mark at its middle. Pure: the renderer and the hit tests share it.
 */
import { snap } from "../api";
import type { SystemDocument, SystemView, ViewConnection, ViewOccurrence } from "../api";

export const GRID = 1.27;
export const PITCH = 2.54;
export const PIN_LENGTH = 2.54;
export const TEXT = 1.27;
/** Rough advance of one character at `TEXT`: enough to size bodies around their names. */
const CHAR = 0.8;

export type Side = "left" | "right";

export interface Point {
  x: number;
  y: number;
}

export interface SheetPin {
  occ: string;
  conn: string;
  side: Side;
  /** Where a wire attaches: the pin's outer end (a sheet pin's edge). */
  end: Point;
  name: string;
  number: string;
  mount: string | null;
}

export interface SheetItem {
  id: string;
  kind: "symbol" | "sheet";
  name: string;
  value: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pins: SheetPin[];
}

export interface SheetWire {
  id: string;
  points: Point[];
  mark: Point;
  status: string;
}

export interface SheetMarker {
  item: string;
  at: Point;
  severity: "error" | "warning";
}

export interface SheetGeometry {
  items: SheetItem[];
  wires: SheetWire[];
  markers: SheetMarker[];
  /** The worksheet: at least A3 landscape, grown to hold everything. */
  page: { w: number; h: number };
}

export { snap };

function up(value: number, step = PITCH): number {
  return Math.ceil(value / step - 1e-9) * step;
}

function valueText(occurrence: ViewOccurrence): string {
  const source = occurrence.source as Record<string, unknown>;
  if (occurrence.kind === "board") return `${source.projectId} @ ${String(source.commit ?? "").slice(0, 7)}`;
  if (occurrence.kind === "device") return String(source.componentId ?? "").slice(0, 8);
  return `release ${source.release}`;
}

/** Where an occurrence sits: its layout, or a slot in a grid for one never placed. */
function origin(document: SystemDocument, id: string, index: number): Point {
  const at = document.layout?.[id];
  if (at && typeof at.x === "number" && typeof at.y === "number") return { x: at.x, y: at.y };
  return { x: 25.4 + (index % 4) * 76.2, y: 25.4 + Math.floor(index / 4) * 50.8 };
}

/**
 * Each connector's side: towards the partner of its first connection, else
 * alternating right then left in connector order so bodies stay balanced.
 */
function sides(occurrence: ViewOccurrence, centres: Map<string, number>, connections: ViewConnection[]): Map<string, Side> {
  const out = new Map<string, Side>();
  const here = centres.get(occurrence.id) ?? 0;
  let free = 0;
  for (const connector of occurrence.connectors) {
    const link = connections.find((c) => (c.a.occ === occurrence.id && c.a.conn === connector.name)
      || (c.b.occ === occurrence.id && c.b.conn === connector.name));
    if (link) {
      const other = link.a.occ === occurrence.id && link.a.conn === connector.name ? link.b.occ : link.a.occ;
      out.set(connector.name, (centres.get(other) ?? here) >= here ? "right" : "left");
    } else {
      out.set(connector.name, free % 2 === 0 ? "right" : "left");
      free += 1;
    }
  }
  return out;
}

function widthOf(occurrence: ViewOccurrence, side: Map<string, Side>): number {
  const longest = (wanted: Side) => {
    let most = 0;
    for (const c of occurrence.connectors) if (side.get(c.name) === wanted) most = Math.max(most, c.name.length);
    return most;
  };
  const pins = (longest("left") + longest("right")) * CHAR + 2 * PITCH;
  return up(Math.max(15.24, pins, occurrence.name.length * CHAR * 1.2));
}

function item(occurrence: ViewOccurrence, at: Point, side: Map<string, Side>): SheetItem {
  const w = widthOf(occurrence, side);
  const left = occurrence.connectors.filter((c) => side.get(c.name) === "left");
  const right = occurrence.connectors.filter((c) => side.get(c.name) === "right");
  const rows = Math.max(1, left.length, right.length);
  const h = PITCH * (rows + 1);
  const isSheet = occurrence.kind === "package";
  const pins: SheetPin[] = [];
  for (const [list, s] of [[left, "left"], [right, "right"]] as const) {
    list.forEach((connector, index) => {
      const y = at.y + PITCH * (index + 1);
      const edge = s === "left" ? at.x : at.x + w;
      const stub = isSheet ? 0 : PIN_LENGTH;
      pins.push({
        occ: occurrence.id, conn: connector.name, side: s, name: connector.name, number: String(connector.pinCount),
        mount: connector.mount, end: { x: s === "left" ? edge - stub : edge + stub, y },
      });
    });
  }
  return {
    id: occurrence.id, kind: isSheet ? "sheet" : "symbol", name: occurrence.name, value: valueText(occurrence),
    x: at.x, y: at.y, w, h, pins,
  };
}

/** An orthogonal route out of each pin's side and across at the middle. */
export function route(a: SheetPin | { end: Point; side: Side }, b: { end: Point; side: Side }): Point[] {
  const out = (pin: { end: Point; side: Side }) => ({ x: pin.end.x + (pin.side === "right" ? PITCH : -PITCH), y: pin.end.y });
  const p1 = out(a);
  const p2 = out(b);
  const mx = snap((p1.x + p2.x) / 2);
  const points = [a.end, p1, { x: mx, y: p1.y }, { x: mx, y: p2.y }, p2, b.end];
  return points.filter((p, i) => i === 0 || p.x !== points[i - 1].x || p.y !== points[i - 1].y);
}

/** The middle of the longest horizontal run: where the mate mark and the id go. */
function markOf(points: Point[]): Point {
  let best = { length: -1, at: points[0] };
  for (let i = 1; i < points.length; i += 1) {
    const [p, q] = [points[i - 1], points[i]];
    const length = p.y === q.y ? Math.abs(q.x - p.x) : -1;
    if (length > best.length) best = { length, at: { x: (p.x + q.x) / 2, y: p.y } };
  }
  return best.at;
}

export function sheetGeometry(document: SystemDocument, view: SystemView | undefined): SheetGeometry {
  const occurrences = view?.occurrences ?? (document.occurrences ?? []).map((o) => ({ ...o, status: "pending", connectors: [] }));
  const connections = view?.connections ?? [];
  const origins = new Map(occurrences.map((o, i) => [o.id, origin(document, o.id, i)]));
  const centres = new Map([...origins].map(([id, at]) => [id, at.x]));
  const items = occurrences.map((o) => item(o, origins.get(o.id)!, sides(o, centres, connections)));
  const pins = new Map(items.flatMap((i) => i.pins.map((p) => [`${p.occ}/${p.conn}`, p] as const)));

  const wires: SheetWire[] = [];
  for (const connection of connections) {
    const a = pins.get(`${connection.a.occ}/${connection.a.conn}`);
    const b = pins.get(`${connection.b.occ}/${connection.b.conn}`);
    if (!a || !b) continue;
    const points = route(a, b);
    wires.push({ id: connection.id, points, mark: markOf(points), status: connection.status });
  }

  const worst = new Map<string, "error" | "warning">();
  for (const finding of view?.findings ?? []) {
    if (finding.accepted || (finding.severity !== "error" && finding.severity !== "warning")) continue;
    for (const id of finding.items) {
      if (worst.get(id) !== "error") worst.set(id, finding.severity);
    }
  }
  const markers: SheetMarker[] = [];
  for (const i of items) {
    const severity = worst.get(i.id);
    if (severity) markers.push({ item: i.id, severity, at: { x: i.x + i.w, y: i.y } });
  }
  for (const wire of wires) {
    const severity = worst.get(wire.id);
    if (severity) markers.push({ item: wire.id, severity, at: { x: wire.mark.x + 3.81, y: wire.mark.y - 1.27 } });
  }

  const xs = [...items.map((i) => i.x + i.w + 25.4), ...wires.flatMap((w) => w.points.map((p) => p.x + 12.7))];
  const ys = [...items.map((i) => i.y + i.h + 25.4), ...wires.flatMap((w) => w.points.map((p) => p.y + 12.7))];
  return { items, wires, markers, page: { w: Math.max(420, up(Math.max(0, ...xs), 10)), h: Math.max(297, up(Math.max(0, ...ys), 10)) } };
}

/** The pin whose end is within `radius` of `at`, if any. */
export function pinAt(geometry: SheetGeometry, at: Point, radius = GRID): SheetPin | null {
  let best: SheetPin | null = null;
  let distance = radius;
  for (const item of geometry.items) {
    for (const pin of item.pins) {
      const d = Math.hypot(pin.end.x - at.x, pin.end.y - at.y);
      if (d <= distance) {
        best = pin;
        distance = d;
      }
    }
  }
  return best;
}

/** The topmost item or wire under `at`: the occurrence body, else a wire's mate mark or run. */
export function itemAt(geometry: SheetGeometry, at: Point): string | null {
  for (const item of [...geometry.items].reverse()) {
    if (at.x >= item.x && at.x <= item.x + item.w && at.y >= item.y && at.y <= item.y + item.h) return item.id;
  }
  for (const wire of geometry.wires) {
    for (let i = 1; i < wire.points.length; i += 1) {
      const [p, q] = [wire.points[i - 1], wire.points[i]];
      const near = p.y === q.y
        ? Math.abs(at.y - p.y) <= 0.8 && at.x >= Math.min(p.x, q.x) - 0.8 && at.x <= Math.max(p.x, q.x) + 0.8
        : Math.abs(at.x - p.x) <= 0.8 && at.y >= Math.min(p.y, q.y) - 0.8 && at.y <= Math.max(p.y, q.y) + 0.8;
      if (near) return wire.id;
    }
  }
  return null;
}
