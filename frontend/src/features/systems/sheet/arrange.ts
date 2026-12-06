/**
 * Sheet Arrange (S4): lays the system sheet out with ELK Layered, the standard layout for
 * port-based block diagrams. Layers run left to right; each connector pin and harness port
 * keeps its side; harness blocks are nodes between their ends. The result is one `set-layout`
 * batch, so it undoes in one step, and it only runs when the author asks for it.
 *
 * Every node is an occurrence's whole drawing (body, name, value, open buses, sub-ports and
 * export labels) or a harness block, so nothing it moves lands on anything else. Wire and link
 * shapes the author dragged (`turnX`, `mark`) are cleared: they belonged to the old positions.
 */
import type { ElkNode } from "elkjs/lib/elk-api";
import { connectorKey, snap } from "../api";
import type { SystemDocument, SystemView } from "../api";
import { sheetGeometry } from "./geometry";
import type { Point, SheetGeometry, Side } from "./geometry";

const PITCH = 2.54;
const CHAR = 0.8;
/** Where the arranged sheet's top-left node lands, mm. */
const ORIGIN = 25.4;

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const grow = (box: Box, p: Point): Box => ({
  x0: Math.min(box.x0, p.x), y0: Math.min(box.y0, p.y), x1: Math.max(box.x1, p.x), y1: Math.max(box.y1, p.y),
});

/** Each occurrence's drawn extent: its body with name and value, and everything hung on its pins. */
function extents(geometry: SheetGeometry): Map<string, Box> {
  const out = new Map<string, Box>();
  for (const i of geometry.items) {
    const text = Math.max(i.name.length, i.value.length) * CHAR;
    let box: Box = { x0: i.x, y0: i.y - PITCH, x1: i.x + Math.max(i.w, text), y1: i.y + i.h + PITCH };
    for (const p of i.pins) box = grow(box, p.end);
    out.set(i.id, box);
  }
  const add = (occ: string, ...points: Point[]) => {
    const box = out.get(occ);
    if (box) out.set(occ, points.reduce(grow, box));
  };
  for (const b of geometry.buses) {
    add(b.occ, ...b.trunk);
    for (const e of b.entries) add(b.occ, ...e.entry, e.labelAt, { x: e.outer, y: e.y });
  }
  for (const g of geometry.groups) {
    add(g.occ, g.at, g.tip, { x: g.side === "right" ? g.at.x + g.w : g.at.x - g.w, y: g.at.y });
    if (g.column) add(g.occ, { x: g.column.x, y: g.column.top }, { x: g.column.x, y: g.column.bottom });
  }
  for (const l of geometry.labels) {
    add(l.end.occ, l.at, { x: l.side === "right" ? l.at.x + l.w : l.at.x - l.w, y: l.at.y });
  }
  return out;
}

