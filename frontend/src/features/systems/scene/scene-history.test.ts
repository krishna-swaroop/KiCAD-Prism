import { describe, expect, it } from "vitest";

import type { SystemDocument } from "../api";
import { restoreSceneOps, snapshotScene, targetsOf } from "./scene-history";

const pose = (x: number) => ({ x, y: 0, z: 0, rx: 0, ry: 0, rz: 0 });
const harness = { id: "h1", name: "H", ends: [], nodes: [], bundles: [{ id: "b1", a: "e1", b: "e2" }], wires: [] };

describe("scene history", () => {
  it("names the occurrences and harnesses an edit touches", () => {
    expect(targetsOf([{ op: "set-pose", id: "fan", pose: pose(1) }, { op: "set-bundle-route", harness: "h1", bundle: "b1", route: [] }]))
      .toEqual({ poses: ["fan"], harnesses: ["h1"] });
  });

  it("puts a moved pose, a first pose's root and an edited harness back", () => {
    const before = { layout3d: { fan: pose(1) }, harnesses: [harness] } as unknown as SystemDocument;
    const snap = snapshotScene(before, { poses: ["fan", "board"], harnesses: ["h1"] });
    expect(snap).not.toBeNull();
    const after = { layout3d: { fan: pose(9), board: pose(3) }, rootOccurrence: "board",
      harnesses: [{ ...harness, bundles: [{ id: "b1", a: "e1", b: "e2", route: [{ x: 1, y: 2, z: 3 }] }] }] } as unknown as SystemDocument;
    const ops = restoreSceneOps(after, snap!);
    expect(ops).toEqual([
      { op: "set-pose", id: "fan", pose: pose(1) },
      { op: "clear-pose", id: "board" },
      { op: "set-root", id: null },
      { op: "restore-harness", harness: "h1", snapshot: harness, layout: {}, layout3d: {} },
    ]);
  });

  it("keeps no snapshot for edits it can't put back", () => {
    expect(snapshotScene({} as SystemDocument, targetsOf([{ op: "add-pathway", id: "p1" }]))).toBeNull();
  });
});
