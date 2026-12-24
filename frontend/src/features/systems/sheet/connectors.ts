/**
 * How a connector with sub-ports, or one drawn open, hangs off its pin.
 *
 * Open (unfolded, or selected): a bus with one entry per pin in pin order; each sub-port is a
 * column of its own beside the net labels, ticked only on its members, so a sub-port may skip pins
 * and interleave with another; its KiCad global label sits on its first member's row.
 * Folded: each sub-port collapses to one global label at its first pin's place and every
 * ungrouped pin keeps its own entry, so nothing on the connector goes missing.
 */
import { spelt, type DocumentSubport, type ViewPin } from "../api";
import type { Point, Side } from "./geometry";

const PITCH = 2.54;
const GRID = 1.27;
const CHAR = 0.8;

/** Sub-port colours in connector order: readable on the white sheet, distinct from KiCad's wire and bus. */
const SUBPORT_COLOURS = ["#2563eb", "#d97706", "#16a34a", "#c026d3", "#0891b2", "#dc2626"];

/** One pin's entry: the 45° entry off the trunk, its wire, and the net label. */
export interface SheetEntry {
  pin: string;
  label: string;
  y: number;
  entry: [Point, Point];
  labelAt: Point;
  /** The outer end of the label: hit tests and the selection band end here. */
  outer: number;
  /** The sub-port the pin belongs to, when the connector is open. */
  subport: string | null;
  colour: string | null;
}

export interface SheetBus {
  occ: string;
  conn: string;
  side: Side;
  open: boolean;
  /** Out of the pin end, then down to the last entry. */
  trunk: Point[];
  entries: SheetEntry[];
}

/** A sub-port: KiCad's global label from `at` to its pointed `tip`, where links and exports attach. */
export interface SheetGroup {
  id: string;
  occ: string;
  conn: string;
  side: Side;
  name: string;
  count: number;
  colour: string;
  at: Point;
  tip: Point;
  w: number;
  /** Open: the spine beside the net labels and a tick per member. */
  column: { x: number; top: number; bottom: number; ticks: { y: number; from: number }[] } | null;
  /** Folded: the 45° entry off the trunk and the wire to the label. */
  stub: [Point, Point, Point] | null;
}

/** The pin numbers of a connector, each once, in its order. */
export function numbers(pins: ViewPin[]): ViewPin[] {
  const seen = new Set<string>();
  return pins.filter((p) => (seen.has(p.number) ? false : (seen.add(p.number), true)));
}

function shortNet(net: string | null): string | null {
  return net ? spelt(net.slice(net.lastIndexOf("/") + 1) || net) : null;
}

type Row = { pin: ViewPin } | { sub: DocumentSubport };

/** The rows under the pin: every pin when open, else the sub-ports and the ungrouped pins in pin order. */
function rowsOf(pins: ViewPin[], subports: DocumentSubport[], open: boolean): Row[] {
  const order = numbers(pins);
  if (open) return order.map((pin) => ({ pin }));
  if (!subports.length) return [];
  const index = new Map(order.map((p, i) => [p.number, i]));
  const grouped = new Set(subports.flatMap((s) => s.pins));
  const firsts = subports.map((sub) => ({ at: Math.min(...sub.pins.map((n) => index.get(n) ?? Infinity)), row: { sub } as Row }));
  const free = order.flatMap((pin) => (grouped.has(pin.number) ? [] : [{ at: index.get(pin.number)!, row: { pin } as Row }]));
  return [...firsts, ...free].sort((a, b) => a.at - b.at).map((x) => x.row);
}

/** How many rows a connector takes under its own pin. */
export function rowsBelow(pins: ViewPin[], subports: DocumentSubport[], open: boolean): number {
  return rowsOf(pins, subports, open).length;
}

function tagWidth(name: string): number {
  return name.length * CHAR + 2.6;
}

