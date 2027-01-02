/**
 * Where everything on the system sheet goes, in sheet millimetres.
 *
 * A board or device is a symbol whose pins are its connectors (name = refdes,
 * number = pin count); a package is a hierarchical sheet whose sheet pins are
 * its ports. A b2b connection is an orthogonal wire between two pin ends with
 * the mate mark at its middle. Pure: the renderer and the hit tests share it.
 */
import { patchedLinks } from "../harness/patch";
import { connectorKey, readable, snap, type ConnectionEnd, type ConnectionKind, type DocumentSubport, type Face, type SystemDocument, type SystemView, type ViewConnection, type ViewConnector, type ViewOccurrence } from "../api";
import { busBox, connectorBus, rowsBelow, type SheetBus, type SheetEntry, type SheetGroup } from "./connectors";
import { routeAll, type Box } from "./router";

export type { SheetBus, SheetEntry, SheetGroup };

export const GRID = 1.27;
export const PITCH = 2.54;
export const PIN_LENGTH = 2.54;
export const TEXT = 1.27;
/** Rough advance of one character at `TEXT`: enough to size bodies around their names. */
const CHAR = 0.8;

export type Side = "left" | "right";

/** Where a wire attaches, and the side it leaves from. */
export interface Port {
  end: Point;
  side: Side;
}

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
  /** The side of a stack-through connector a mate takes: with a mate on each, it is drawn once for each. */
  face?: Face;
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
  kind: ConnectionKind;
  points: Point[];
  mark: Point;
  status: string;
  /** Joined pin count. */
  pinCount: number;
  /** Its harness is parted by a patch connector on the way. */
  patched?: boolean;
  /** No path round the bodies: drawn through one, dashed. */
  blocked?: boolean;
  /** It runs where someone put it. */
  held?: boolean;
}

/** A suggested mate, drawn as a ghosted wire until accepted or dismissed. */
interface SheetGhost {
  key: string;
  points: Point[];
  mark: Point;
  ambiguous: boolean;
}

interface SheetMarker {
  item: string;
  at: Point;
  severity: "error" | "warning";
  /** What is wrong with it, in words. */
  about: string[];
}

/** An export: a hierarchical label on a pin or a sub-port branch. */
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
  /** Connectors something is on that their board has not, or not yet. */
  missing: { occ: string; conn: string; at: Point }[];
  /** The worksheet: at least A3 landscape, grown to hold everything. */
  page: { w: number; h: number };
}

export { snap };

function up(value: number, step = PITCH): number {
  return Math.ceil(value / step - 1e-9) * step;
}

/** The line under a block: the part, the board's commit or the package's revision. */
function valueText(occurrence: ViewOccurrence): string {
  const { source } = occurrence;
  if (occurrence.kind === "board") return String(source.commit ?? "").slice(0, 7);
  if (occurrence.kind === "package") return `revision ${source.revision}`;
  return occurrence.connectors[0]?.mpn ?? "";
}

/** Where an occurrence sits: its layout, or a slot in a grid for one never placed. */
function origin(document: SystemDocument, id: string, index: number): Point {
  const at = document.layout?.[id];
  if (at && typeof at.x === "number" && typeof at.y === "number") return { x: at.x, y: at.y };
  return { x: 25.4 + (index % 4) * 76.2, y: 25.4 + Math.floor(index / 4) * 50.8 };
}

/**
 * Each connector's side: towards the partner of its first connection, else by its own
 * number, odd right and even left. Its side depends on no other connector, so connecting,
 * adding or removing one never moves another across.
 */
function sides(occurrence: ViewOccurrence, centres: Map<string, number>, firstLinkByEnd: Map<string, ViewConnection>, stacked: Stacked): Map<string, Side> {
  const out = new Map<string, Side>();
  const here = centres.get(occurrence.id) ?? 0;
  for (const connector of occurrence.connectors) {
    for (const { face, other } of stacked.get(connectorKey(occurrence.id, connector.name)) ?? []) out.set(`${connector.name}\u0000${face}`, (centres.get(other) ?? here) >= here ? "right" : "left");
  }
  for (const connector of occurrence.connectors) {
    const link = firstLinkByEnd.get(connectorKey(occurrence.id, connector.name));
    if (link) {
      const other = link.a.occ === occurrence.id && link.a.conn === connector.name ? link.b.occ : link.a.occ;
      out.set(connector.name, (centres.get(other) ?? here) >= here ? "right" : "left");
    } else {
      out.set(connector.name, Number(/(\d+)\D*$/.exec(connector.name)?.[1] ?? 1) % 2 === 1 ? "right" : "left");
    }
  }
  return out;
}

