import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import type { SystemDocument, ViewHarness } from "../api";
import { barLength, board, hinge, lay, swung, turnsOf } from "./formboard";

const shared = JSON.parse(readFileSync("../backend/tests/fixtures/formboard.json", "utf8")) as { harness: ViewHarness; layout: SystemDocument["layout"]; places: Record<string, [number, number]> };
const document = { layout: shared.layout } as SystemDocument;
const h = shared.harness;
const ids = [...h.ends, ...h.nodes].map((p) => p.id);
const lengths = Object.fromEntries(h.bundles.map((b) => [b.id, b.lengthMm!]));

describe("formboard", () => {
  it("lies as it is printed", () => {
    const at = lay(ids, h.bundles, (id) => lengths[id], turnsOf(document, h));
    expect(Object.fromEntries([...at].map(([id, p]) => [id, [p.x, p.y].map((v) => Math.round(v * 1000) / 1000 + 0)]))).toEqual(shared.places);
  });

  it("keeps every length whatever is swung", () => {
    const joint = hinge(h.bundles, "c2")!;
    expect(joint).toEqual({ pivot: "bp1", bundle: "b2", swings: ["b2"] });
    const after = board(document, h, swung(turnsOf(document, h), joint, 37));
    for (const b of h.bundles) {
      const [p, q] = [b.a, b.b].map((id) => after.places.find((x) => x.id === id)!);
      expect(Math.hypot(p.x - q.x, p.y - q.y) / after.scale).toBeCloseTo(b.lengthMm!, 0);
    }
  });

  it("swings what lies beyond the joint, and settles on round angles", () => {
    const run = [{ id: "b1", a: "c1", b: "p" }, { id: "b2", a: "p", b: "q" }, { id: "b3", a: "q", b: "c2" }, { id: "b4", a: "q", b: "c3" }];
    expect(hinge(run, "p")).toEqual({ pivot: "q", bundle: "b2", swings: ["b2", "b1"] });
    expect(hinge(run, "b1")).toMatchObject({ pivot: "p", swings: ["b1"] });
    expect(hinge(run, "alone")).toBeNull();
    const turns = { b1: 10, b2: 0, b3: 5, b4: 90 };
    expect(swung(turns, hinge(run, "p")!, 44)).toEqual({ b1: 55, b2: 45, b3: 5, b4: 90 });
    expect(swung(turns, hinge(run, "p")!, 200)).toEqual({ b1: -150, b2: -160, b3: 5, b4: 90 });
  });

  it("draws a bundle without a length and says so", () => {
    const some = { ...h, bundles: h.bundles.map((b) => (b.id === "b2" ? { ...b, lengthMm: undefined } : b)) };
    expect(board(document, some).unknown.map((b) => b.id)).toEqual(["b2"]);
  });

  it("chooses a round scale bar", () => {
    expect([7, 160, 230, 499, 1200].map(barLength)).toEqual([5, 100, 200, 200, 1000]);
  });
});
