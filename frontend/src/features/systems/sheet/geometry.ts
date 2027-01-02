/**
 * Where everything on the system sheet goes, in sheet millimetres.
 *
 * A board or device is a symbol whose pins are its connectors (name = refdes,
 * number = pin count); a package is a hierarchical sheet whose sheet pins are
 * its ports. A b2b connection is an orthogonal wire between two pin ends with
 * the mate mark at its middle. Pure: the renderer and the hit tests share it.
 */
import { patchedLinks } from "../harness/patch";
import { connectionName, connectorKey, readable, snap, type ConnectionEnd, type ConnectionKind, type DocumentSubport, type Face, type SystemDocument, type SystemView, type Via, type ViewConnection, type ViewConnector, type ViewOccurrence } from "../api";
import { busBox, connectorBus, rowsOf, type Row, type SheetBus, type SheetEntry, type SheetGroup } from "./connectors";
import { CLEAR, routeAll, type Box } from "./router";

export type { SheetBus, SheetEntry, SheetGroup };

export const GRID = 1.27;
export const PITCH = 2.54;
export const PIN_LENGTH = 2.54;
export const TEXT = 1.27;
/** Rough advance of one character at `TEXT`: enough to size bodies around their names. */
const CHAR = 0.8;
/** A block's name, and a pin's and a wire's. */
export const NAME = 1.7;
export const PIN_NAME = 1.4;

/** How wide each letter of KiCad's stroke font is, in thousandths of its size. */
const ADVANCE = new Map(([
  [244, "`"], [305, "!',.:;Iij"], [335, "l"], [366, "^ft"], [396, "r"], [427, "()[]{}\\"], [457, "~"], [488, " \"*JT_vy"], [518, "Lksxz"],
  [549, "?AFVYce"], [579, "Eabdghnopqu"], [610, "$0123456789SXZ|"], [640, "#BCDGKPR"], [670, "/HNOQUw"], [731, "%MW"], [792, "&+-<=>"], [823, "@"], [853, "m"],
] as const).flatMap(([width, letters]) => [...letters].map((c) => [c, width] as const)));

/** How wide `text` is on the sheet; the bold letters are set a little closer. */
export function textWidth(text: string, size: number, bold = true): number {
  let sum = 0;
  for (const c of text) sum += ADVANCE.get(c) ?? (c > "\u2e7f" ? 1100 : 670);
  return (sum / 1000) * size * (bold ? 0.9375 : 1);
}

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
  /** Something is on it, a mate, a link, a sub-port or an export, or its pins are shown. */
  used?: boolean;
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
  /** The middle of the triangle. */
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
  /** The paper: it closes round what is drawn. */
  page: Box;
}

export { snap };

function up(value: number, step = PITCH): number {
  return Math.ceil(value / step - 1e-9) * step;
}

/** From the paper's edge to its frame, and the title block in the frame's corner. */
export const FRAME = 5;
export const TITLE = { w: 62, h: 9.4 };
/** From what is drawn to the paper's edge. */
const MARGIN = 15.24;
const LEAST_W = 140;
/** The paper lies on its side, neither squarer nor longer than this. */
const RATIO = [1.3, 1.55] as const;

/** A landscape sheet round what is drawn, with room for the title block under it. */
function paper(items: readonly SheetItem[], wires: readonly { points: Point[] }[], branches: SheetGeometry["groups"], buses: SheetGeometry["buses"], hierLabels: SheetGeometry["labels"]): Box {
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
  const add = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };
  for (const i of items) {
    add(i.x, i.y - PITCH);
    add(i.x + Math.max(i.w, textWidth(i.name, NAME)), i.y + i.h + PITCH);
    for (const p of i.pins) add(p.end.x, p.end.y);
  }
  for (const w of wires) for (const p of w.points) add(p.x, p.y);
  for (const g of branches) add(g.tip.x, g.at.y);
  for (const b of buses) for (const e of b.entries) add(e.outer, e.y);
  for (const l of hierLabels) add(labelTip(l).x, l.at.y);
  if (minX === Infinity) [minX, minY, maxX, maxY] = [0, 0, 0, 0];
  // In steps, so that a small move leaves the paper as it is.
  const [left, top] = [-up(MARGIN - minX, 5), -up(MARGIN - minY, 5)];
  const [right, bottom] = [up(maxX + MARGIN, 5), up(maxY + MARGIN + TITLE.h, 5)];
  const w = Math.max(right - left, LEAST_W, (bottom - top) * RATIO[0]);
  const h = Math.max(bottom - top, w / RATIO[1]);
  return { x: left - (w - (right - left)) / 2, y: top - (h - (bottom - top)) / 2, w, h };
}

/** Half a problem's triangle, and the room it takes beside a name. */
const TRIANGLE = 0.9;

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
interface PinRow { connector: ViewConnector; name: string; side: Side; used: boolean; face?: Face; /** The second row, with nothing hung under it. */ extra?: boolean }

function pinRows(occurrence: ViewOccurrence, side: Map<string, Side>, stacked: Stacked, used: ReadonlySet<string>): PinRow[] {
  return occurrence.connectors.flatMap((connector): PinRow[] => {
    const { name } = connector;
    const on = stacked.get(connectorKey(occurrence.id, name)) ?? [];
    if (!on.length) return [{ connector, name, side: side.get(name)!, used: used.has(connectorKey(occurrence.id, name)) }];
    return on.map(({ face }, i) => ({ connector, name: `${name} ${face}`, face, used: true, side: side.get(`${name}\u0000${face}`)!, ...(i ? { extra: true } : {}) }));
  });
}

function widthOf(occurrence: ViewOccurrence, rows: PinRow[]): number {
  const longest = (wanted: Side) => rows.reduce((most, r) => (r.side === wanted ? Math.max(most, r.name.length) : most), 0);
  const pins = (longest("left") + longest("right")) * CHAR + 2 * PITCH;
  return up(Math.max(15.24, pins, occurrence.name.length * CHAR * 1.2));
}

