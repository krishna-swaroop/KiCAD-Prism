import { describe, expect, it } from "vitest";

import type { SystemDocument } from "./api";
import { deleteAllOps, deleteOps } from "./system-page";

const document = {
  occurrences: [{ id: "a", kind: "board", name: "A", source: {} }, { id: "b", kind: "board", name: "B", source: {} }],
  subports: [{ id: "sp1", occ: "a", conn: "J1", name: "CAN", pins: ["1"] }],
  connections: [
    { id: "l1", kind: "link", a: { occ: "a", conn: "J1", subport: "sp1" }, b: { occ: "b", conn: "J1" } },
    { id: "m1", kind: "mate", a: { occ: "b", conn: "J2" }, b: { occ: "a", conn: "J2" } },
  ],
  exports: [{ id: "x1", name: "CAN", end: { occ: "a", conn: "J1", subport: "sp1" } }, { id: "x2", name: "J3", end: { occ: "b", conn: "J3" } }],
} as unknown as SystemDocument;

describe("deleteOps", () => {
  it.each([
    ["l1", ["disconnect l1"]],
    ["x2", ["unexport x2"]],
    ["sp1", ["disconnect l1", "unexport x1", "delete-subport sp1"]],
    ["a", ["disconnect l1", "disconnect m1", "unexport x1", "remove-occurrence a"]],
    ["a/J1", []],
  ])("deleting %s takes what depends on it first", (id, ops) => {
    expect(deleteOps(document, id).map((o) => `${o.op} ${String(o.id)}`)).toEqual(ops);
  });

  it("deletes several without deleting twice what two of them share", () => {
    expect(deleteAllOps(document, ["a", "b", "l1", "m1"]).map((o) => `${o.op} ${String(o.id)}`))
      .toEqual(["disconnect l1", "disconnect m1", "unexport x1", "remove-occurrence a", "unexport x2", "remove-occurrence b"]);
  });
});