/** The bus and sub-ports of one connector, or null when it is a plain pin. */
export function connectorBus(pin: { occ: string; conn: string; side: Side; end: Point }, pins: ViewPin[],
  subports: DocumentSubport[], open: boolean): { bus: SheetBus; groups: SheetGroup[] } | null {
  const rows = rowsOf(pins, subports, open);
  if (!rows.length) return null;
  const dir = pin.side === "right" ? 1 : -1;
  const trunkX = pin.end.x + dir * PITCH;
  const colour = new Map(subports.map((s, i) => [s.id, SUBPORT_COLOURS[i % SUBPORT_COLOURS.length]]));
  const memberOf = new Map(subports.flatMap((s) => s.pins.map((n) => [n, s] as const)));
  const entries: SheetEntry[] = [];
  const groups: SheetGroup[] = [];
  const base = { occ: pin.occ, conn: pin.conn, side: pin.side };

  rows.forEach((row, i) => {
    const y = pin.end.y + PITCH * (i + 1);
    if ("pin" in row) {
      const sub = open ? memberOf.get(row.pin.number) : undefined;
      const label = shortNet(row.pin.net) ?? (row.pin.name || `#${row.pin.number}`);
      const labelX = trunkX + dir * (GRID + PITCH);
      entries.push({
        pin: row.pin.number, label, y, entry: [{ x: trunkX, y: y - GRID }, { x: trunkX + dir * GRID, y }],
        labelAt: { x: labelX, y }, outer: labelX + dir * label.length * CHAR,
        subport: sub?.id ?? null, colour: sub ? colour.get(sub.id)! : null,
      });
    } else {
      const w = tagWidth(row.sub.name);
      const x = trunkX + dir * 2 * PITCH;
      groups.push({
        ...base, id: row.sub.id, name: row.sub.name, count: row.sub.pins.length, colour: colour.get(row.sub.id)!,
        at: { x, y }, tip: { x: x + dir * w, y }, w, column: null,
        stub: [{ x: trunkX, y: y - GRID }, { x: trunkX + dir * GRID, y }, { x, y }],
      });
    }
  });

  if (open) {
    // One column per sub-port, shortest spans nearest the labels so a longer group's ticks
    // never cross a nested group's spine.
    const far = Math.max(...entries.map((e) => dir * e.outer));
    const spans = subports.flatMap((sub) => {
      const members = entries.filter((e) => e.subport === sub.id);
      return members.length ? [{ sub, members, top: members[0].y, bottom: members[members.length - 1].y, col: 0 }] : [];
    }).sort((p, q) => (p.bottom - p.top) - (q.bottom - q.top) || p.top - q.top);
    const columns: { top: number; bottom: number }[][] = [];
    for (const span of spans) {
      let c = columns.findIndex((taken) => taken.every((t) => span.bottom < t.top - 0.1 || span.top > t.bottom + 0.1));
      if (c < 0) {
        c = columns.length;
        columns.push([]);
      }
      columns[c].push(span);
      span.col = c;
    }
    const tagX = dir * (far + PITCH * (columns.length + 1));
    for (const span of spans.sort((p, q) => p.top - q.top)) {
      const w = tagWidth(span.sub.name);
      groups.push({
        ...base, id: span.sub.id, name: span.sub.name, count: span.sub.pins.length, colour: colour.get(span.sub.id)!,
        at: { x: tagX, y: span.top }, tip: { x: tagX + dir * w, y: span.top }, w, stub: null,
        column: {
          x: dir * (far + PITCH * (span.col + 1)), top: span.top, bottom: span.bottom,
          ticks: span.members.map((e) => ({ y: e.y, from: e.outer + dir * 0.6 })),
        },
      });
    }
  }

  const last = pin.end.y + PITCH * rows.length - GRID;
  const trunk = [pin.end, { x: trunkX, y: pin.end.y }, { x: trunkX, y: last }];
  return { bus: { ...base, open, trunk, entries }, groups };
}

/**
 * What a connector's bus covers, as walls for the router: the trunk, a band per row from the
 * trunk to its label or tag end (text sits above its row), and the open columns. The pin's own
 * row stays clear, and so does each row past its end, so a link leaves a tag straight out.
 */
export function busBox(bus: SheetBus, groups: SheetGroup[]): { x: number; y: number; w: number; h: number }[] {
  const span = (a: number, b: number, y0: number, y1: number) => ({ x: Math.min(a, b), y: y0, w: Math.abs(b - a), h: y1 - y0 });
  const trunkX = bus.trunk[1].x;
  const out = [span(trunkX, trunkX, bus.trunk[1].y + GRID, bus.trunk[2].y)];
  for (const e of bus.entries) out.push(span(trunkX, e.outer, e.y - GRID, e.y));
  for (const g of groups) {
    out.push(span(trunkX, g.tip.x, g.at.y - GRID, g.at.y));
    if (g.column) out.push(span(trunkX, g.column.x, g.column.top - GRID, g.column.bottom));
  }
  return out;
}