/** The ELK graph for the sheet; node ids are item and block ids, port ids `node|key`. */
export function arrangeGraph(document: SystemDocument, geometry: SheetGeometry, fixed: boolean): { graph: ElkNode; offsets: Map<string, Point> } {
  const constraint = { "elk.portConstraints": fixed ? "FIXED_POS" : "FREE" };
  const boxes = extents(geometry);
  const offsets = new Map<string, Point>();
  const children: ElkNode[] = [];
  const pinPort = new Map<string, string>();
  const sideOf = new Map<string, Side>();
  for (const i of geometry.items) {
    const box = boxes.get(i.id)!;
    offsets.set(i.id, { x: i.x - box.x0, y: i.y - box.y0 });
    children.push({
      id: i.id, width: box.x1 - box.x0, height: box.y1 - box.y0,
      layoutOptions: constraint,
      ports: i.pins.map((p) => {
        const id = `${i.id}|${p.conn}`;
        pinPort.set(connectorKey(p.occ, p.conn), id);
        sideOf.set(id, p.side);
        return {
          id, width: 0, height: 0, x: p.end.x - box.x0, y: p.end.y - box.y0,
          layoutOptions: { "elk.port.side": p.side === "left" ? "WEST" : "EAST" },
        };
      }),
    });
  }
  for (const b of geometry.blocks) {
    const text = Math.max(b.name.length, b.value.length) * CHAR;
    offsets.set(b.id, { x: 0, y: PITCH });
    children.push({
      id: b.id, width: Math.max(b.w, text), height: b.h + 2 * PITCH,
      layoutOptions: constraint,
      ports: b.ports.map((p) => {
        const id = `${b.id}|${p.end}`;
        sideOf.set(id, p.side);
        return {
          id, width: 0, height: 0, x: p.at.x - b.x, y: p.at.y - b.y + PITCH,
          layoutOptions: { "elk.port.side": p.side === "left" ? "WEST" : "EAST" },
        };
      }),
    });
  }
  const edges: NonNullable<ElkNode["edges"]> = [];
  // Layers run left to right, so an edge flows out of the pin drawn on the right into the one
  // drawn on the left: Arrange keeps the side each connection leaves from, as the author drew it.
  const edge = (id: string, a: string, b: string, fallback: boolean) => {
    const [sa, sb] = [sideOf.get(a), sideOf.get(b)];
    const forward = sa === "right" && sb === "left" ? true : sa === "left" && sb === "right" ? false : fallback;
    edges.push({ id, sources: [forward ? a : b], targets: [forward ? b : a] });
  };
  for (const c of document.connections ?? []) {
    const a = pinPort.get(connectorKey(c.a.occ, c.a.conn));
    const b = pinPort.get(connectorKey(c.b.occ, c.b.conn));
    if (a && b) edge(c.id, a, b, true);
  }
  const harnesses = new Map((document.harnesses ?? []).map((h) => [h.id, h]));
  for (const l of geometry.links) {
    const end = harnesses.get(l.harness)?.ends.find((e) => e.id === l.end);
    const source = end?.occ && end.conn ? pinPort.get(connectorKey(end.occ, end.conn)) : undefined;
    if (!source) continue;
    // With nothing to go by, the first end flows into the block and the rest out of it.
    edge(l.id, source, `${l.harness}|${l.end}`, harnesses.get(l.harness)?.ends[0]?.id === l.end);
  }
  return {
    offsets,
    graph: {
      id: "sheet",
      layoutOptions: {
        "elk.algorithm": "layered",
        "elk.direction": "RIGHT",
        "elk.edgeRouting": "ORTHOGONAL",
        "elk.spacing.nodeNode": String(5 * PITCH),
        "elk.layered.spacing.nodeNodeBetweenLayers": String(10 * PITCH),
        "elk.spacing.edgeNode": String(2 * PITCH),
        "elk.spacing.edgeEdge": String(PITCH),
        "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
        "elk.separateConnectedComponents": "true",
        "elk.spacing.componentComponent": String(10 * PITCH),
      },
      children,
      edges,
    },
  };
}

async function layout(document: SystemDocument, geometry: SheetGeometry, fixed: boolean): Promise<Map<string, Point>> {
  const { graph, offsets } = arrangeGraph(document, geometry, fixed);
  // Loaded on first use: the layout engine is large and only Arrange needs it.
  const { default: ELK } = await import("elkjs/lib/elk.bundled.js");
  const laid = await new ELK().layout(graph);
  return new Map((laid.children ?? []).map((n) => {
    const offset = offsets.get(n.id)!;
    return [n.id, { x: snap(ORIGIN + (n.x ?? 0) + offset.x), y: snap(ORIGIN + (n.y ?? 0) + offset.y) }];
  }));
}

/**
 * The `set-layout` batch that arranges the sheet: new item and block corners, dragged shapes
 * cleared. Pins and ports take their side from where their partners are, so the first pass
 * lets ELK pick the order with free ports; the second lays out again with every side fixed as
 * the sheet then draws it.
 */
export async function arrangeOps(document: SystemDocument, view: SystemView | undefined): Promise<Record<string, unknown>[]> {
  const before = sheetGeometry(document, view);
  if (before.items.length + before.blocks.length === 0) return [];
  const withCorners = (corners: Map<string, Point>): SystemDocument => ({
    ...document,
    layout: { ...document.layout, ...Object.fromEntries([...corners].map(([id, at]) => [id, { ...document.layout?.[id], ...at }])) },
  });
  const rough = await layout(document, before, false);
  const sided = withCorners(rough);
  const corners = await layout(sided, sheetGeometry(sided, view), true);
  const items: Record<string, unknown> = Object.fromEntries([...corners].map(([id, at]) => [id, { ...document.layout?.[id], ...at }]));
  const shaped = [...(document.connections ?? []).map((c) => c.id), ...before.links.map((l) => l.id)];
  for (const id of shaped) if (document.layout?.[id]) items[id] = null;
  return [{ op: "set-layout", items }];
}
