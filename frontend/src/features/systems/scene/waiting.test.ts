import { expect, it } from "vitest";

import type { SystemDocument, SystemScene, ViewHarness } from "../api";
import { notPlaced, notRouted } from "./waiting";

const document = {
  occurrences: [{ id: "main", name: "Main" }, { id: "fan", name: "Fan", connectors: [{ name: "J1", pinCount: 2 }] }, { id: "psu", name: "PSU" }],
} as unknown as SystemDocument;
const seat = { pointMm: [0, 0, 0], normal: [0, 0, 1], source: "pads" };
const harness = (fanAt: unknown, runs: (string | null)[]) => ({
  id: "h1", name: "Fan loom",
  ends: [{ id: "c1", occ: "main", conn: "J4", at: seat }, { id: "c2", occ: "fan", conn: "J1", at: fanAt }],
  bundles: runs.map((source, i) => ({ id: `b${i + 1}`, designator: `B${i + 1}`, a: "c1", b: "c2", run: source ? { source } : null })),
}) as unknown as ViewHarness;

it("names the connector with no position once, however many bundles wait for it", () => {
  const rows = notRouted([harness(null, [null, null])], document, new Set(["fan"]));
  expect(rows).toEqual([{ key: "fan/J1", name: "Fan J1", why: "No position for the connector", select: "fan", frame: ["fan"], point: { device: "fan", name: "J1" } }]);
});

it("does not ask for a point on a device with no model", () => {
  const [row] = notRouted([harness(null, [null])], document, new Set());
  expect(row.why).toBe("No 3D model");
  expect(row).not.toHaveProperty("point");
});

it("lists estimated bundles and leaves out those from CAD", () => {
  const rows = notRouted([harness(seat, ["estimated", "cad"])], document, new Set());
  expect(rows).toEqual([{ key: "h1/b1", name: "Fan loom B1", why: "Not from CAD", select: "h1/b1", frame: ["main", "fan"], estimated: true }]);
});

it("lists the system's own things that have no place, not what is inside them", () => {
  const scene = { items: [{ path: "a", name: "a", source: "unplaced" }, { path: "a/x", name: "x", source: "unplaced" }, { path: "b", name: "b", source: "mate" }] } as unknown as SystemScene;
  expect(notPlaced(scene, new Map([["a", "Main"]])).map((r) => r.name)).toEqual(["Main"]);
});