/** The sides of each stack-through connector something is on, in order, with the block it goes to. Links and exports take the side no mate does. */
type Stacked = Map<string, { face: Face; other: string; free?: boolean }[]>;

function stackedMates(connections: ViewConnection[], exported: readonly ConnectionEnd[]): Stacked {
  const out: Stacked = new Map();
  for (const { a, b, kind, faces } of connections) {
    if (kind !== "mate") continue;
    for (const [end, face, other] of [[a, faces?.a, b.occ], [b, faces?.b, a.occ]] as const) {
      if (!face) continue;
      const key = connectorKey(end.occ, end.conn);
      const on = out.get(key) ?? [];
      if (!on.some((m) => m.face === face)) out.set(key, [...on, { face, other }]);
    }
  }
  const onFree = (end: ConnectionEnd, other: string) => {
    const key = connectorKey(end.occ, end.conn);
    const on = out.get(key);
    if (!end.subport && on?.length === 1) out.set(key, [...on, { face: on[0].face === "top" ? "bottom" : "top", other, free: true }]);
  };
  for (const { a, b, kind } of connections) {
    if (kind !== "link") continue;
    onFree(a, b.occ);
    onFree(b, a.occ);
  }
  for (const end of exported) onFree(end, end.occ);
  return out;
}

/** A connector's row in its block: one, or one for each side of a stacked one. */
interface PinRow { connector: ViewConnector; name: string; side: Side; face?: Face; /** The second row, with nothing hung under it. */ extra?: boolean }

function pinRows(occurrence: ViewOccurrence, side: Map<string, Side>, stacked: Stacked): PinRow[] {
  return occurrence.connectors.flatMap((connector): PinRow[] => {
    const { name } = connector;
    const on = stacked.get(connectorKey(occurrence.id, name)) ?? [];
    if (!on.length) return [{ connector, name, side: side.get(name)! }];
    return on.map(({ face }, i) => ({ connector, name: `${name} ${face}`, face, side: side.get(`${name}\u0000${face}`)!, ...(i ? { extra: true } : {}) }));
  });
}

function widthOf(occurrence: ViewOccurrence, rows: PinRow[]): number {
  const longest = (wanted: Side) => rows.reduce((most, r) => (r.side === wanted ? Math.max(most, r.name.length) : most), 0);
  const pins = (longest("left") + longest("right")) * CHAR + 2 * PITCH;
  return up(Math.max(15.24, pins, occurrence.name.length * CHAR * 1.2));
}

