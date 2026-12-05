import { describe, expect, it } from "vitest";

import type { SystemDocument } from "../api";
import { restoreOp, snapshotOf } from "./history";
import { insertIndex, nearestSegment, snap, throughWaypoints, waypointsOf, waypointsOp } from "./waypoints";

describe("wire waypoints", () => {
  it("runs across to each waypoint, then into the far handle", () => {
    const { points, at } = throughWaypoints({ x: 0, y: 0 }, [{ x: 50, y: 40 }, { x: 80, y: 90 }], { x: 200, y: 90 });
    expect(points).toEqual([
      { x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 40 }, { x: 80, y: 40 }, { x: 80, y: 90 }, { x: 200, y: 90 },
    ]);
    expect(at).toEqual([2, 4]);
    expect(insertIndex(at, nearestSegment(points, { x: 65, y: 41 }))).toBe(1);
    expect(insertIndex(at, nearestSegment(points, { x: 150, y: 88 }))).toBe(2);
    expect(snap({ x: 14, y: 26 })).toEqual({ x: 10, y: 30 });
  });

  it("keeps the wire's other layout and drops the entry when nothing is left", () => {
    const document = { layout: { "h1/w1": { sch: { points: [{ x: 1, y: 2 }] }, note: 1 } } } as unknown as SystemDocument;
    expect(waypointsOf(document, "h1", "w1")).toEqual([{ x: 1, y: 2 }]);
    expect(waypointsOp(document, "h1", "w1", [{ x: 10.4, y: 20 }])).toEqual({
      op: "set-layout", items: { "h1/w1": { sch: { points: [{ x: 10, y: 20 }] }, note: 1 } },
    });
    expect(waypointsOp(document, "h1", "w1", [])).toEqual({ op: "set-layout", items: { "h1/w1": { note: 1 } } });
    expect(waypointsOp({} as SystemDocument, "h1", "w2", [])).toEqual({ op: "set-layout", items: { "h1/w2": null } });
  });
});

describe("harness undo snapshots", () => {
  it("take the harness and only its own layout entries", () => {
    const document = {
      harnesses: [{ id: "h1", name: "H", ends: [], nodes: [], bundles: [], wires: [] }],
      layout: { "h1/e1": { sch: { x: 1, y: 2 } }, "h10/e1": { x: 0 }, occ1: { x: 5 } },
      layout3d: { "h1/n1": { x: 1, y: 0, z: 0, rx: 0, ry: 0, rz: 0 } },
    } as unknown as SystemDocument;
    const snapshot = snapshotOf(document, "h1");
    expect(snapshot?.layout).toEqual({ "h1/e1": { sch: { x: 1, y: 2 } } });
    expect(Object.keys(snapshot?.layout3d ?? {})).toEqual(["h1/n1"]);
    expect(restoreOp(snapshot!)).toMatchObject({ op: "restore-harness", harness: "h1", snapshot: { id: "h1" } });
    expect(snapshotOf(document, "h2")).toBeNull();
  });
});
