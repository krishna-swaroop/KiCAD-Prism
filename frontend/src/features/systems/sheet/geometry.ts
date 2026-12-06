/**
 * Where everything on the system sheet goes, in sheet millimetres (D34).
 *
 * A board or device is a symbol whose pins are its connectors (name = refdes,
 * number = pin count); a package is a hierarchical sheet whose sheet pins are
 * its ports. A b2b connection is an orthogonal wire between two pin ends with
 * the mate mark at its middle. Pure: the renderer and the hit tests share it.
 */
import { connectorKey, snap } from "../api";
import { harnessBlocks, labelTip, sourceOf, type SheetBlock, type SheetLink, type Source } from "./blocks";
import { busBox, connectorBus, rowsBelow, type SheetBus, type SheetEntry, type SheetGroup } from "./connectors";
import { longestVertical, MARGIN, markUsed, routeAround, type Box, type Used } from "./router";

/** Search windows round a wire's ends, tried in turn (S3). */
const WINDOWS = [MARGIN, 2 * MARGIN, 4 * MARGIN];
import type { ConnectionEnd, DocumentSubport, SystemDocument, SystemView, ViewConnection, ViewOccurrence } from "../api";

export type { SheetBus, SheetEntry, SheetGroup };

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
  /** Where the wire turns across: dragging that run sideways moves it. */
  turnX: number;
  /** No path round the bodies: drawn on its lane, marked. */
  blocked?: boolean;
}

/** A suggested mate (D28), drawn as a ghosted wire until accepted or dismissed. */
export interface SheetGhost {
  key: string;
  points: Point[];
  mark: Point;
  ambiguous: boolean;
}

export interface SheetMarker {
  item: string;
  at: Point;
  severity: "error" | "warning";
}

/** An export (D31): a hierarchical label on a pin or a sub-port branch. */
export interface SheetLabel {
  id: string;
  name: string;
  side: Side;
  /** The label's point, where it touches its pin or branch. */
  at: Point;
  w: number;
  /** What the export names. */
  end: ConnectionEnd;
}

