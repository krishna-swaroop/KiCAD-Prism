import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import type { SystemDocument, ViewHarness } from "../api";
import { fitHarness } from "../use-system";
import { preview } from "../working-copy";
import { board, steady, shifted, type Board } from "./formboard";
import { harnessTab } from "./harness-bar";
import { atScale } from "./harness-view";
import { planned, type Plan } from "./layout-edit";
import { fitLayout } from "./layout-model";

const shared = JSON.parse(readFileSync("../backend/tests/fixtures/formboard.json", "utf8")) as { harness: ViewHarness; layout: SystemDocument["layout"] };
const h = { ...shared.harness, wires: [], cables: [], proposed: [] } as unknown as ViewHarness;
const document = {
  layout: shared.layout, harnessNumbers: { h1: { bp: 9, b: 9 } },
  harnesses: [{ id: h.id, name: "Loom", links: [], ends: h.ends, nodes: h.nodes, wires: [], bundles: h.bundles.map(({ id, a, b, lengthMm, coverings }) => ({ id, a, b, lengthMm, coverings })) }],
} as unknown as SystemDocument;

const now = board(document, h);
const after = (plan: Plan): Board => {
  if ("error" in plan) throw new Error(plan.error);
  const next = preview(document, plan.ops);
  return board(next, fitHarness(h, next.harnesses![0]), undefined, 200 / now.scale);
};
const spot = (b: Board, id: string) => b.places.find((p) => p.id === id)!;
const angle = (p: { x: number; y: number }, q: { x: number; y: number }) => (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;

it("previews a layout without what an edit has cleared", () => {
  const own = document.harnesses![0];
  const [first, ...rest] = own.bundles!;
  const old = { ...h, bundles: h.bundles.map((b) => ({ ...b, lengthMm: 120, estimated: true })) } as ViewHarness;
  const { lengthMm: _, ...cleared } = { ...first, estimated: undefined };
  const next = fitLayout(old, { ...own, bundles: [cleared, ...rest] });
  expect([next.bundles[0].id, next.bundles[0].lengthMm, next.bundles[0].estimated]).toEqual([first.id, undefined, undefined]);
  expect(next.bundles[1].lengthMm).toBe(rest[0].lengthMm);
});

describe("editing to scale", () => {
  it("puts a branch where it was clicked and moves nothing else", () => {
    for (const b of h.bundles) {
      const [p, q] = [spot(now, b.a), spot(now, b.b)];
      const at = { x: p.x + (q.x - p.x) * 0.25, y: p.y + (q.y - p.y) * 0.25 };
      const plan = planned(document, h, (d) => d.branch({ bundle: b.id, at }), now);
      const then = after(plan);
      const kept = shifted(then.places, steady(now.places, then.places));
      for (const was of now.places) {
        const is = kept.find((x) => x.id === was.id)!;
        expect(Math.hypot(is.x - was.x, is.y - was.y)).toBeLessThan(1);
      }
      const made = kept.find((x) => x.id === (plan as { id: string }).id)!;
      expect(Math.hypot(made.x - at.x, made.y - at.y)).toBeLessThan(2);
    }
  });

  it("points a new bundle the way it was drawn", () => {
    const far = now.places.reduce((n, p) => Math.max(n, p.y), 0) + 300;
    const from = h.nodes.find((n) => n.kind === "branch")!.id;
    const to = { x: spot(now, from).x + 120, y: far };
    const plan = planned(document, h, (d) => d.connect({ place: from }, { board: to }), now);
    const then = after(plan);
    const next = preview(document, (plan as { ops: [] }).ops);
    const made = next.harnesses![0].bundles!.find((b) => b.id === (plan as { id: string }).id)!;
    expect(angle(spot(then, made.a), spot(then, made.b))).toBeCloseTo(angle(spot(now, from), to), 0);
  });

  it("holds the joint, or else whatever most stayed by", () => {
    const moved = now.places.map((p, i) => ({ ...p, x: p.x + (i ? 40 : 7), y: p.y }));
    expect(steady(now.places, moved).x).toBeCloseTo(-40);
    expect(steady(now.places, moved, now.places[0].id).x).toBeCloseTo(-7);
  });

  it("opens links to the former tab", () => {
    expect([harnessTab("formboard"), harnessTab("parts"), harnessTab("x")]).toEqual(["layout", "parts", "wiring"]);
    expect(["hview=formboard", "hview=layout&scale=1", "hview=layout"].map((q) => atScale(new URLSearchParams(q)))).toEqual([true, true, false]);
  });
});
