import { describe, expect, it } from "vitest";

import type { ItemLayout, SystemDocument, SystemView, ViewConnection, ViewOccurrence } from "../api";
import { arrangeOps } from "./arrange";
import { sheetGeometry } from "./geometry";

function occurrence(id: string, connectors: string[]): ViewOccurrence {
  return {
    id, name: id.toUpperCase(), kind: "board", status: "ready", source: { projectId: id, commit: "0123456789abcdef" },
    connectors: connectors.map((name) => ({ name, mpn: null, mount: "board", pinCount: 4, part: null, pins: [] })),
  };
}

function mate(id: string, a: [string, string], b: [string, string]): ViewConnection {
  return { id, kind: "b2b", a: { occ: a[0], conn: a[1] }, b: { occ: b[0], conn: b[1] }, status: "mapped", basis: "catalog-pair", pair: null, pins: [], unpaired: [] };
}

const occurrences = [occurrence("obc", ["J1", "J2"]), occurrence("eps", ["J1"]), occurrence("com", ["J1"]), occurrence("pay", ["P1"])];
const connections = [mate("m1", ["obc", "J1"], ["eps", "J1"]), mate("m2", ["obc", "J2"], ["com", "J1"])];
const view: SystemView = { systemId: "s", revision: 1, status: "ready", retryAfterSeconds: null, occurrences, connections, findings: [], counts: {} };
// Everything piled at one spot, one wire with a dragged shape.
const piled: Record<string, ItemLayout> = Object.fromEntries(["obc", "eps", "com", "pay", "h1"].map((id) => [id, { x: 50.8, y: 50.8 }]));
const document: SystemDocument = {
  occurrences: occurrences.map((o) => ({ id: o.id, name: o.name, kind: o.kind, source: o.source })) as SystemDocument["occurrences"],
  connections: connections.map(({ id, kind, a, b }) => ({ id, kind, a, b })),
  harnesses: [{ id: "h1", name: "H1", ends: [{ id: "e1", occ: "eps", conn: "J1" }, { id: "e2", occ: "pay", conn: "P1" }], nodes: [], bundles: [], wires: [] }],
  layout: { ...piled, m1: { turnX: 300, mark: { x: 300, y: 0 } }, obc: { x: 50.8, y: 50.8, unfolded: ["J1"] } },
} as SystemDocument;

async function arranged() {
  const ops = await arrangeOps(document, view);
  const items = ops[0].items as Record<string, ItemLayout | null>;
  const layout = { ...document.layout };
  for (const [id, at] of Object.entries(items)) {
    if (at) layout[id] = at;
    else delete layout[id];
  }
  return { ops, items, geometry: sheetGeometry({ ...document, layout }, view) };
}

describe("arrangeOps", () => {
  it("writes one undoable batch: snapped corners for every item and block, dragged shapes cleared, other layout kept", async () => {
    const { ops, items } = await arranged();
    expect(ops).toHaveLength(1);
    expect(ops[0].op).toBe("set-layout");
    expect(Object.keys(items).sort()).toEqual(["com", "eps", "h1", "m1", "obc", "pay"]);
    expect(items.m1).toBeNull();
    expect(items.obc?.unfolded).toEqual(["J1"]);
    for (const id of ["obc", "eps", "com", "pay", "h1"]) {
      const at = items[id]!;
      expect(Math.abs(at.x! / 1.27 - Math.round(at.x! / 1.27))).toBeLessThan(1e-6);
      expect(Math.abs(at.y! / 1.27 - Math.round(at.y! / 1.27))).toBeLessThan(1e-6);
    }
  });

  it("lays the sheet out left to right with nothing overlapping and every wire routed round the bodies", async () => {
    const { geometry } = await arranged();
    const boxes = [...geometry.items, ...geometry.blocks];
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const [a, b] = [boxes[i], boxes[j]];
        const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        expect(apart, `${a.id} / ${b.id}`).toBe(true);
      }
    }
    // Every mate's pins face each other: the pin drawn on the right has its partner to its right.
    const pin = (occ: string, conn: string) => geometry.items.flatMap((i) => i.pins).find((p) => p.occ === occ && p.conn === conn)!;
    for (const c of connections) {
      const [a, b] = [pin(c.a.occ, c.a.conn), pin(c.b.occ, c.b.conn)];
      const [left, right] = a.side === "right" ? [a, b] : [b, a];
      expect(left.side, c.id).toBe("right");
      expect(right.side, c.id).toBe("left");
      expect(left.end.x, c.id).toBeLessThan(right.end.x);
    }
    const x = (id: string) => boxes.find((b) => b.id === id)!.x;
    expect(Math.min(x("eps"), x("pay"))).toBeLessThan(x("h1"));
    expect(Math.max(x("eps"), x("pay"))).toBeGreaterThan(x("h1"));
    expect([...geometry.wires, ...geometry.links].filter((w) => w.blocked)).toEqual([]);
  });

  it("does nothing on an empty sheet", async () => {
    expect(await arrangeOps({}, undefined)).toEqual([]);
  });
});
