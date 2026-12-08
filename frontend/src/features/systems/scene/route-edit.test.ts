import { describe, expect, it } from "vitest";

import type { DocumentHarness } from "../api";
import {
  appendSurfaceWaypointOps, applyOptimisticRoutes, extractBundleRouteOp, insertWaypointOps, moveNodeOps, moveWaypointOps,
  nearestSegment, removeWaypointOps, splitBundle3dOp,
} from "./route-edit";

const harness = {
  id: "h1", name: "H", ends: [], wires: [],
  nodes: [{ id: "n1", kind: "breakout", name: "N1", pose: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 45 } }],
  bundles: [{ id: "b1", a: "e1", b: "e2", route: [{ x: 0, y: 10, z: 0 }, { x: 10, y: 10, z: 0 }] }],
} as DocumentHarness;
// e1 at the origin, the two waypoints, e2 at (10, 0, 0).
const polyline: [number, number, number][] = [[0, 0, 0], [0, 10, 0], [10, 10, 0], [10, 0, 0]];

describe("route edits", () => {
  it("moves one waypoint and keeps the rest", () => {
    expect(moveWaypointOps(harness, "h1", "b1", 1, [12.00049, 11, 0.5])).toEqual([{ op: "set-bundle-route",
      harness: "h1", bundle: "b1", route: [{ x: 0, y: 10, z: 0 }, { x: 12, y: 11, z: 0.5 }] }]);
    expect(moveWaypointOps(harness, "h1", "b1", 5, [0, 0, 0])).toEqual([]);
  });

  it("inserts a dragged tube's waypoint between the points around the press", () => {
    expect(nearestSegment(polyline, [5, 10.2, 0])).toBe(1);
    expect(insertWaypointOps(harness, "h1", "b1", polyline, [5, 10.2, 0], [5, 20, 0])[0].route).toEqual(
      [{ x: 0, y: 10, z: 0 }, { x: 5, y: 20, z: 0 }, { x: 10, y: 10, z: 0 }]);
    // A press on the first leg goes before every waypoint; on a straight run it starts the route.
    expect(insertWaypointOps(harness, "h1", "b1", polyline, [0, 3, 0], [-5, 3, 0])[0].route).toEqual(
      [{ x: -5, y: 3, z: 0 }, { x: 0, y: 10, z: 0 }, { x: 10, y: 10, z: 0 }]);
  });

  it("edits an unrouted bundle's suggested route, not a straight line", () => {
    const unrouted = { ...harness, bundles: [{ id: "b1", a: "e1", b: "e2" }] } as DocumentHarness;
    const straight: [number, number, number][] = [[0, 0, 0], [10, 0, 0]];
    const suggested: [number, number, number][] = [[0, 10, 0], [10, 10, 0]];
    expect(insertWaypointOps(unrouted, "h1", "b1", straight, [5, 10.2, 0], [5, 20, 0], suggested)[0].route).toEqual(
      [{ x: 0, y: 10, z: 0 }, { x: 5, y: 20, z: 0 }, { x: 10, y: 10, z: 0 }]);
    // A stored route wins over the suggestion.
    expect(insertWaypointOps(harness, "h1", "b1", polyline, [0, 3, 0], [-5, 3, 0], [[50, 50, 50]])[0].route).toEqual(
      [{ x: -5, y: 3, z: 0 }, { x: 0, y: 10, z: 0 }, { x: 10, y: 10, z: 0 }]);
  });

  it("removes a waypoint", () => {
    expect(removeWaypointOps(harness, "h1", "b1", 0)[0].route).toEqual([{ x: 10, y: 10, z: 0 }]);
  });

  it("moves a breakout and keeps its rotation", () => {
    expect(moveNodeOps(harness, "h1", "n1", [1, 2, 3])).toEqual([{ op: "set-node-pose", harness: "h1", node: "n1",
      pose: { x: 1, y: 2, z: 3, rx: 0, ry: 0, rz: 45 } }]);
  });

  it("places a clean initial surface-offset waypoint and inserts subsequent surface clicks along the nearest leg", () => {
    const empty = { ...harness, bundles: [{ id: "b1", a: "e1", b: "e2" }] } as DocumentHarness;
    const first = appendSurfaceWaypointOps(empty, "h1", "b1", [[0, 0, 0], [100, 0, 0]], [30, 5, 4]);
    expect(first.index).toBe(0);
    expect(first.ops[0].route).toEqual([{ x: 30, y: 5, z: 4 }]);

    const second = appendSurfaceWaypointOps(harness, "h1", "b1", polyline, [5, 11, 2]);
    expect(second.index).toBe(1);
    expect(second.ops[0].route).toEqual([{ x: 0, y: 10, z: 0 }, { x: 5, y: 11, z: 2 }, { x: 10, y: 10, z: 0 }]);
  });

  it("builds a route-preserving split-bundle op with tangential pose and catalog patch parts", () => {
    const built = splitBundle3dOp({
      harness,
      bundleId: "b1",
      polyline,
      pointMm: [5, 10, 0],
      tangent: [1, 0, 0],
      stationT: 0.5,
      kind: "patch",
      name: "J-BULKHEAD-1",
      ways: 9,
      plug: "MDM-9PH001",
      receptacle: "MDM-9SH001",
    });
    expect(built.nodeId).toBe("p1");
    expect(built.bundleIds).toEqual(["b2", "b3"]);
    expect(built.ops[0]).toMatchObject({
      op: "split-bundle",
      harness: "h1",
      bundle: "b1",
      ids: ["b2", "b3"],
      node: { id: "p1", kind: "patch", name: "J-BULKHEAD-1", ways: 9, plug: "MDM-9PH001", receptacle: "MDM-9SH001" },
      pose: { x: 5, y: 10, z: 0, rx: 0, ry: 0, rz: 0 },
      routes: [[{ x: 0, y: 10, z: 0 }], [{ x: 10, y: 10, z: 0 }]],
      splitFraction: 0.5,
    });
  });

  it("applies optimistic bundle routes immediately and drops them once the server revision advances", () => {
    const ops = moveWaypointOps(harness, "h1", "b1", 0, [2, 12, 4]);
    const extracted = extractBundleRouteOp(ops);
    expect(extracted).toEqual({
      harness: "h1",
      bundle: "b1",
      route: [{ x: 2, y: 12, z: 4 }, { x: 10, y: 10, z: 0 }],
    });
    const viewHarness = {
      id: "h1",
      name: "H1",
      ends: [],
      nodes: [],
      wires: [],
      assemblies: [],
      cables: [],
      bom: [],
      bundles: [{
        id: "b1",
        a: "e1",
        b: "e2",
        lengthMm: null,
        assembly: null,
        wires: [],
        pointsMm: polyline,
        suggestedMm: [[5, 5, 5] as [number, number, number]],
      }],
    };
    const patched = applyOptimisticRoutes([viewHarness], [harness], 10, {
      "h1/b1": { revision: 10, route: extracted!.route },
    });
    expect(patched.viewHarnesses[0].bundles[0].pointsMm).toEqual([[0, 0, 0], [2, 12, 4], [10, 10, 0], [10, 0, 0]]);
    expect(patched.viewHarnesses[0].bundles[0].suggestedMm).toBeNull();
    expect(patched.docHarnesses[0].bundles[0].route).toEqual(extracted!.route);

    const settled = applyOptimisticRoutes([viewHarness], [harness], 11, {
      "h1/b1": { revision: 10, route: extracted!.route },
    });
    expect(settled.viewHarnesses[0].bundles[0].pointsMm).toEqual(polyline);
  });
});