function item(occurrence: ViewOccurrence, at: Point, given: Map<string, Side>, stacked: Stacked, under: (conn: string, pins: ViewOccurrence["connectors"][number]["pins"]) => number): SheetItem {
  const isSheet = occurrence.kind === "package";
  // The first mate's side is the connector's own row, with what hangs under it; the other side has one more row.
  const pinned = pinRows(occurrence, given, stacked);
  const w = widthOf(occurrence, pinned);
  const left = pinned.filter((r) => r.side === "left");
  const right = pinned.filter((r) => r.side === "right");
  // A connector takes a row for itself and one per row hung under it, so its entries never cross the next pin.
  const span = ({ connector: c, extra }: PinRow) => 1 + (extra ? 0 : under(c.name, c.pins));
  const height = (list: typeof left) => list.reduce((sum, r) => sum + span(r), 0);
  const rows = Math.max(1, height(left), height(right));
  const h = PITCH * (rows + 1);
  const pins: SheetPin[] = [];
  for (const [list, s] of [[left, "left"], [right, "right"]] as const) {
    let row = 0;
    list.forEach((entry) => {
      const { connector, name, face } = entry;
      row += 1;
      const y = at.y + PITCH * row;
      row += span(entry) - 1;
      const edge = s === "left" ? at.x : at.x + w;
      const stub = isSheet ? 0 : PIN_LENGTH;
      pins.push({
        occ: occurrence.id, conn: connector.name, side: s, name, ...(face ? { face } : {}), number: String(connector.pinCount),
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
export function route(a: Port, b: Port): Point[] {
  const p1 = stubOf(a);
  const p2 = stubOf(b);
  const mx = snap((p1.x + p2.x) / 2);
  const points = [a.end, p1, { x: mx, y: p1.y }, { x: mx, y: p2.y }, p2, b.end];
  return points.filter((p, i) => i === 0 || p.x !== points[i - 1].x || p.y !== points[i - 1].y);
}

function stubOf(pin: Port): Point {
  return { x: pin.end.x + (pin.side === "right" ? PITCH : -PITCH), y: pin.end.y };
}

const hits = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** What a wire's mark and id cover, and with the warning beside it. */
const MARK: Box = { x: -2, y: -2.3, w: 4, h: 3.2 };
const MARK_WARNED: Box = { x: -2, y: -4.2, w: 8.8, h: 5.1 };
const placedAt = (box: Box, at: Point): Box => ({ ...box, x: at.x + box.x, y: at.y + box.y });

/**
 * Each wire's mark and id sit on its longest horizontal run, at the middle or as near it as
 * keeps clear of the other wires and of the marks before it.
 */
function marksOf(routes: Point[][]): Point[] {
  const lines = routes.map((points) => points.slice(1).map((q, i): Box => {
    const p = points[i];
    return { x: Math.min(p.x, q.x) - 0.1, y: Math.min(p.y, q.y) - 0.1, w: Math.abs(q.x - p.x) + 0.2, h: Math.abs(q.y - p.y) + 0.2 };
  }));
  const bboxes = lines.map((segs): Box | null => {
    if (!segs.length) return null;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const s of segs) {
      if (s.x < x0) x0 = s.x;
      if (s.y < y0) y0 = s.y;
      if (s.x + s.w > x1) x1 = s.x + s.w;
      if (s.y + s.h > y1) y1 = s.y + s.h;
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  });
  const taken: Box[] = [];
  return routes.map((points, n) => {
    const runs = points.slice(1).flatMap((q, i) => (q.y === points[i].y ? [{ from: Math.min(q.x, points[i].x), to: Math.max(q.x, points[i].x), y: q.y }] : []))
      .sort((p, q) => (q.to - q.from) - (p.to - p.from));
    if (!runs.length) return points[0];
    const middle = { x: (runs[0].from + runs[0].to) / 2, y: runs[0].y };
    const free = (at: Point) => {
      const [mark, warned] = [placedAt(MARK, at), placedAt(MARK_WARNED, at)];
      for (let i = 0; i < taken.length; i += 1) if (hits(taken[i], warned)) return false;
      for (let m = 0; m < lines.length; m += 1) {
        if (m === n) continue;
        const bb = bboxes[m];
        if (!bb || !hits(bb, mark)) continue;
        const segs = lines[m];
        for (let s = 0; s < segs.length; s += 1) if (hits(segs[s], mark)) return false;
      }
      return true;
    };
    const spots = runs.flatMap(({ from, to, y }) => {
      const x = (from + to) / 2;
      const reach = Math.max(0, Math.floor(((to - from) / 2 - 2) / GRID));
      return Array.from({ length: 2 * reach + 1 }, (_, i) => ({ x: x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * GRID, y }));
    });
    const at = spots.find(free) ?? middle;
    taken.push(placedAt(MARK_WARNED, at));
    return at;
  });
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

export function sheetGeometry(document: SystemDocument, view: SystemView | undefined): SheetGeometry {
  const patched = patchedLinks(document);
  const occurrences = view?.occurrences ?? (document.occurrences ?? []).map((o) => ({ ...o, status: "pending", connectors: [] }));
  const connections = view?.connections ?? [];
  const firstLinkByEnd = new Map<string, ViewConnection>();
  for (const c of connections) {
    const ka = connectorKey(c.a.occ, c.a.conn);
    const kb = connectorKey(c.b.occ, c.b.conn);
    if (!firstLinkByEnd.has(ka)) firstLinkByEnd.set(ka, c);
    if (!firstLinkByEnd.has(kb)) firstLinkByEnd.set(kb, c);
  }
  const stacked = stackedMates(connections, (document.exports ?? []).map((e) => e.end));
  const origins = new Map(occurrences.map((o, i) => [o.id, origin(document, o.id, i)]));
  const centres = new Map([...origins].map(([id, at]) => [id, at.x]));
  const isOpen = (occ: string, conn: string) => (document.layout?.[occ]?.unfolded ?? []).includes(conn);
  const subportsOf = new Map<string, DocumentSubport[]>();
  for (const sp of document.subports ?? []) {
    const key = connectorKey(sp.occ, sp.conn);
    subportsOf.set(key, [...(subportsOf.get(key) ?? []), sp]);
  }
  const items = occurrences.map((o) => item(o, origins.get(o.id)!, sides(o, centres, firstLinkByEnd, stacked), stacked,
    (conn, pins) => rowsBelow(pins, subportsOf.get(connectorKey(o.id, conn)) ?? [], isOpen(o.id, conn))));
  const allPins = items.flatMap((i) => i.pins);
  // A connector drawn twice goes by its first row.
  const pins = new Map([...allPins].reverse().map((p) => [connectorKey(p.occ, p.conn), p] as const));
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
  /** The row of a stacked connector that no mate takes. */
  const freeRow = (end: ConnectionEnd) => {
    const face = stacked.get(connectorKey(end.occ, end.conn))?.find((s) => s.free)?.face;
    return face && allPins.find((p) => p.occ === end.occ && p.conn === end.conn && p.face === face);
  };
  const hierLabels = labels(document, new Map([...pins].map(([key, pin]) => [key, freeRow(pin) ?? pin])), branches);
  for (const l of hierLabels) walls.push({ x: l.side === "right" ? l.at.x : l.at.x - l.w, y: l.at.y - GRID, w: l.w, h: GRID });

  // Wires keep off every pin, connected or not.
  for (const pin of allPins) {
    if (pin.side === "right") walls.push({ x: pin.end.x - PIN_LENGTH, y: pin.end.y, w: PIN_LENGTH, h: 0 });
    else walls.push({ x: pin.end.x, y: pin.end.y, w: PIN_LENGTH, h: 0 });
  }

  /** Where a connection ends. One whose connector the board no longer has ends on the block, under the connector's name. */
  const missing: SheetGeometry["missing"] = [];
  const portOf = (end: ConnectionEnd, face?: Face): Port | undefined => {
    const first = pins.get(connectorKey(end.occ, end.conn));
    if (face) {
      const own = allPins.find((p) => p.occ === end.occ && p.conn === end.conn && p.face === face);
      // An export's label is on the free side, if there is one.
      if (own && (own !== first || freeRow(end))) return own;
    } else if (!end.subport && !hierLabels.some((l) => !l.end.subport && l.end.occ === end.occ && l.end.conn === end.conn)) {
      const own = freeRow(end);
      if (own) return own;
    }
    const at = attachment(end, pins, branches, hierLabels);
    if (at) return at;
    const box = items.find((i) => i.id === end.occ);
    if (!box) return undefined;
    const known = missing.find((m) => m.occ === end.occ && m.conn === end.conn);
    if (known) return { end: known.at, side: "right" };
    const point = { x: snap(box.x + box.w) + PITCH, y: snap(box.y + box.h) + GRID * (1 + missing.filter((m) => m.occ === end.occ).length) };
    missing.push({ occ: end.occ, conn: end.conn, at: point });
    return { end: point, side: "right" };
  };

  const placed = [
    ...connections.map((c) => ({ kind: "wire" as const, c, a: portOf(c.a, c.faces?.a), b: portOf(c.b, c.faces?.b) })),
    ...(view?.suggestions ?? []).map((c) => ({ kind: "ghost" as const, c, a: pins.get(connectorKey(c.a.occ, c.a.conn)), b: pins.get(connectorKey(c.b.occ, c.b.conn)) })),
  ].filter((p): p is typeof p & { a: Port; b: Port } => p.a != null && p.b != null);
  const routes = routeAll(placed.map((p) => [p.a, p.b]), walls, placed.map((p) => (p.kind === "wire" ? document.layout?.[p.c.id]?.route : undefined)))
    .map((found, i) => found ?? { points: route(placed[i].a, placed[i].b), blocked: true, held: false });
  const marks = marksOf(routes.map((r) => r.points));

  const wires: SheetWire[] = [];
  const ghosts: SheetGhost[] = [];
  placed.forEach((p, i) => {
    const { points, blocked, held } = routes[i];
    if (p.kind === "wire") {
      wires.push({
        id: p.c.id,
        kind: p.c.kind,
        points,
        mark: marks[i],
        status: p.c.status,
        pinCount: p.c.pins.length,
        ...(patched.has(p.c.id) ? { patched: true } : {}),
        blocked,
        held,
      });
    } else ghosts.push({ key: p.c.key, points, mark: marks[i], ambiguous: p.c.ambiguous });
  });

  const worst = new Map<string, "error" | "warning">();
  const said = new Map<string, string[]>();
  for (const finding of view?.findings ?? []) {
    if (finding.accepted || (finding.severity !== "error" && finding.severity !== "warning")) continue;
    for (const id of finding.items) {
      if (worst.get(id) !== "error") worst.set(id, finding.severity);
      said.set(id, [...(said.get(id) ?? []), readable(finding)]);
    }
  }
  const markers: SheetMarker[] = [];
  for (const i of items) {
    const severity = worst.get(i.id);
    if (severity) markers.push({ item: i.id, severity, about: said.get(i.id)!, at: { x: i.x + i.w, y: i.y } });
  }
  for (const wire of wires) {
    const severity = worst.get(wire.id);
    if (severity) markers.push({ item: wire.id, severity, about: said.get(wire.id)!, at: { x: wire.mark.x + 3.81, y: wire.mark.y - 1.27 } });
  }

  const boxes = items;
  const xs = [...boxes.map((i) => i.x + i.w + 25.4), ...wires.flatMap((w) => w.points.map((p) => p.x + 12.7)),
    ...branches.map((g) => Math.max(g.tip.x, g.at.x) + 12.7), ...buses.flatMap((b) => b.entries.map((e) => e.outer + 12.7)), ...hierLabels.map((l) => l.at.x + l.w + 12.7)];
  const ys = [...boxes.map((i) => i.y + i.h + 25.4), ...wires.flatMap((w) => w.points.map((p) => p.y + 12.7))];
  return {
    items, wires, ghosts, buses, groups: branches, labels: hierLabels, markers, missing,
    page: { w: Math.max(420, up(Math.max(0, ...xs), 10)), h: Math.max(297, up(Math.max(0, ...ys), 10)) },
  };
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

/** The connector whose name, inside its block, is under `at`. */
export function nameAt(geometry: SheetGeometry, at: Point): SheetPin | null {
  for (const item of geometry.items) {
    if (at.x < item.x || at.x > item.x + item.w) continue;
    for (const pin of item.pins) {
      const edge = pin.side === "right" ? item.x + item.w : item.x;
      if (Math.abs(at.y - pin.end.y) <= PITCH / 2 && Math.abs(at.x - edge) <= pin.name.length * CHAR + PITCH) return pin;
    }
  }
  return null;
}

/** A connection end drawn on the sheet, and where its wire attaches. */
export interface Source extends Port {
  occ: string;
  conn: string;
  subport?: string | null;
}

function labelTip(label: SheetLabel): Point {
  return { x: label.at.x + (label.side === "right" ? label.w : -label.w), y: label.at.y };
}

/** Where a wire to `end` attaches: its export's label tip, else its sub-port branch, else its pin. */
function attachment(end: ConnectionEnd, pins: Map<string, SheetPin>, branches: SheetGroup[], hier: SheetLabel[]): Port | null {
  const label = hier.find((l) => l.end.occ === end.occ && l.end.conn === end.conn && (l.end.subport ?? null) === (end.subport ?? null));
  if (label) return { end: labelTip(label), side: label.side };
  const branch = end.subport ? branches.find((g) => g.id === end.subport) : undefined;
  if (branch) return { end: branch.tip, side: branch.side };
  return pins.get(connectorKey(end.occ, end.conn)) ?? null;
}

/** What a wire can start or end on under `at`: an export label, a sub-port, else a connector pin. */
export function sourceAt(geometry: SheetGeometry, at: Point, radius?: number): Source | null {
  const id = annotationAt(geometry, at);
  const label = geometry.labels.find((l) => l.id === id);
  if (label) return { ...label.end, end: labelTip(label), side: label.side };
  const group = geometry.groups.find((g) => g.id === id);
  if (group) return { occ: group.occ, conn: group.conn, subport: group.id, end: group.tip, side: group.side };
  const pin = pinAt(geometry, at, radius);
  return pin ? { occ: pin.occ, conn: pin.conn, end: pin.end, side: pin.side } : null;
}

/** The pin whose end is within `radius` of `at`, if any. */
function pinAt(geometry: SheetGeometry, at: Point, radius = GRID): SheetPin | null {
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

/** Whether `at` is within 1.1 mm of an orthogonal polyline (less than half a lane pitch). */
function onPolyline(points: Point[], at: Point): boolean {
  const tol = 1.1;
  for (let i = 1; i < points.length; i += 1) {
    const [p, q] = [points[i - 1], points[i]];
    const near = p.y === q.y
      ? Math.abs(at.y - p.y) <= tol && at.x >= Math.min(p.x, q.x) - tol && at.x <= Math.max(p.x, q.x) + tol
      : Math.abs(at.x - p.x) <= tol && at.y >= Math.min(p.y, q.y) - tol && at.y <= Math.max(p.y, q.y) + tol;
    if (near) return true;
  }
  return false;
}

/** The topmost item or wire under `at`: the occurrence body, else a wire's mate mark or run. */
export function itemAt(geometry: SheetGeometry, at: Point): string | null {
  for (const item of [...geometry.items].reverse()) {
    if (at.x >= item.x && at.x <= item.x + item.w && at.y >= item.y && at.y <= item.y + item.h) return item.id;
  }
  // The arrow of a problem stands for what it is about.
  const marked = geometry.markers.find((m) => at.x >= m.at.x - 0.3 && at.x <= m.at.x + 3.2 && at.y >= m.at.y - 3.2 && at.y <= m.at.y + 0.3);
  if (marked) return marked.item;
  for (const wire of [...geometry.wires, ...geometry.ghosts]) {
    if (onPolyline(wire.points, at)) return "id" in wire ? wire.id : wire.key;
  }
  return null;
}

/** What the sheet holds, with room round it: the frame Fit shows. */
export function contentBounds(geometry: SheetGeometry): Box {
  const xs = [...geometry.labels.flatMap((l) => [l.at.x, l.at.x + (l.side === "right" ? l.w : -l.w)]), ...geometry.items.flatMap((i) => [i.x, i.x + i.w]), ...geometry.items.flatMap((i) => i.pins.map((p) => p.end.x)),
    ...geometry.buses.flatMap((b) => b.entries.map((e) => e.outer)), ...geometry.groups.map((g) => g.tip.x), ...geometry.wires.flatMap((w) => w.points.map((p) => p.x))];
  const ys = [...geometry.items.flatMap((i) => [i.y - PITCH, i.y + i.h + PITCH]), ...geometry.wires.flatMap((w) => w.points.map((p) => p.y))];
  if (!xs.length) return { x: 0, y: 0, w: geometry.page.w, h: geometry.page.h };
  const [x, y] = [Math.min(...xs) - 2 * PITCH, Math.min(...ys) - PITCH];
  return { x, y, w: Math.max(...xs) + 2 * PITCH - x, h: Math.max(...ys) + PITCH - y };
}