export interface SheetGeometry {
  items: SheetItem[];
  wires: SheetWire[];
  ghosts: SheetGhost[];
  buses: SheetBus[];
  groups: SheetGroup[];
  labels: SheetLabel[];
  markers: SheetMarker[];
  /** The worksheet: at least A3 landscape, grown to hold everything. */
  page: { w: number; h: number };
  /** Harness blocks (D-H1) and the links into their bound ports. */
  blocks: SheetBlock[];
  links: SheetLink[];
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
 * Each connector's side: towards the partner of its first connection, else towards
 * the harness block bound to it, else alternating right then left in connector
 * order so bodies stay balanced.
 */
function sides(occurrence: ViewOccurrence, centres: Map<string, number>, connections: ViewConnection[],
  harnessed: Map<string, number>): Map<string, Side> {
  const out = new Map<string, Side>();
  const here = centres.get(occurrence.id) ?? 0;
  let free = 0;
  for (const connector of occurrence.connectors) {
    const link = connections.find((c) => (c.a.occ === occurrence.id && c.a.conn === connector.name)
      || (c.b.occ === occurrence.id && c.b.conn === connector.name));
    if (link) {
      const other = link.a.occ === occurrence.id && link.a.conn === connector.name ? link.b.occ : link.a.occ;
      out.set(connector.name, (centres.get(other) ?? here) >= here ? "right" : "left");
    } else if (harnessed.has(connectorKey(occurrence.id, connector.name))) {
      out.set(connector.name, harnessed.get(connectorKey(occurrence.id, connector.name))! >= here ? "right" : "left");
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

function item(occurrence: ViewOccurrence, at: Point, given: Map<string, Side>, under: (conn: string, pins: ViewOccurrence["connectors"][number]["pins"]) => number,
  sized?: { w?: number; h?: number; ports?: { left: string[]; right: string[] } }): SheetItem {
  const isSheet = occurrence.kind === "package";
  // Pins keep the sides and order Arrange stored; the rest follow in connector order.
  const stored = sized?.ports;
  const listed = new Map<string, { side: Side; rank: number }>();
  [...(stored?.left ?? []).map((n) => [n, "left"] as const), ...(stored?.right ?? []).map((n) => [n, "right"] as const)]
    .forEach(([n, s], rank) => listed.set(n, { side: s, rank }));
  const side = new Map(occurrence.connectors.map((c) => [c.name, listed.get(c.name)?.side ?? given.get(c.name)!] as const));
  const rank = (name: string) => listed.get(name)?.rank ?? Number.MAX_SAFE_INTEGER;
  const ordered = [...occurrence.connectors].sort((a, b) => rank(a.name) - rank(b.name));
  // A package sheet is as large as the author made it, never smaller than its pins need.
  const w = Math.max(widthOf(occurrence, side), (isSheet && sized?.w) || 0);
  const left = ordered.filter((c) => side.get(c.name) === "left");
  const right = ordered.filter((c) => side.get(c.name) === "right");
  // A connector takes a row for itself and one per row hung under it, so its entries never cross the next pin.
  const span = (c: ViewOccurrence["connectors"][number]) => 1 + under(c.name, c.pins);
  const height = (list: typeof left) => list.reduce((sum, c) => sum + span(c), 0);
  const rows = Math.max(1, height(left), height(right));
  const h = Math.max(PITCH * (rows + 1), (isSheet && sized?.h) || 0);
  const pins: SheetPin[] = [];
  for (const [list, s] of [[left, "left"], [right, "right"]] as const) {
    let row = 0;
    list.forEach((connector) => {
      row += 1;
      const y = at.y + PITCH * row;
      row += span(connector) - 1;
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
export function route(a: SheetPin | { end: Point; side: Side }, b: { end: Point; side: Side }, turnX?: number): Point[] {
  const p1 = stubOf(a);
  const p2 = stubOf(b);
  const mx = turnX ?? snap((p1.x + p2.x) / 2);
  const points = [a.end, p1, { x: mx, y: p1.y }, { x: mx, y: p2.y }, p2, b.end];
  return points.filter((p, i) => i === 0 || p.x !== points[i - 1].x || p.y !== points[i - 1].y);
}

function stubOf(pin: { end: Point; side: Side }): Point {
  return { x: pin.end.x + (pin.side === "right" ? PITCH : -PITCH), y: pin.end.y };
}

/**
 * Routes for many pin pairs where no two vertical runs share a line: a turn that
 * would overlap or touch another's vertical moves one pitch at a time, nearest
 * first, so every wire stays traceable from end to end.
 */
export function laneRoutes(pairs: [{ end: Point; side: Side }, { end: Point; side: Side }][],
  fixed: (number | undefined)[] = []): { points: Point[]; turnX: number }[] {
  const taken: { x: number; lo: number; hi: number }[] = [];
  const spans = pairs.map((pair, index) => {
    const [p1, p2] = pair.map(stubOf);
    return { index, mid: snap((p1.x + p2.x) / 2), lo: Math.min(p1.y, p2.y), hi: Math.max(p1.y, p2.y) };
  });
  const turns = new Array<number>(pairs.length);
  // A turn the author placed stays where it is; the others keep clear of it.
  for (const { index, lo, hi } of spans) {
    const x = fixed[index];
    if (x === undefined) continue;
    turns[index] = x;
    if (lo !== hi) taken.push({ x, lo, hi });
  }
  const order = spans.filter((span) => fixed[span.index] === undefined)
    .sort((u, v) => u.mid - v.mid || u.lo - v.lo || u.index - v.index);
  for (const { index, mid, lo, hi } of order) {
    const clashes = (x: number) => taken.some((t) => Math.abs(t.x - x) < GRID && t.lo <= hi + GRID && lo <= t.hi + GRID);
    let x = mid;
    for (let step = 1; lo !== hi && clashes(x); step += 1) {
      x = snap(mid + (step % 2 ? 1 : -1) * Math.ceil(step / 2) * PITCH);
    }
    if (lo !== hi) taken.push({ x, lo, hi });
    turns[index] = x;
  }
  return pairs.map(([a, b], index) => ({ points: route(a, b, turns[index]), turnX: turns[index] }));
}

/**
 * Routes round symbol bodies, blocks and buses (HB-2b): each wire the author never shaped
 * takes the cheapest orthogonal path that keeps off other wires' lines, searching a window
 * round its ends that doubles twice when it finds none (S3); a shaped wire keeps the classic
 * route at its turn. One with no way round falls back to its lane, marked `blocked`.
 */
function routeAll(pairs: [{ end: Point; side: Side }, { end: Point; side: Side }][], fixed: (number | undefined)[],
  walls: Box[]): { points: Point[]; turnX: number; blocked?: boolean }[] {
  const lanes = laneRoutes(pairs, fixed);
  const used: Used = new Map();
  for (const [i, lane] of lanes.entries()) if (fixed[i] !== undefined) markUsed(lane.points, used);
  return pairs.map(([a, b], i) => {
    if (fixed[i] !== undefined) return lanes[i];
    for (const margin of WINDOWS) {
      const points = routeAround(a, b, walls, used, margin);
      if (points) return { points, turnX: longestVertical(points) };
    }
    markUsed(lanes[i].points, used);
    return { ...lanes[i], blocked: true };
  });
}

/** The point of an orthogonal polyline nearest `at`, on the grid. */
export function nearestOn(points: Point[], at: Point): Point {
  let best = { d: Infinity, p: points[0] };
  for (let i = 1; i < points.length; i += 1) {
    const [p, q] = [points[i - 1], points[i]];
    const c = p.y === q.y
      ? { x: snapWithin(at.x, p.x, q.x), y: p.y }
      : { x: p.x, y: snapWithin(at.y, p.y, q.y) };
    const d = Math.hypot(c.x - at.x, c.y - at.y);
    if (d < best.d) best = { d, p: c };
  }
  return best.p;
}

/** `value` on the grid, kept between `a` and `b`. */
function snapWithin(value: number, a: number, b: number): number {
  return Math.min(Math.max(snap(value), Math.min(a, b)), Math.max(a, b));
}

/** A mate's shape the author set on the sheet (cosmetic; the engine never reads it). */
export interface WireLayout {
  turnX?: number;
  mark?: Point;
}

/** The drag handle of a mate under `at`: its mark, else the run where it turns across. */
export function wireHandleAt(geometry: SheetGeometry, at: Point): { id: string; part: "mark" | "turn" } | null {
  for (const wire of geometry.wires) {
    if (Math.hypot(wire.mark.x - at.x, wire.mark.y - at.y) <= 2) return { id: wire.id, part: "mark" };
  }
  for (const wire of [...geometry.wires, ...geometry.links]) {
    const turn = wire.points.findIndex((p, i) => i > 0 && p.x === wire.turnX && wire.points[i - 1].x === wire.turnX);
    if (turn < 0) continue;
    const [p, q] = [wire.points[turn - 1], wire.points[turn]];
    if (Math.abs(at.x - p.x) <= 0.8 && at.y >= Math.min(p.y, q.y) && at.y <= Math.max(p.y, q.y)) return { id: wire.id, part: "turn" };
  }
  return null;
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

/** Each export's hierarchical label: on its sub-port's tag tip when drawn, else on its connector's pin end. */
function labels(document: SystemDocument, pins: Map<string, SheetPin>, branches: SheetGroup[]): SheetLabel[] {
  const out: SheetLabel[] = [];
  const byId = new Map(branches.map((g) => [g.id, g]));
  for (const e of document.exports ?? []) {
    const branch = e.end.subport ? byId.get(e.end.subport) : undefined;
    const pin = pins.get(connectorKey(e.end.occ, e.end.conn));
    const w = e.name.length * CHAR + 2.5;
    if (branch) {
      out.push({ id: e.id, name: e.name, side: branch.side, w, end: e.end, at: branch.tip });
    } else if (pin) {
      out.push({ id: e.id, name: e.name, side: pin.side, w, end: e.end, at: pin.end });
    }
  }
  return out;
}

export interface SheetOptions {
  /** Connectors drawn open for now (selected or being picked), by connectorKey, beside the ones unfolded in the layout. */
  open?: ReadonlySet<string>;
}

export function sheetGeometry(document: SystemDocument, view: SystemView | undefined, options: SheetOptions = {}): SheetGeometry {
  const occurrences = view?.occurrences ?? (document.occurrences ?? []).map((o) => ({ ...o, status: "pending", connectors: [] }));
  const connections = view?.connections ?? [];
  const origins = new Map(occurrences.map((o, i) => [o.id, origin(document, o.id, i)]));
  const centres = new Map([...origins].map(([id, at]) => [id, at.x]));
  const isOpen = (occ: string, conn: string) =>
    (document.layout?.[occ]?.unfolded ?? []).includes(conn) || (options.open?.has(connectorKey(occ, conn)) ?? false);
  const subportsOf = new Map<string, DocumentSubport[]>();
  for (const sp of document.subports ?? []) {
    const key = connectorKey(sp.occ, sp.conn);
    subportsOf.set(key, [...(subportsOf.get(key) ?? []), sp]);
  }
  const harnessed = new Map<string, number>();
  (document.harnesses ?? []).forEach((h, i) => {
    const x = origin(document, h.id, occurrences.length + i).x;
    for (const e of h.ends) if (e.occ && e.conn && !harnessed.has(connectorKey(e.occ, e.conn))) harnessed.set(connectorKey(e.occ, e.conn), x);
  });
  const items = occurrences.map((o) => item(o, origins.get(o.id)!, sides(o, centres, connections, harnessed),
    (conn, pins) => rowsBelow(pins, subportsOf.get(connectorKey(o.id, conn)) ?? [], isOpen(o.id, conn)), document.layout?.[o.id]));
  const pins = new Map(items.flatMap((i) => i.pins.map((p) => [connectorKey(p.occ, p.conn), p] as const)));
  const buses: SheetBus[] = [];
  const branches: SheetGroup[] = [];
  // Bodies with their name above and value below: wires keep off the text too.
  const body = (b: { x: number; y: number; w: number; h: number; name: string; value: string }): Box => ({
    x: b.x, y: b.y - PITCH, w: Math.max(b.w, Math.max(b.name.length, b.value.length) * CHAR), h: b.h + 2 * PITCH,
  });
  const walls: Box[] = items.map(body);
  for (const o of occurrences) {
    for (const c of o.connectors) {
      const pin = pins.get(connectorKey(o.id, c.name));
      const drawn = pin && connectorBus(pin, c.pins, subportsOf.get(connectorKey(o.id, c.name)) ?? [], isOpen(o.id, c.name));
      if (!drawn) continue;
      buses.push(drawn.bus);
      branches.push(...drawn.groups);
      walls.push(...busBox(drawn.bus, drawn.groups));
    }
  }
  const hierLabels = labels(document, pins, branches);
  for (const l of hierLabels) walls.push({ x: l.side === "right" ? l.at.x : l.at.x - l.w, y: l.at.y - GRID, w: l.w, h: GRID });

  const isStored = (id: string) => {
    const at = document.layout?.[id];
    return Boolean(at && typeof at.x === "number" && typeof at.y === "number");
  };
  const blocks = harnessBlocks(document, (id, index) => origin(document, id, index), occurrences.length, {
    stored: isStored,
    source: (e) => (e.occ && e.conn
      ? sourceOf({ occ: e.occ, conn: e.conn, subport: e.subport }, pins, branches, hierLabels)?.end ?? null
      : null),
    walls,
  });
  walls.push(...blocks.map(body));
  const linked = blocks.flatMap((block) => block.ports.flatMap((port) => {
    const end = document.harnesses?.find((h) => h.id === port.harness)?.ends.find((e) => e.id === port.end);
    const source = end?.occ && end.conn
      ? sourceOf({ occ: end.occ, conn: end.conn, subport: end.subport }, pins, branches, hierLabels)
      : null;
    return source ? [{ port, source }] : [];
  }));

  const placed = [
    ...connections.map((c) => ({ kind: "wire" as const, c, a: pins.get(connectorKey(c.a.occ, c.a.conn)), b: pins.get(connectorKey(c.b.occ, c.b.conn)) })),
    ...(view?.suggestions ?? []).map((c) => ({ kind: "ghost" as const, c, a: pins.get(connectorKey(c.a.occ, c.a.conn)), b: pins.get(connectorKey(c.b.occ, c.b.conn)) })),
  ].filter((p): p is typeof p & { a: SheetPin; b: SheetPin } => p.a != null && p.b != null);
  const shapeOf = (p: (typeof placed)[number]) =>
    (p.kind === "wire" ? document.layout?.[p.c.id] : undefined) as WireLayout | undefined;
  const linkId = (l: (typeof linked)[number]) => `${l.port.harness}/${l.port.end}`;
  const routes = routeAll(
    [...placed.map((p) => [p.a, p.b] as [SheetPin, SheetPin]),
      ...linked.map((l) => [l.source, { end: l.port.at, side: l.port.side }] as [{ end: Point; side: Side }, { end: Point; side: Side }])],
    [...placed.map((p) => shapeOf(p)?.turnX), ...linked.map((l) => (document.layout?.[linkId(l)] as WireLayout | undefined)?.turnX)],
    walls,
  );

  const wires: SheetWire[] = [];
  const ghosts: SheetGhost[] = [];
  placed.forEach((p, i) => {
    const { points, turnX, blocked } = routes[i];
    const mark = shapeOf(p)?.mark;
    if (p.kind === "wire") {
      wires.push({ id: p.c.id, points, mark: mark ? nearestOn(points, mark) : markOf(points), status: p.c.status, turnX, blocked });
    } else ghosts.push({ key: p.c.key, points, mark: markOf(points), ambiguous: p.c.ambiguous });
  });
  const links: SheetLink[] = linked.map((l, i) => ({
    id: linkId(l), harness: l.port.harness, end: l.port.end, ...routes[placed.length + i],
  }));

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
  // A block also carries its ports' findings (`h1/e1`), so an unbound port marks its block (U-6).
  const ofBlock = (id: string) => {
    let severity = worst.get(id);
    for (const [key, s] of worst) {
      if (key.startsWith(`${id}/`) && severity !== "error") severity = s === "error" ? "error" : severity ?? s;
    }
    return severity;
  };
  for (const b of blocks) {
    const severity = ofBlock(b.id);
    if (severity) markers.push({ item: b.id, severity, at: { x: b.x + b.w, y: b.y } });
  }
  for (const wire of wires) {
    const severity = worst.get(wire.id);
    if (severity) markers.push({ item: wire.id, severity, at: { x: wire.mark.x + 3.81, y: wire.mark.y - 1.27 } });
  }

  const boxes = [...items, ...blocks];
  const xs = [...boxes.map((i) => i.x + i.w + 25.4), ...links.flatMap((l) => l.points.map((p) => p.x + 12.7)), ...wires.flatMap((w) => w.points.map((p) => p.x + 12.7)),
    ...branches.map((g) => Math.max(g.tip.x, g.at.x) + 12.7), ...buses.flatMap((b) => b.entries.map((e) => e.outer + 12.7)), ...hierLabels.map((l) => l.at.x + l.w + 12.7)];
  const ys = [...boxes.map((i) => i.y + i.h + 25.4), ...links.flatMap((l) => l.points.map((p) => p.y + 12.7)), ...wires.flatMap((w) => w.points.map((p) => p.y + 12.7))];
  return {
    items, wires, blocks, links, ghosts, buses, groups: branches, labels: hierLabels, markers,
    page: { w: Math.max(420, up(Math.max(0, ...xs), 10)), h: Math.max(297, up(Math.max(0, ...ys), 10)) },
  };
}

/** How near the bottom-right corner of a harness block or package sheet a press resizes it, mm. */
const GRIP = 1.6;

/** The harness block or package sheet whose resize corner is under `at`. */
export function resizeAt(geometry: SheetGeometry, at: Point): { id: string; x: number; y: number; w: number; h: number } | null {
  const boxes = [...geometry.blocks, ...geometry.items.filter((i) => i.kind === "sheet")];
  for (const b of boxes.reverse()) {
    if (Math.abs(at.x - (b.x + b.w)) <= GRIP && Math.abs(at.y - (b.y + b.h)) <= GRIP) return { id: b.id, x: b.x, y: b.y, w: b.w, h: b.h };
  }
  return null;
}

/** The bus entry under `at`: its connector, pin and sub-port. */
export function entryAt(geometry: SheetGeometry, at: Point): { occ: string; conn: string; pin: string; subport: string | null } | null {
  for (const b of geometry.buses) {
    for (const e of b.entries) {
      const [lo, hi] = [Math.min(b.trunk[1].x, e.outer), Math.max(b.trunk[1].x, e.outer)];
      if (Math.abs(at.y - e.y) < PITCH / 2 && at.x >= lo && at.x <= hi) return { occ: b.occ, conn: b.conn, pin: e.pin, subport: e.subport };
    }
  }
  return null;
}

/** The sub-port tag or column, or export label, under `at`, by id. */
export function annotationAt(geometry: SheetGeometry, at: Point): string | null {
  for (const l of geometry.labels) {
    const { x, y } = l.at;
    const [lo, hi] = l.side === "right" ? [x, x + l.w] : [x - l.w, x];
    if (Math.abs(at.y - y) <= GRID && at.x >= lo && at.x <= hi) return l.id;
  }
  for (const g of geometry.groups) {
    const [lo, hi] = [Math.min(g.at.x, g.tip.x), Math.max(g.at.x, g.tip.x)];
    if (Math.abs(at.y - g.at.y) <= GRID && at.x >= lo - 0.8 && at.x <= hi) return g.id;
    const c = g.column;
    if (c && Math.abs(at.x - c.x) <= 0.8 && at.y >= c.top - 0.8 && at.y <= c.bottom + 0.8) return g.id;
  }
  return null;
}

/** What a harness port can bind under `at`: an export label, a sub-port tag, else a connector pin. */
export function sourceAt(geometry: SheetGeometry, at: Point): Source | null {
  const id = annotationAt(geometry, at);
  const label = id ? geometry.labels.find((l) => l.id === id) : undefined;
  if (label) return { ...label.end, end: labelTip(label), side: label.side };
  const group = id ? geometry.groups.find((g) => g.id === id) : undefined;
  if (group) return { occ: group.occ, conn: group.conn, subport: group.id, end: group.tip, side: group.side };
  const pin = pinAt(geometry, at);
  return pin ? { occ: pin.occ, conn: pin.conn, end: pin.end, side: pin.side } : null;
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

/** Whether `at` is within 0.8 mm of an orthogonal polyline. */
function onPolyline(points: Point[], at: Point): boolean {
  for (let i = 1; i < points.length; i += 1) {
    const [p, q] = [points[i - 1], points[i]];
    const near = p.y === q.y
      ? Math.abs(at.y - p.y) <= 0.8 && at.x >= Math.min(p.x, q.x) - 0.8 && at.x <= Math.max(p.x, q.x) + 0.8
      : Math.abs(at.x - p.x) <= 0.8 && at.y >= Math.min(p.y, q.y) - 0.8 && at.y <= Math.max(p.y, q.y) + 0.8;
    if (near) return true;
  }
  return false;
}

/** The topmost item or wire under `at`: the occurrence body, else a wire's mate mark or run. */
export function itemAt(geometry: SheetGeometry, at: Point): string | null {
  for (const item of [...geometry.items].reverse()) {
    if (at.x >= item.x && at.x <= item.x + item.w && at.y >= item.y && at.y <= item.y + item.h) return item.id;
  }
  for (const wire of [...geometry.wires, ...geometry.ghosts]) {
    if (onPolyline(wire.points, at)) return "id" in wire ? wire.id : wire.key;
  }
  for (const block of [...geometry.blocks].reverse()) {
    if (at.x >= block.x && at.x <= block.x + block.w && at.y >= block.y && at.y <= block.y + block.h) return block.id;
  }
  for (const link of geometry.links) {
    if (onPolyline(link.points, at)) return link.id;
  }
  return null;
}