function item(occurrence: ViewOccurrence, at: Point, given: Map<string, Side>, stacked: Stacked, used: ReadonlySet<string>, under: (conn: string, pins: ViewOccurrence["connectors"][number]["pins"]) => number): SheetItem {
  const isSheet = occurrence.kind === "package";
  // The first mate's side is the connector's own row, with what hangs under it; the other side has one more row.
  const pinned = pinRows(occurrence, given, stacked, used);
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
      const { connector, name, face, used: taken } = entry;
      row += 1;
      const y = at.y + PITCH * row;
      row += span(entry) - 1;
      const edge = s === "left" ? at.x : at.x + w;
      const stub = isSheet ? 0 : PIN_LENGTH;
      pins.push({
        occ: occurrence.id, conn: connector.name, side: s, name, ...(face ? { face } : {}), ...(taken ? { used: true } : {}), number: String(connector.pinCount),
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

/** What a wire's mark and id cover, and with the warning beside it: no taller than the row above it is far. */
const MARK: Box = { x: -3, y: -2.35, w: 6, h: 3.2 };
const MARK_WARNED: Box = { x: -3, y: -2.35, w: 8.6, h: 3.2 };

/** A wire's id and its count of pins, above its line: the text, how wide it is and how far up it stands. */
export function wireText(wire: Pick<SheetWire, "id" | "kind" | "pinCount" | "patched">): { id: string; count: string; idWidth: number; width: number; lift: number } {
  const id = connectionName(wire.id);
  const count = wire.kind === "link" && wire.pinCount ? String(wire.pinCount) : "";
  const idWidth = textWidth(id, PIN_NAME);
  return { id, count, idWidth, width: idWidth + (count ? 0.7 + textWidth(count, PIN_NAME, false) : 0), lift: wire.kind === "link" && !wire.patched ? 0.85 : 1.2 };
}

interface MarkSeg {
  wire: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * Each wire's mark and id sit on its longest horizontal run, at the middle or as near it as
 * keeps clear of the other wires and of the marks before it.
 */
function marksOf(routes: Point[][]): Point[] {
  const hBuckets = new Map<number, MarkSeg[]>();
  const vBuckets = new Map<number, MarkSeg[]>();
  const otherSegs: MarkSeg[] = [];
  const pushBucket = (map: Map<number, MarkSeg[]>, key: number, seg: MarkSeg) => {
    let list = map.get(key);
    if (!list) { list = []; map.set(key, list); }
    list.push(seg);
  };

  for (let m = 0; m < routes.length; m += 1) {
    const points = routes[m];
    for (let i = 1; i < points.length; i += 1) {
      const p = points[i - 1];
      const q = points[i];
      const x0 = Math.min(p.x, q.x) - 0.1;
      const y0 = Math.min(p.y, q.y) - 0.1;
      const x1 = x0 + (Math.abs(q.x - p.x) + 0.2);
      const y1 = y0 + (Math.abs(q.y - p.y) + 0.2);
      const seg: MarkSeg = { wire: m, x0, y0, x1, y1 };
      if (p.y === q.y) pushBucket(hBuckets, Math.floor(p.y / 5), seg);
      else if (p.x === q.x) pushBucket(vBuckets, Math.floor(p.x / 5), seg);
      else otherSegs.push(seg);
    }
  }

  const takenBuckets = new Map<number, [number, number, number, number][]>();
  const out: Point[] = new Array(routes.length);

  for (let n = 0; n < routes.length; n += 1) {
    const points = routes[n];
    const runs: { from: number; to: number; y: number }[] = [];
    for (let i = 1; i < points.length; i += 1) {
      const p = points[i - 1];
      const q = points[i];
      if (q.y === p.y) runs.push({ from: Math.min(q.x, p.x), to: Math.max(q.x, p.x), y: q.y });
    }
    if (!runs.length) {
      out[n] = points[0];
      continue;
    }
    runs.sort((p, q) => (q.to - q.from) - (p.to - p.from));
    const middle = { x: (runs[0].from + runs[0].to) / 2, y: runs[0].y };

    const free = (cx: number, cy: number): boolean => {
      const wx0 = cx + MARK_WARNED.x;
      const wy0 = cy + MARK_WARNED.y;
      const wx1 = wx0 + MARK_WARNED.w;
      const wy1 = wy0 + MARK_WARNED.h;
      const tb0 = Math.floor(wy0 / 8);
      const tb1 = Math.floor(wy1 / 8);
      for (let b = tb0; b <= tb1; b += 1) {
        const list = takenBuckets.get(b);
        if (!list) continue;
        for (let i = 0; i < list.length; i += 1) {
          const t = list[i];
          if (t[0] < wx1 && wx0 < t[2] && t[1] < wy1 && wy0 < t[3]) return false;
        }
      }
      const mx0 = cx + MARK.x;
      const my0 = cy + MARK.y;
      const mx1 = mx0 + MARK.w;
      const my1 = my0 + MARK.h;
      const hb0 = Math.floor((my0 - 0.2) / 5);
      const hb1 = Math.floor((my1 + 0.2) / 5);
      for (let b = hb0; b <= hb1; b += 1) {
        const list = hBuckets.get(b);
        if (!list) continue;
        for (let i = 0; i < list.length; i += 1) {
          const s = list[i];
          if (s.wire !== n && s.x0 < mx1 && mx0 < s.x1 && s.y0 < my1 && my0 < s.y1) return false;
        }
      }
      const vb0 = Math.floor((mx0 - 0.2) / 5);
      const vb1 = Math.floor((mx1 + 0.2) / 5);
      for (let b = vb0; b <= vb1; b += 1) {
        const list = vBuckets.get(b);
        if (!list) continue;
        for (let i = 0; i < list.length; i += 1) {
          const s = list[i];
          if (s.wire !== n && s.x0 < mx1 && mx0 < s.x1 && s.y0 < my1 && my0 < s.y1) return false;
        }
      }
      for (let i = 0; i < otherSegs.length; i += 1) {
        const s = otherSegs[i];
        if (s.wire !== n && s.x0 < mx1 && mx0 < s.x1 && s.y0 < my1 && my0 < s.y1) return false;
      }
      return true;
    };

    let at: Point | null = null;
    for (let r = 0; r < runs.length && !at; r += 1) {
      const { from, to, y } = runs[r];
      const x = (from + to) / 2;
      const reach = Math.max(0, Math.floor(((to - from) / 2 - MARK.w / 2) / GRID));
      const count = 2 * reach + 1;
      for (let i = 0; i < count; i += 1) {
        const cx = x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * GRID;
        if (free(cx, y)) { at = { x: cx, y }; break; }
      }
    }
    const chosen = at ?? middle;
    const tx0 = chosen.x + MARK_WARNED.x;
    const ty0 = chosen.y + MARK_WARNED.y;
    const tx1 = tx0 + MARK_WARNED.w;
    const ty1 = ty0 + MARK_WARNED.h;
    const box: [number, number, number, number] = [tx0, ty0, tx1, ty1];
    const tb0 = Math.floor(ty0 / 8);
    const tb1 = Math.floor(ty1 / 8);
    for (let b = tb0; b <= tb1; b += 1) {
      let list = takenBuckets.get(b);
      if (!list) { list = []; takenBuckets.set(b, list); }
      list.push(box);
    }
    out[n] = chosen;
  }
  return out;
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

function buildItems(document: SystemDocument, view: SystemView | undefined) {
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
  const openSet = new Map<string, Set<string>>();
  for (const o of occurrences) {
    const unfolded = document.layout?.[o.id]?.unfolded;
    if (unfolded?.length) openSet.set(o.id, new Set(unfolded));
  }
  const isOpen = (occ: string, conn: string) => openSet.get(occ)?.has(conn) ?? false;
  const subportsOf = new Map<string, DocumentSubport[]>();
  for (const sp of document.subports ?? []) {
    const key = connectorKey(sp.occ, sp.conn);
    const list = subportsOf.get(key);
    if (list) list.push(sp);
    else subportsOf.set(key, [sp]);
  }
  const rowsByConn = new Map<string, Row[]>();
  const used = new Set([...firstLinkByEnd.keys(), ...subportsOf.keys(), ...(document.exports ?? []).map((e) => connectorKey(e.end.occ, e.end.conn))]);
  for (const [occ, conns] of openSet) for (const conn of conns) used.add(connectorKey(occ, conn));
  const items = occurrences.map((o) => item(o, origins.get(o.id)!, sides(o, centres, firstLinkByEnd, stacked), stacked, used,
    (conn, pins) => {
      const key = connectorKey(o.id, conn);
      const subs = subportsOf.get(key);
      const open = isOpen(o.id, conn);
      if (!open && !subs?.length) return 0;
      const rows = rowsOf(pins, subs ?? [], open);
      rowsByConn.set(key, rows);
      return rows.length;
    }));
  return { occurrences, connections, stacked, items, subportsOf, isOpen, rowsByConn };
}

/** Layout boxes and pins alone, without routing wires or aggregating findings. */
export function sheetItems(document: SystemDocument, view: SystemView | undefined): SheetItem[] {
  return buildItems(document, view).items;
}

function sameItemLayout(a: SheetItem, b: SheetItem): boolean {
  if (a.kind !== b.kind || a.name !== b.name || a.value !== b.value
    || a.x !== b.x || a.y !== b.y || a.w !== b.w || a.h !== b.h || a.pins.length !== b.pins.length) return false;
  for (let i = 0; i < a.pins.length; i += 1) {
    const pa = a.pins[i], pb = b.pins[i];
    if (pa.side !== pb.side || pa.end.x !== pb.end.x || pa.end.y !== pb.end.y
      || pa.name !== pb.name || pa.number !== pb.number || pa.mount !== pb.mount || pa.face !== pb.face || pa.used !== pb.used) return false;
  }
  return true;
}

const geometryMeta = new WeakMap<SheetGeometry, {
  findings: SystemView["findings"] | undefined;
  subports: SystemDocument["subports"];
}>();

/** After a wire's id, or before it where a block is in the way. */
function wireMarkerAt(wire: SheetWire, items: readonly SheetItem[]): Point {
  const { width, lift } = wireText(wire);
  const away = width / 2 + 0.4 + TRIANGLE;
  const { x, y } = { x: wire.mark.x + away, y: wire.mark.y - lift - 0.25 };
  const block = items.some((i) => x + TRIANGLE > i.x && x - TRIANGLE < i.x + i.w && y + TRIANGLE > i.y && y - TRIANGLE < i.y + i.h);
  return { x: block ? wire.mark.x - away : x, y };
}

/** After a block's name. */
const itemMarkerAt = (item: SheetItem): Point => ({ x: item.x + textWidth(item.name, NAME) + 0.7 + TRIANGLE, y: item.y - 1.5 });

function buildMarkers(items: SheetItem[], wires: SheetWire[], findings: SystemView["findings"] | undefined): SheetMarker[] {
  const markerTargets = new Set<string>();
  for (const i of items) markerTargets.add(i.id);
  for (const w of wires) markerTargets.add(w.id);

  const worst = new Map<string, "error" | "warning">();
  const said = new Map<string, string[]>();
  for (const finding of findings ?? []) {
    if (finding.accepted || (finding.severity !== "error" && finding.severity !== "warning")) continue;
    let text: string | undefined;
    for (const id of finding.items) {
      if (!markerTargets.has(id)) continue;
      if (worst.get(id) !== "error") worst.set(id, finding.severity);
      if (text === undefined) text = readable(finding);
      const list = said.get(id);
      if (list) list.push(text);
      else said.set(id, [text]);
    }
  }
  const markers: SheetMarker[] = [];
  for (const i of items) {
    const severity = worst.get(i.id);
    const about = severity ? said.get(i.id) : undefined;
    if (severity && about) markers.push({ item: i.id, severity, about, at: itemMarkerAt(i) });
  }
  for (const wire of wires) {
    const severity = worst.get(wire.id);
    const about = severity ? said.get(wire.id) : undefined;
    if (severity && about) markers.push({ item: wire.id, severity, about, at: wireMarkerAt(wire, items) });
  }
  return markers;
}

function markOnLine(points: Point[]): Point {
  let bestLen = -1;
  let best: Point = points[0];
  for (let i = 1; i < points.length; i += 1) {
    const p = points[i - 1], q = points[i];
    if (q.y !== p.y) continue;
    const len = Math.abs(q.x - p.x);
    if (len > bestLen) { bestLen = len; best = { x: (p.x + q.x) / 2, y: q.y }; }
  }
  return best;
}

/** The way a line leaves its end. */
const sideOf = (end: Point, next: Point): Port => ({ end, side: next.x >= end.x ? "right" : "left" });

function samePoint(a: Point, b: Point): boolean {
  return Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6;
}

/** A block with its name above and value below: wires keep off the text too. */
const bodyOf = (b: SheetItem): Box => ({ x: b.x, y: b.y - PITCH, w: Math.max(b.w, Math.max(b.name.length, b.value.length) * CHAR), h: b.h + 2 * PITCH });
/** Whether a line comes nearer to `box` than the router lets it. */
const runsInto = (points: readonly Point[], box: Box) => points.some((q, i) => {
  const p = points[i - 1];
  return p && Math.max(p.x, q.x) > box.x - CLEAR && Math.min(p.x, q.x) < box.x + box.w + CLEAR && Math.max(p.y, q.y) > box.y - CLEAR && Math.min(p.y, q.y) < box.y + box.h + CLEAR;
});
/** Whether two lines share a stretch, or one turns or ends on the other. */
function meet(one: readonly Point[], other: readonly Point[]): boolean {
  const turnsOn = (points: readonly Point[], line: readonly Point[]) => points.some((v) => line.some((q, i) => {
    const p = line[i - 1];
    return p && v.x >= Math.min(p.x, q.x) - 1e-6 && v.x <= Math.max(p.x, q.x) + 1e-6 && v.y >= Math.min(p.y, q.y) - 1e-6 && v.y <= Math.max(p.y, q.y) + 1e-6;
  }));
  return turnsOn(one, other) || turnsOn(other, one);
}

/** What wires keep off: bodies, buses, labels and pins. */
function wallsOf(items: readonly SheetItem[], buses: readonly SheetBus[], groups: readonly SheetGroup[], hierLabels: readonly SheetLabel[]): Box[] {
  const walls: Box[] = items.map(bodyOf);
  for (const bus of buses) walls.push(...busBox(bus, groups.filter((g) => g.occ === bus.occ && g.conn === bus.conn)));
  for (const l of hierLabels) walls.push({ x: l.side === "right" ? l.at.x : l.at.x - l.w, y: l.at.y - GRID, w: l.w, h: GRID });
  // Wires keep off every pin, connected or not.
  for (const pin of items.flatMap((item) => item.pins)) walls.push({ x: pin.side === "right" ? pin.end.x - PIN_LENGTH : pin.end.x, y: pin.end.y, w: PIN_LENGTH, h: 0 });
  return walls;
}

/** On a sheet with this many wires, routing them as a block moves may take longer than a frame. */
const MANY = 60;
const FRAME_MS = 40;
/** How long one wire last took to route on such a sheet. */
let wireMs = 0;
const rough = new WeakSet<SheetGeometry>();
/** Its moved wires are only sketched: to be drawn `settled` once the pointer rests. */
export const isRough = (geometry: SheetGeometry) => rough.has(geometry);

/**
 * Live block drag geometry: keeps every wire whose ends have not moved (including unattached wires and
 * wires of a block dragged back to its start) exactly as it was in `base`, translates wires whose both
 * ends moved together by the same delta, and routes the rest as on a drop, round the blocks and clear of
 * the wires that stay. One a block was moved onto steps aside. Where that takes too long for a frame, it is done
 * only when `settled`. Reflects any mid-drag updates to names, sub-ports, deleted blocks, or findings from
 * `document`/`view`.
 * On drop, the caller switches back to exact `sheetGeometry`.
 */
export function dragSheetGeometry(
  base: SheetGeometry,
  document: SystemDocument,
  view: SystemView | undefined,
  movedIds: ReadonlySet<string>,
  settled = false,
): SheetGeometry {
  const patched = patchedLinks(document);
  const baseMeta = geometryMeta.get(base);
  const subportsSame = baseMeta !== undefined && baseMeta.subports === document.subports;
  const { occurrences, connections, stacked, items: nextItems, subportsOf, isOpen, rowsByConn } = buildItems(document, view);
  const baseItemById = new Map(base.items.map((it) => [it.id, it]));
  const items = nextItems.map((it) => {
    const prev = baseItemById.get(it.id);
    return prev && sameItemLayout(prev, it) ? prev : it;
  });
  const itemById = new Map(items.map((i) => [i.id, i]));

  const allPins = items.flatMap((i) => i.pins);
  const pins = new Map<string, SheetPin>();
  for (let i = allPins.length - 1; i >= 0; i -= 1) {
    const p = allPins[i];
    pins.set(connectorKey(p.occ, p.conn), p);
  }

  // Rebuild buses/groups only when open connectors or subports exist.
  const buses: SheetBus[] = rowsByConn.size === 0 && base.buses.length === 0 ? base.buses : [];
  const branches: SheetGroup[] = rowsByConn.size === 0 && base.groups.length === 0 ? base.groups : [];
  if (rowsByConn.size > 0) {
    const baseBusByKey = new Map(base.buses.map((b) => [connectorKey(b.occ, b.conn), b]));
    const baseGroupsByKey = new Map<string, SheetGroup[]>();
    for (const g of base.groups) {
      const k = connectorKey(g.occ, g.conn);
      const list = baseGroupsByKey.get(k);
      if (list) list.push(g); else baseGroupsByKey.set(k, [g]);
    }
    for (const o of occurrences) {
      const unchangedItem = subportsSame && baseItemById.get(o.id) === itemById.get(o.id);
      for (const c of o.connectors) {
        const key = connectorKey(o.id, c.name);
        const rows = rowsByConn.get(key);
        if (!rows?.length) continue;
        const open = isOpen(o.id, c.name);
        const prevBus = unchangedItem ? baseBusByKey.get(key) : undefined;
        if (prevBus && prevBus.open === open) {
          buses.push(prevBus);
          const prevGroups = baseGroupsByKey.get(key);
          if (prevGroups) branches.push(...prevGroups);
          continue;
        }
        const pin = pins.get(key);
        const drawn = pin && connectorBus(pin, c.pins, subportsOf.get(key) ?? [], open, rows);
        if (!drawn) continue;
        buses.push(drawn.bus);
        branches.push(...drawn.groups);
      }
    }
  }

  const freeRow = (end: ConnectionEnd) => {
    const face = stacked.get(connectorKey(end.occ, end.conn))?.find((s) => s.free)?.face;
    return face && allPins.find((p) => p.occ === end.occ && p.conn === end.conn && p.face === face);
  };
  const hierLabels = document.exports?.length
    ? labels(document, new Map([...pins].map(([key, pin]) => [key, freeRow(pin) ?? pin])), branches)
    : base.labels.length === 0 ? base.labels : [];

  const missing: SheetGeometry["missing"] = [];
  const portOf = (end: ConnectionEnd, face?: Face): Port | undefined => {
    const first = pins.get(connectorKey(end.occ, end.conn));
    if (face) {
      const own = allPins.find((p) => p.occ === end.occ && p.conn === end.conn && p.face === face);
      if (own && (own !== first || freeRow(end))) return own;
    } else if (!end.subport && !hierLabels.some((l) => !l.end.subport && l.end.occ === end.occ && l.end.conn === end.conn)) {
      const own = freeRow(end);
      if (own) return own;
    }
    const at = attachment(end, pins, branches, hierLabels);
    if (at) return at;
    const box = itemById.get(end.occ);
    if (!box) return undefined;
    const known = missing.find((m) => m.occ === end.occ && m.conn === end.conn);
    if (known) return { end: known.at, side: "right" };
    const point = { x: snap(box.x + box.w) + PITCH, y: snap(box.y + box.h) + GRID * (1 + missing.filter((m) => m.occ === end.occ).length) };
    missing.push({ occ: end.occ, conn: end.conn, at: point });
    return { end: point, side: "right" };
  };

  const baseWireById = new Map(base.wires.map((w) => [w.id, w]));
  const wireById = new Map<string, SheetWire>();
  const updatedWireById = new Map<string, SheetWire>();
  const wires: SheetWire[] = [];
  /** What no longer fits its ends. */
  const stretched: { line: SheetWire; a: Port; b: Port; by?: readonly Via[] }[] = [];
  const stretchedGhosts: { line: SheetGhost; a: Port; b: Port }[] = [];
  const wallsWhere = (has: (occ: string) => boolean) => wallsOf(items.filter((i) => has(i.id)), buses.filter((b) => has(b.occ)), branches.filter((g) => has(g.occ)), hierLabels.filter((l) => has(l.end.occ)));
  const carried = wallsWhere((occ) => movedIds.has(occ) && itemById.get(occ) !== baseItemById.get(occ));
  const standing = wallsWhere((occ) => !movedIds.has(occ));
  const shiftedWires: { line: SheetWire; a: Port; b: Port; by?: readonly Via[] }[] = [];
  const stays: SheetWire[] = [];
  for (const c of connections) {
    const prev = baseWireById.get(c.id);
    const a = portOf(c.a, c.faces?.a);
    const b = portOf(c.b, c.faces?.b);
    if (!a || !b) continue;
    const isPatched = patched.has(c.id);
    const metaSame = prev !== undefined
      && prev.kind === c.kind
      && prev.status === c.status
      && prev.pinCount === c.pins.length
      && Boolean(prev.patched) === isPatched;
    if (prev && samePoint(prev.points[0], a.end) && samePoint(prev.points[prev.points.length - 1], b.end) 
      && !(carried.length && (prev.blocked || carried.some((box) => runsInto(prev.points, box))))) {
      const kept: SheetWire = metaSame
        ? prev
        : { ...prev, kind: c.kind, status: c.status, pinCount: c.pins.length, ...(isPatched ? { patched: true } : { patched: undefined }) };
      wires.push(kept);
      stays.push(kept);
      wireById.set(kept.id, kept);
      if (!metaSame) updatedWireById.set(kept.id, kept);
      continue;
    }
    if (prev && movedIds.has(c.a.occ) && movedIds.has(c.b.occ)) {
      const dx = a.end.x - prev.points[0].x;
      const dy = a.end.y - prev.points[0].y;
      const last = prev.points[prev.points.length - 1];
      if (Math.abs((b.end.x - last.x) - dx) < 1e-6 && Math.abs((b.end.y - last.y) - dy) < 1e-6) {
        const points = prev.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
        const shifted: SheetWire = {
          ...prev,
          kind: c.kind,
          status: c.status,
          pinCount: c.pins.length,
          ...(isPatched ? { patched: true } : { patched: undefined }),
          points,
          mark: { x: prev.mark.x + dx, y: prev.mark.y + dy },
        };
        if (!prev.blocked && !standing.some((box) => runsInto(points, box))) {
          shiftedWires.push({ line: shifted, a, b, by: document.layout?.[c.id]?.route });
          wires.push(shifted);
          wireById.set(shifted.id, shifted);
          updatedWireById.set(shifted.id, shifted);
          continue;
        }
      }
    }
    const next: SheetWire = {
      id: c.id,
      kind: c.kind,
      points: [],
      mark: a.end,
      status: c.status,
      pinCount: c.pins.length,
      ...(isPatched ? { patched: true } : {}),
      held: false,
    };
    wires.push(next);
    wireById.set(next.id, next);
    updatedWireById.set(next.id, next);
    stretched.push({ line: next, a, b, by: document.layout?.[c.id]?.route });
  }

  // One carried along may have landed on one that stays.
  for (const wire of shiftedWires) {
    if (!stays.some((w) => meet(w.points, wire.line.points))) continue;
    wire.line.points = [];
    stretched.push(wire);
  }

  const suggestions = view?.suggestions ?? [];
  const ghosts: SheetGhost[] = suggestions.length === 0 && base.ghosts.length === 0 ? base.ghosts : [];
  if (suggestions.length > 0) {
    const baseGhostByKey = new Map(base.ghosts.map((g) => [g.key, g]));
    for (const s of suggestions) {
      const prev = baseGhostByKey.get(s.key);
      const a = pins.get(connectorKey(s.a.occ, s.a.conn));
      const b = pins.get(connectorKey(s.b.occ, s.b.conn));
      if (!a || !b) continue;
      if (prev && samePoint(prev.points[0], a.end) && samePoint(prev.points[prev.points.length - 1], b.end) && !carried.some((box) => runsInto(prev.points, box))) {
        ghosts.push(prev.ambiguous === s.ambiguous ? prev : { ...prev, ambiguous: s.ambiguous });
        continue;
      }
      const ghost: SheetGhost = { key: s.key, points: [], mark: a.end, ambiguous: s.ambiguous };
      ghosts.push(ghost);
      stretchedGhosts.push({ line: ghost, a, b });
    }
  }
  const toRoute = [...stretched, ...stretchedGhosts];
  const sketched = !settled && wires.length >= MANY && wireMs * toRoute.length > FRAME_MS;
  if (toRoute.length) {
    const ends = ({ points }: { points: Point[] }): [Port, Port] => [sideOf(points[0], points[1]), sideOf(points[points.length - 1], points[points.length - 2])];
    // Suggestions go last, as on a drop: a wire does not go round one.
    const still = wires.filter((w) => w.points.length);
    const began = performance.now();
    const routes = sketched ? [] : routeAll(
      [...still.map(ends), ...toRoute.map(({ a, b }): [Port, Port] => [a, b])], wallsOf(items, buses, branches, hierLabels),
      [...still.map(() => undefined), ...stretched.map(({ by }) => by)], still.map((w) => ({ points: w.points })),
    ).slice(still.length);
    if (!sketched && wires.length >= MANY) wireMs = (performance.now() - began) / toRoute.length;
    const lines = toRoute.map(({ a, b }, n) => routes[n] ?? { points: route(a, b), blocked: !sketched, held: false });
    stretched.forEach(({ line }, n) => Object.assign(line, { points: lines[n].points, mark: markOnLine(lines[n].points), blocked: lines[n].blocked, held: lines[n].held }));
    stretchedGhosts.forEach(({ line }, n) => { const { points } = lines[stretched.length + n]; Object.assign(line, { points, mark: markOnLine(points) }); });
  }

  let markers: SheetMarker[];
  if (baseMeta !== undefined && baseMeta.findings === view?.findings) {
    let markersChanged = false;
    const nextMarkers: SheetMarker[] = [];
    for (const m of base.markers) {
      const curItem = itemById.get(m.item);
      if (curItem) {
        if (curItem !== baseItemById.get(m.item)) {
          markersChanged = true;
          nextMarkers.push({ ...m, at: itemMarkerAt(curItem) });
        } else nextMarkers.push(m);
        continue;
      }
      const curWire = wireById.get(m.item);
      if (curWire) {
        // A block can come to lie beside the mark of a wire that stays as it is.
        const at = wireMarkerAt(curWire, items);
        if (at.x !== m.at.x || at.y !== m.at.y) {
          markersChanged = true;
          nextMarkers.push({ ...m, at });
        } else nextMarkers.push(m);
        continue;
      }
      markersChanged = true;
    }
    markers = markersChanged ? nextMarkers : base.markers;
  } else {
    markers = buildMarkers(items, wires, view?.findings);
  }

  const nextMissing = missing.length === 0 && base.missing.length === 0 ? base.missing : missing;

  const result: SheetGeometry = {
    items, wires, ghosts, buses, groups: branches, labels: hierLabels, markers, missing: nextMissing,
    // The paper is cut again on the drop, not under the pointer.
    page: base.page,
  };
  if (sketched) rough.add(result);
  geometryMeta.set(result, { findings: view?.findings, subports: document.subports });
  return result;
}

export function sheetGeometry(document: SystemDocument, view: SystemView | undefined): SheetGeometry {
  const patched = patchedLinks(document);
  const { occurrences, connections, stacked, items, subportsOf, isOpen, rowsByConn } = buildItems(document, view);
  const allPins = items.flatMap((i) => i.pins);
  // A connector drawn twice goes by its first row.
  const pins = new Map<string, SheetPin>();
  for (let i = allPins.length - 1; i >= 0; i -= 1) {
    const p = allPins[i];
    pins.set(connectorKey(p.occ, p.conn), p);
  }
  const buses: SheetBus[] = [];
  const branches: SheetGroup[] = [];
  if (rowsByConn.size > 0) {
    for (const o of occurrences) {
      for (const c of o.connectors) {
        const key = connectorKey(o.id, c.name);
        const rows = rowsByConn.get(key);
        if (!rows?.length) continue;
        const pin = pins.get(key);
        const drawn = pin && connectorBus(pin, c.pins, subportsOf.get(key) ?? [], isOpen(o.id, c.name), rows);
        if (!drawn) continue;
        buses.push(drawn.bus);
        branches.push(...drawn.groups);
      }
    }
  }
  /** The row of a stacked connector that no mate takes. */
  const freeRow = (end: ConnectionEnd) => {
    const face = stacked.get(connectorKey(end.occ, end.conn))?.find((s) => s.free)?.face;
    return face && allPins.find((p) => p.occ === end.occ && p.conn === end.conn && p.face === face);
  };
  const hierLabels = labels(document, new Map([...pins].map(([key, pin]) => [key, freeRow(pin) ?? pin])), branches);
  const walls = wallsOf(items, buses, branches, hierLabels);

  /** Where a connection ends. One whose connector the board no longer has ends on the block, under the connector's name. */
  const missing: SheetGeometry["missing"] = [];
  const itemById = new Map(items.map((i) => [i.id, i]));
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
    const box = itemById.get(end.occ);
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

  const markers = buildMarkers(items, wires, view?.findings);

  const result: SheetGeometry = {
    items, wires, ghosts, buses, groups: branches, labels: hierLabels, markers, missing,
    page: paper(items, [...wires, ...ghosts], branches, buses, hierLabels),
  };
  geometryMeta.set(result, { findings: view?.findings, subports: document.subports });
  return result;
}

// --- Lazy spatial & id index per SheetGeometry (WeakMap keeps SheetGeometry pure and JSON-identical) ---

const HIT_CELL = 25.4;
const HIT_TOL = 1.1;
/** Round a problem's triangle. */
const REACH = TRIANGLE + 0.2;

function hitKey(cx: number, cy: number): number {
  return (cx + 0x400000) * 0x1000000 + (cy + 0x400000);
}

interface WireHitSeg {
  order: number;
  id: string;
  lo: number;
  hi: number;
  coord: number;
}

interface BusBounds {
  bus: SheetBus;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

interface GeometryIndex {
  itemById: Map<string, SheetItem>;
  wireById: Map<string, SheetWire>;
  ghostByKey: Map<string, SheetGhost>;
  labelById: Map<string, SheetLabel>;
  groupById: Map<string, SheetGroup>;
  pinsByConn: Map<string, SheetPin[]>;
  /** Items per spatial cell in reverse z-order (topmost first). */
  itemsByCell: Map<number, SheetItem[]>;
  markersByCell: Map<number, SheetMarker[]>;
  pinsByCell: Map<number, { pin: SheetPin; order: number }[]>;
  wireH: Map<number, WireHitSeg[]>;
  wireV: Map<number, WireHitSeg[]>;
  busBounds: BusBounds[];
}

const indexCache = new WeakMap<SheetGeometry, GeometryIndex>();

function indexOf(geometry: SheetGeometry): GeometryIndex {
  let idx = indexCache.get(geometry);
  if (idx) return idx;

  const itemById = new Map<string, SheetItem>();
  const wireById = new Map<string, SheetWire>();
  const ghostByKey = new Map<string, SheetGhost>();
  const labelById = new Map<string, SheetLabel>();
  const groupById = new Map<string, SheetGroup>();
  const pinsByConn = new Map<string, SheetPin[]>();
  const itemsByCell = new Map<number, SheetItem[]>();
  const markersByCell = new Map<number, SheetMarker[]>();
  const pinsByCell = new Map<number, { pin: SheetPin; order: number }[]>();
  const wireH = new Map<number, WireHitSeg[]>();
  const wireV = new Map<number, WireHitSeg[]>();

  let pinOrder = 0;
  for (let i = 0; i < geometry.items.length; i += 1) {
    const it = geometry.items[i];
    itemById.set(it.id, it);
    for (let j = 0; j < it.pins.length; j += 1) {
      const pin = it.pins[j];
      const key = connectorKey(pin.occ, pin.conn);
      let plist = pinsByConn.get(key);
      if (!plist) { plist = []; pinsByConn.set(key, plist); }
      plist.push(pin);
      const cellId = hitKey(Math.floor(pin.end.x / HIT_CELL), Math.floor(pin.end.y / HIT_CELL));
      let bucket = pinsByCell.get(cellId);
      if (!bucket) { bucket = []; pinsByCell.set(cellId, bucket); }
      bucket.push({ pin, order: pinOrder++ });
    }
  }
  // Insert items in reverse z-order so the first hit in any cell is the topmost item.
  for (let i = geometry.items.length - 1; i >= 0; i -= 1) {
    const it = geometry.items[i];
    const cx0 = Math.floor(it.x / HIT_CELL);
    const cx1 = Math.floor((it.x + it.w) / HIT_CELL);
    const cy0 = Math.floor(it.y / HIT_CELL);
    const cy1 = Math.floor((it.y + it.h) / HIT_CELL);
    for (let cy = cy0; cy <= cy1; cy += 1) {
      for (let cx = cx0; cx <= cx1; cx += 1) {
        const k = hitKey(cx, cy);
        let list = itemsByCell.get(k);
        if (!list) { list = []; itemsByCell.set(k, list); }
        list.push(it);
      }
    }
  }

  for (let i = 0; i < geometry.markers.length; i += 1) {
    const m = geometry.markers[i];
    const cx0 = Math.floor((m.at.x - REACH) / HIT_CELL);
    const cx1 = Math.floor((m.at.x + REACH) / HIT_CELL);
    const cy0 = Math.floor((m.at.y - REACH) / HIT_CELL);
    const cy1 = Math.floor((m.at.y + REACH) / HIT_CELL);
    for (let cy = cy0; cy <= cy1; cy += 1) {
      for (let cx = cx0; cx <= cx1; cx += 1) {
        const k = hitKey(cx, cy);
        let list = markersByCell.get(k);
        if (!list) { list = []; markersByCell.set(k, list); }
        list.push(m);
      }
    }
  }

  const indexLine = (order: number, id: string, points: Point[]) => {
    for (let i = 1; i < points.length; i += 1) {
      const p = points[i - 1];
      const q = points[i];
      if (p.y === q.y) {
        const b = Math.floor(p.y / 5);
        let list = wireH.get(b);
        if (!list) { list = []; wireH.set(b, list); }
        list.push({ order, id, lo: Math.min(p.x, q.x) - HIT_TOL, hi: Math.max(p.x, q.x) + HIT_TOL, coord: p.y });
      } else {
        const b = Math.floor(p.x / 5);
        let list = wireV.get(b);
        if (!list) { list = []; wireV.set(b, list); }
        list.push({ order, id, lo: Math.min(p.y, q.y) - HIT_TOL, hi: Math.max(p.y, q.y) + HIT_TOL, coord: p.x });
      }
    }
  };

  let lineOrder = 0;
  for (let i = 0; i < geometry.wires.length; i += 1) {
    const w = geometry.wires[i];
    wireById.set(w.id, w);
    indexLine(lineOrder++, w.id, w.points);
  }
  for (let i = 0; i < geometry.ghosts.length; i += 1) {
    const g = geometry.ghosts[i];
    ghostByKey.set(g.key, g);
    indexLine(lineOrder++, g.key, g.points);
  }
  for (let i = 0; i < geometry.labels.length; i += 1) labelById.set(geometry.labels[i].id, geometry.labels[i]);
  for (let i = 0; i < geometry.groups.length; i += 1) groupById.set(geometry.groups[i].id, geometry.groups[i]);

  const busBounds: BusBounds[] = [];
  for (let i = 0; i < geometry.buses.length; i += 1) {
    const bus = geometry.buses[i];
    if (!bus.entries.length) continue;
    const tx = bus.trunk[1].x;
    let x0 = tx, x1 = tx;
    for (let j = 0; j < bus.entries.length; j += 1) {
      const o = bus.entries[j].outer;
      if (o < x0) x0 = o;
      if (o > x1) x1 = o;
    }
    busBounds.push({
      bus,
      x0,
      x1,
      y0: bus.entries[0].y - PITCH / 2,
      y1: bus.entries[bus.entries.length - 1].y + PITCH / 2,
    });
  }

  idx = { itemById, wireById, ghostByKey, labelById, groupById, pinsByConn, itemsByCell, markersByCell, pinsByCell, wireH, wireV, busBounds };
  indexCache.set(geometry, idx);
  return idx;
}

export function geometryItem(geometry: SheetGeometry, id: string): SheetItem | undefined {
  return indexOf(geometry).itemById.get(id);
}

export function geometryWire(geometry: SheetGeometry, id: string): SheetWire | undefined {
  return indexOf(geometry).wireById.get(id);
}

export function geometryGhost(geometry: SheetGeometry, key: string): SheetGhost | undefined {
  return indexOf(geometry).ghostByKey.get(key);
}

export function geometryPins(geometry: SheetGeometry, key: string): SheetPin[] {
  return indexOf(geometry).pinsByConn.get(key) ?? [];
}

/** The bus entry under `at`: its connector, pin and sub-port. */
export function entryAt(geometry: SheetGeometry, at: Point): { occ: string; conn: string; pin: string; subport: string | null } | null {
  if (!geometry.buses.length) return null;
  const { busBounds } = indexOf(geometry);
  for (let i = 0; i < busBounds.length; i += 1) {
    const bb = busBounds[i];
    if (at.x < bb.x0 || at.x > bb.x1 || at.y < bb.y0 || at.y > bb.y1) continue;
    const { bus } = bb;
    const entries = bus.entries;
    const tx = bus.trunk[1].x;
    // Entries are sorted by increasing y.
    let lo = 0, hi = entries.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const e = entries[mid];
      if (at.y < e.y - PITCH / 2) hi = mid - 1;
      else if (at.y > e.y + PITCH / 2) lo = mid + 1;
      else {
        const [x0, x1] = tx <= e.outer ? [tx, e.outer] : [e.outer, tx];
        if (Math.abs(at.y - e.y) < PITCH / 2 && at.x >= x0 && at.x <= x1) {
          return { occ: bus.occ, conn: bus.conn, pin: e.pin, subport: e.subport };
        }
        break;
      }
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
  const candidates = indexOf(geometry).itemsByCell.get(hitKey(Math.floor(at.x / HIT_CELL), Math.floor(at.y / HIT_CELL)));
  if (!candidates) return null;
  // Preserve original forward order of items for nameAt.
  for (let i = candidates.length - 1; i >= 0; i -= 1) {
    const it = candidates[i];
    if (at.x < it.x || at.x > it.x + it.w || at.y < it.y || at.y > it.y + it.h) continue;
    for (const pin of it.pins) {
      const edge = pin.side === "right" ? it.x + it.w : it.x;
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
  if (id) {
    const idx = indexOf(geometry);
    const label = idx.labelById.get(id);
    if (label) return { ...label.end, end: labelTip(label), side: label.side };
    const group = idx.groupById.get(id);
    if (group) return { occ: group.occ, conn: group.conn, subport: group.id, end: group.tip, side: group.side };
  }
  const pin = pinAt(geometry, at, radius);
  return pin ? { occ: pin.occ, conn: pin.conn, end: pin.end, side: pin.side } : null;
}

/** The pin whose end is within `radius` of `at`, if any. */
function pinAt(geometry: SheetGeometry, at: Point, radius = GRID): SheetPin | null {
  const { pinsByCell } = indexOf(geometry);
  const cx0 = Math.floor((at.x - radius) / HIT_CELL);
  const cx1 = Math.floor((at.x + radius) / HIT_CELL);
  const cy0 = Math.floor((at.y - radius) / HIT_CELL);
  const cy1 = Math.floor((at.y + radius) / HIT_CELL);
  let best: SheetPin | null = null;
  let distance = radius;
  let bestOrder = -1;
  for (let cy = cy0; cy <= cy1; cy += 1) {
    for (let cx = cx0; cx <= cx1; cx += 1) {
      const list = pinsByCell.get(hitKey(cx, cy));
      if (!list) continue;
      for (let i = 0; i < list.length; i += 1) {
        const entry = list[i];
        const d = Math.hypot(entry.pin.end.x - at.x, entry.pin.end.y - at.y);
        if (d < distance || (d === distance && entry.order > bestOrder)) {
          best = entry.pin;
          distance = d;
          bestOrder = entry.order;
        }
      }
    }
  }
  return best;
}

/** The topmost item or wire under `at`: the occurrence body, else a wire's mate mark or run. */
export function itemAt(geometry: SheetGeometry, at: Point): string | null {
  const idx = indexOf(geometry);
  const cellId = hitKey(Math.floor(at.x / HIT_CELL), Math.floor(at.y / HIT_CELL));

  const items = idx.itemsByCell.get(cellId);
  if (items) {
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (at.x >= item.x && at.x <= item.x + item.w && at.y >= item.y && at.y <= item.y + item.h) return item.id;
    }
  }

  // The triangle of a problem stands for what it is about.
  const markers = idx.markersByCell.get(cellId);
  if (markers) {
    for (let i = 0; i < markers.length; i += 1) {
      const m = markers[i];
      if (Math.abs(at.x - m.at.x) <= REACH && Math.abs(at.y - m.at.y) <= REACH) return m.item;
    }
  }

  let bestOrder = Infinity;
  let bestId: string | null = null;
  const hb0 = Math.floor((at.y - HIT_TOL) / 5);
  const hb1 = Math.floor((at.y + HIT_TOL) / 5);
  for (let b = hb0; b <= hb1; b += 1) {
    const list = idx.wireH.get(b);
    if (!list) continue;
    for (let i = 0; i < list.length; i += 1) {
      const s = list[i];
      if (s.order < bestOrder && Math.abs(at.y - s.coord) <= HIT_TOL && at.x >= s.lo && at.x <= s.hi) {
        bestOrder = s.order;
        bestId = s.id;
      }
    }
  }
  const vb0 = Math.floor((at.x - HIT_TOL) / 5);
  const vb1 = Math.floor((at.x + HIT_TOL) / 5);
  for (let b = vb0; b <= vb1; b += 1) {
    const list = idx.wireV.get(b);
    if (!list) continue;
    for (let i = 0; i < list.length; i += 1) {
      const s = list[i];
      if (s.order < bestOrder && Math.abs(at.x - s.coord) <= HIT_TOL && at.y >= s.lo && at.y <= s.hi) {
        bestOrder = s.order;
        bestId = s.id;
      }
    }
  }
  return bestId;
}
