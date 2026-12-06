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
import { connectorKey, listParents, snap } from "../api";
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

export type PortOrder = { left: string[]; right: string[] };

/** The sheet's two edges as nodes in the first and last layer, one port per parent pin in its order (S5). */
const EDGES = { left: "@left", right: "@right" } as const;

/**
 * The ELK graph for the sheet; node ids are item and block ids, port ids `node|key`. With
 * `parent`, how the parent sheet orders this system's package pins: each export's connector is
 * tied to an edge node in that order, so its label lands on that side in that order.
 */
export function arrangeGraph(document: SystemDocument, geometry: SheetGeometry, fixed: boolean,
  parent?: PortOrder): { graph: ElkNode; offsets: Map<string, Point> } {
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
  if (parent) {
    const exported = new Map((document.exports ?? []).map((e) => [e.name, pinPort.get(connectorKey(e.end.occ, e.end.conn))]));
    for (const side of ["left", "right"] as const) {
      const node = EDGES[side];
      const names = parent[side].filter((n) => exported.get(n));
      if (names.length === 0) continue;
      children.push({
        id: node, width: PITCH, height: PITCH * (names.length + 1),
        layoutOptions: {
          "elk.portConstraints": "FIXED_ORDER",
          "elk.layered.layering.layerConstraint": side === "left" ? "FIRST" : "LAST",
        },
        ports: names.map((n, i) => ({
          id: `${node}|${n}`, width: 0, height: 0, x: side === "left" ? PITCH : 0, y: PITCH * (i + 1),
          layoutOptions: { "elk.port.side": side === "left" ? "EAST" : "WEST", // ELK numbers ports clockwise: down the east side, up the west.
          "elk.port.index": String(side === "left" ? i : names.length - i) },
        })),
      });
      for (const n of names) {
        const pin = exported.get(n)!;
        edges.push(side === "left"
          ? { id: `${node}|${n}|e`, sources: [`${node}|${n}`], targets: [pin] }
          : { id: `${node}|${n}|e`, sources: [pin], targets: [`${node}|${n}`] });
      }
    }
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

interface Laid {
  corners: Map<string, Point>;
  /** Each package sheet's pins by the side and order ELK put them on, top to bottom. */
  ports: Map<string, PortOrder>;
}

/** A laid node's pins by side, top to bottom: a port on the node's left half is a left pin. */
export function portOrder(node: ElkNode): PortOrder {
  const ports = [...(node.ports ?? [])].sort((a, b) => (a.y ?? 0) - (b.y ?? 0));
  const name = (id: string) => id.slice(node.id.length + 1);
  const out: PortOrder = { left: [], right: [] };
  for (const p of ports) out[(p.x ?? 0) < (node.width ?? 0) / 2 ? "left" : "right"].push(name(p.id));
  return out;
}

async function layout(document: SystemDocument, geometry: SheetGeometry, fixed: boolean, parent?: PortOrder): Promise<Laid> {
  const { graph, offsets } = arrangeGraph(document, geometry, fixed, parent);
  // Loaded on first use: the layout engine is large and only Arrange needs it.
  const { default: ELK } = await import("elkjs/lib/elk.bundled.js");
  const laid = await new ELK().layout(graph);
  const sheets = new Set<string>();
  for (const i of geometry.items) if (i.kind === "sheet") sheets.add(i.id);
  const out: Laid = { corners: new Map(), ports: new Map() };
  // Centred on the page when it fits (a small system otherwise sits in the A3 page's corner).
  const x0 = Math.max(ORIGIN, (geometry.page.w - (laid.width ?? 0)) / 2);
  const y0 = Math.max(ORIGIN, (geometry.page.h - (laid.height ?? 0)) / 2);
  for (const n of laid.children ?? []) {
    if (n.id.startsWith("@")) continue;
    const offset = offsets.get(n.id)!;
    out.corners.set(n.id, { x: snap(x0 + (n.x ?? 0) + offset.x), y: snap(y0 + (n.y ?? 0) + offset.y) });
    if (sheets.has(n.id)) out.ports.set(n.id, portOrder(n));
  }
  return out;
}

/**
 * Each symbol's exported pins on the side and in the order the parent sheet draws the package's
 * pins (S5). A connector that is mated or harnessed keeps the side its partner gives.
 */
export function exportedPorts(document: SystemDocument, parent: PortOrder): Map<string, PortOrder> {
  const bound = new Set([
    ...(document.connections ?? []).flatMap((c) => [connectorKey(c.a.occ, c.a.conn), connectorKey(c.b.occ, c.b.conn)]),
    ...(document.harnesses ?? []).flatMap((h) => h.ends.flatMap((e) => (e.occ && e.conn ? [connectorKey(e.occ, e.conn)] : []))),
  ]);
  const packages = new Set<string>();
  for (const o of document.occurrences ?? []) if (o.kind === "package") packages.add(o.id);
  const byName = new Map((document.exports ?? []).map((e) => [e.name, e.end]));
  const out = new Map<string, PortOrder>();
  const placed = new Set<string>();
  for (const side of ["left", "right"] as const) {
    for (const name of parent[side]) {
      const end = byName.get(name);
      if (!end) continue;
      const { occ, conn } = end;
      const key = connectorKey(occ, conn);
      if (packages.has(occ) || bound.has(key) || placed.has(key)) continue;
      placed.add(key);
      const ports = out.get(occ) ?? { left: [], right: [] };
      ports[side].push(conn);
      out.set(occ, ports);
    }
  }
  return out;
}

/**
 * The `set-layout` batch that arranges the sheet: new item and block corners, package pin
 * orders, dragged shapes cleared. Pins and ports take their side from where their partners
 * are, so the first pass lets ELK pick sides and order with free ports and keeps them for
 * package sheets (S5), whose pins the author may order; the second lays out again with every
 * side fixed as the sheet then draws it. With `parent`, exports line up with the parent's pins.
 */
export async function arrangeOps(document: SystemDocument, view: SystemView | undefined,
  parent?: PortOrder): Promise<Record<string, unknown>[]> {
  const exported = parent ? exportedPorts(document, parent) : new Map<string, PortOrder>();
  const pinned: SystemDocument = {
    ...document,
    layout: { ...document.layout, ...Object.fromEntries([...exported].map(([id, ports]) => [id, { ...document.layout?.[id], ports }])) },
  };
  const before = sheetGeometry(pinned, view);
  if (before.items.length + before.blocks.length === 0) return [];
  const rough = await layout(pinned, before, false, parent);
  const entry = (id: string, at: Point) => {
    const { ports: _stale, ...kept } = document.layout?.[id] ?? {};
    const ports = rough.ports.get(id) ?? exported.get(id);
    return { ...kept, ...at, ...(ports ? { ports } : {}) };
  };
  const sided: SystemDocument = {
    ...document,
    layout: { ...document.layout, ...Object.fromEntries([...rough.corners].map(([id, at]) => [id, entry(id, at)])) },
  };
  const { corners } = await layout(sided, sheetGeometry(sided, view), true, parent);
  const items: Record<string, unknown> = Object.fromEntries([...corners].map(([id, at]) => [id, entry(id, at)]));
  const shaped = [...(document.connections ?? []).map((c) => c.id), ...before.links.map((l) => l.id)];
  for (const id of shaped) if (document.layout?.[id]) items[id] = null;
  return [{ op: "set-layout", items }];
}

/** Arrange `systemId`'s sheet, its exports lined up with the first parent sheet that has its package pins arranged (S5). */
export async function arrangeSystem(systemId: string, document: SystemDocument, view: SystemView | undefined): Promise<Record<string, unknown>[]> {
  const parents = document.exports?.length ? (await listParents(systemId)).items : [];
  return arrangeOps(document, view, parents.find((p) => p.ports)?.ports ?? undefined);
}
