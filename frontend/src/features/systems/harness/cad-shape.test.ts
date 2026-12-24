import { expect, it } from "vitest";

import type { CadShaped, HarnessCad, SystemDocument, ViewHarness } from "../api";
import { preview } from "../working-copy";
import { shapeProblem, takeShape } from "./cad";

const document = {
  occurrences: [], connections: [], harnessNumbers: { h1: { bp: 1, b: 4 } },
  layout: { "h1/c1": { lx: 0, ly: 0 }, "h1/c2": { lx: 200, ly: 0 }, "h1/c3": { lx: 100, ly: 90 }, "h1/c4": { lx: 100, ly: -90 }, "h1/bp1": { lx: 100, ly: 0 } },
  harnesses: [{
    id: "h1", name: "Main", links: [], ends: ["c1", "c2", "c3", "c4"].map((id) => ({ id, kind: "terminal" })), nodes: [{ id: "bp1", kind: "branch" }], wires: [],
    bundles: [{ id: "b1", a: "c1", b: "bp1", lengthMm: 100, coverings: [{ kind: "braid" }] }, { id: "b2", a: "bp1", b: "c2", lengthMm: 80 }, { id: "b3", a: "bp1", b: "c3" }, { id: "b4", a: "bp1", b: "c4", lengthMm: 50 }],
  }],
} as unknown as SystemDocument;
const harness = { ...document.harnesses![0], proposed: [], bundles: document.harnesses![0].bundles!.map((b) => ({ ...b, wires: [] })) } as unknown as ViewHarness;

const shaped = (id: string | null, a: string, b: string, lengthMm: number | null, from: [string, number][], kept = true): CadShaped => ({ id, a, b, lengthMm, from: from.map(([bundle, share]) => ({ bundle, share })), kept });
const cad = (bundles: CadShaped[], state: "proposed" | "held" = "proposed", reason: string | null = null, point: string | null = null): HarnessCad => ({
  link: { tool: "solidcraft", design: "Sat", live: true, seenAt: "", linkedBy: "" }, bundles: [], unmatched: [], shape: { state, reason, point, bundles },
});
const taken = (found: HarnessCad) => {
  const plan = takeShape(document, harness, found)!;
  if ("error" in plan) throw new Error(plan.error);
  return { id: plan.id, next: preview(document, plan.ops), own: preview(document, plan.ops).harnesses![0] };
};

it("takes a new branch with its lengths, and keeps what the cut bundle was covered with", () => {
  const { id, next, own } = taken(cad([
    shaped("b1", "c1", "new1", 40, [["b1", 0.4]]), shaped(null, "new1", "bp1", 61.5, [["b1", 0.6]], false), shaped("b2", "bp1", "c2", null, [["b2", 1]]),
    shaped("b3", "new1", "c3", 95, [["b3", 1]]), shaped("b4", "bp1", "c4", null, [["b4", 1]]),
  ]));
  const measured = { tool: "solidcraft", design: "Sat" };
  expect(own.nodes!.map((n) => n.id)).toEqual(["bp1", id]);
  const by = Object.fromEntries(own.bundles!.map((b) => [b.id, b]));
  expect(by.b1).toMatchObject({ a: "c1", b: id, lengthMm: 40, measured, coverings: [{ kind: "braid" }] });
  expect(by.b5).toMatchObject({ a: id, b: "bp1", lengthMm: 61.5, measured, coverings: [{ kind: "braid" }] });
  expect(by.b3).toMatchObject({ a: id, b: "c3", lengthMm: 95 });
  // Not moved there, so what Prism had stays.
  expect(by.b2).toEqual({ id: "b2", a: "bp1", b: "c2", lengthMm: 80 });
  expect(next.layout![`h1/${id}`]).toMatchObject({ lx: 40, ly: 0 });
});

it("shares out the length of a bundle that was cut before anyone moved it", () => {
  const { own } = taken(cad([
    shaped("b1", "c1", "new1", null, [["b1", 0.4]]), shaped(null, "new1", "bp1", null, [["b1", 0.6]], false), shaped("b2", "bp1", "c2", null, [["b2", 1]]),
    shaped("b3", "new1", "c3", 95, []), shaped("b4", "bp1", "c4", null, [["b4", 1]]),
  ]));
  expect(own.bundles!.filter((b) => ["b1", "b5"].includes(b.id)).map((b) => [b.lengthMm, b.measured])).toEqual([[40, undefined], [60, undefined]]);
});

it("joins two bundles whose branch is gone", () => {
  const { own } = taken(cad([shaped("b1", "c1", "c2", null, [["b1", 1], ["b2", 1]], false), shaped("b3", "c1", "c3", 70, [["b3", 1]], false), shaped("b4", "c1", "c4", 60, [["b4", 1]], false)]));
  expect(own.nodes ?? []).toEqual([]);
  expect(own.bundles!.find((b) => b.id === "b1")).toMatchObject({ a: "c1", b: "c2", lengthMm: 180, coverings: [{ kind: "braid", lengthMm: 100 }] });
});

it("offers nothing when the drawing cannot be taken, and says why", () => {
  const held = cad([], "held", "not-joined", "c4");
  expect(takeShape(document, harness, held)).toBeNull();
  expect(shapeProblem(held)).toBe("C4 is not joined");
});
