import { expect, it } from "vitest";

import type { Op, SystemDocument, ViewHarness } from "../api";
import { fitView } from "../use-system";
import { preview } from "../working-copy";
import { linkOps } from "./connector-pick";
import { undoHarnessOps, harnessParts, type HarnessChange } from "./edits";
import { wiringGeometry } from "./geometry";
import { deleteOps } from "./model";
import { patchedLinks, patches, patchOps, patchWires, resizeOps } from "./patch";

const add = (list: string, what: object[]): Op => ({ op: "add-harness-items", harness: "h1", list, items: what });
const cav = (at: string, cavity: string) => ({ at, cavity });
const link = (id: string, b: string): Op => ({ op: "connect", id, kind: "link", a: { occ: "a", conn: "J1" }, b: { occ: b, conn: "J1" } });
const shell = (at: string) => ({ at, land: "backshell" });

/** c1 to a branch, then on to c2 and c3: a shielded pair and a wire for c2, one wire drawn from c3 back to c1. */
const BASE = preview({}, [
  link("l1", "b"), link("l2", "c"), { op: "add-harness", id: "h1", name: "Main", links: ["l1", "l2"] },
  add("nodes", [{ kind: "branch" }]), add("cables", [{ kind: "cable", part: "CBL" }, { kind: "twist" }]),
  add("bundles", [{ a: "c1", b: "bp1", lengthMm: 200, coverings: [{ kind: "braid" }] }, { a: "bp1", b: "c2", lengthMm: 100 }, { a: "c3", b: "bp1" }]),
  add("wires", [
    { a: cav("c1", "1"), b: cav("c2", "1"), cable: "cb1", core: "1", twist: "tw1", color: "red" },
    { a: cav("c1", "2"), b: cav("c2", "2"), cable: "cb1", core: "2", twist: "tw1", lengthMm: 320 },
    { a: shell("c1"), b: shell("c2"), cable: "cb1", core: "S" },
    { a: cav("c3", "1"), b: cav("c1", "3") },
  ]),
]);
const shown = (document: SystemDocument): ViewHarness => fitView(null as never, document).harnesses[0];
const made = (document: SystemDocument, result: { ops: Op[] } | { error: string }) => { if ("error" in result) throw new Error(result.error); return preview(document, result.ops); };
const at = (h: ViewHarness) => h.wires.map((w) => `${w.id} ${[w.a, w.b].map((e) => `${e.at}${e.cavity ? `-${e.cavity}` : " shell"}`).join(" ")}${w.cable ? ` ${w.cable}` : ""}`);

it("cuts a bundle with everything in it, each wire on its own pin and shields shell to shell", () => {
  const h = shown(made(BASE, patchOps(BASE, shown(BASE), shown(BASE).bundles[0], 0.25)));
  expect(patches(h).map(({ a, b }) => [a.id, b.id, a.ways])).toEqual([["c4", "c5", 3]]);
  expect(h.bundles.map((b) => [b.a, b.b, b.lengthMm, b.coverings?.length ?? 0])).toEqual([["c1", "c4", 50, 1], ["bp1", "c2", 100, 0], ["c3", "bp1", undefined, 0], ["c5", "bp1", 150, 1]]);
  expect(at(h)).toEqual([
    "w1 c1-1 c4-1 cb1", "w2 c1-2 c4-2 cb1", "w3 c1 shell c4 shell cb1", "w4 c4-3 c1-3",
    "w5 c5-1 c2-1 cb2", "w6 c5-2 c2-2 cb2", "w7 c5 shell c2 shell cb2", "w8 c3-1 c5-3",
  ]);
  // Everything stays routed, on its own side.
  expect(h.wires.every((w) => w.route.length)).toBe(true);
  expect(h.cables.map((c) => [c.id, c.part, c.wires.length])).toEqual([["cb1", "CBL", 3], ["tw1", undefined, 2], ["cb2", "CBL", 3], ["tw2", undefined, 2]]);
  expect(h.wires.map((w) => [w.color, w.lengthMm]).filter(([, mm]) => mm !== undefined)).toEqual([]);
  expect(h.wires[4].color).toBe("red");
});

it("leaves the harness as it was when either half is deleted", () => {
  const cut = made(BASE, patchOps(BASE, shown(BASE), shown(BASE).bundles[0], 0.25));
  for (const half of ["c4", "c5"]) {
    const back = shown(made(cut, deleteOps(shown(cut), [half])));
    const was = shown(BASE);
    expect(at(back)).toEqual(at(was));
    expect(back.bundles.map((b) => [b.id, [b.a, b.b].sort().join(), b.lengthMm, b.coverings?.length ?? 0])).toEqual(was.bundles.map((b) => [b.id, [b.a, b.b].sort().join(), b.lengthMm, b.coverings?.length ?? 0]));
    expect([back.cables.map((c) => c.id), back.ends.length]).toEqual([["cb1", "tw1"], 3]);
  }
});

it("puts each half beside what it is wired to, whichever way the bundle was drawn", () => {
  for (const bundle of [{ a: "c1", b: "c2" }, { a: "c2", b: "c1" }]) {
    const document = preview({}, [link("l1", "b"), { op: "add-harness", id: "h1", name: "Main", links: ["l1"] }, add("bundles", [bundle]), add("wires", [{ a: cav("c1", "1"), b: cav("c2", "1") }])]);
    const cut = made(document, patchOps(document, shown(document), shown(document).bundles[0]));
    const g = wiringGeometry(cut, shown(cut), new Set());
    expect([...g.cards].sort((p, q) => p.x - q.x).map((c) => c.end.id)).toEqual(bundle.a === "c1" ? ["c1", "c3", "c4", "c2"] : ["c1", "c4", "c3", "c2"]);
  }
});

it("undoes a cut", () => {
  const cut = made(BASE, patchOps(BASE, shown(BASE), shown(BASE).bundles[0], 0.25));
  const [was, now] = [BASE, cut].map((d) => new Map(harnessParts(d).map((p) => [`${p.list}/${p.id}`, p])));
  const changes = [...new Set([...was.keys(), ...now.keys()])].flatMap((key): HarnessChange[] => {
    const [p, q] = [was.get(key), now.get(key)];
    return JSON.stringify(p?.value) === JSON.stringify(q?.value) ? [] : [{ list: (p ?? q)!.list, id: (p ?? q)!.id, before: p?.value, after: q?.value }];
  });
  const back = preview(cut, undoHarnessOps(changes).after);
  expect(at(shown(back))).toEqual(at(shown(BASE)));
  expect(shown(back).ends).toHaveLength(3);
});

it("cuts the bundle that has just the wires picked, with their shield; else only the wires", () => {
  const h = shown(BASE);
  const whole = shown(made(BASE, patchWires(BASE, h, h.wires.slice(0, 2))));
  expect(whole.bundles).toHaveLength(4);
  expect(whole.wires).toHaveLength(7);
  const some = shown(made(BASE, patchWires(BASE, h, [h.wires[0]])));
  expect([some.bundles.length, some.wires.length]).toEqual([3, 5]);
  const bare = preview(BASE, [{ op: "remove-harness-items", harness: "h1", list: "wires", ids: ["w4"] }]);
  expect(patchOps(bare, shown(bare), shown(bare).bundles[2])).toEqual({ error: "B3 has no wires" });
});

it("draws the links a new harness needs, and uses one the sheet has", () => {
  const document = preview({}, [link("l1", "b")]);
  expect(linkOps(document, "b/J1", ["a/J1", "c/J2"])).toEqual({
    links: ["l1", "l2"], ops: [{ op: "connect", id: "l2", kind: "link", a: { occ: "b", conn: "J1" }, b: { occ: "c", conn: "J2" } }],
  });
  // A link that is in a harness is not taken from it.
  expect(linkOps(BASE, "a/J1", ["b/J1"]).links).toEqual(["l3"]);
});

it("marks the links a patch connector is on", () => {
  const cut = made(BASE, patchOps(BASE, shown(BASE), shown(BASE).bundles[1]));
  // As the engine numbers them: c2 is alone beyond the pair.
  const h = shown(cut);
  const parted = { ...h, ends: h.ends.map((e) => ({ ...e, assembly: ["c2", "c5"].includes(e.id) ? 2 : 1 })) };
  expect([...patchedLinks(cut, [parted])]).toEqual(["l1"]);
  expect(patchedLinks(BASE, [shown(BASE)]).size).toBe(0);
});

it("gives both halves spare pins, and keeps the pins that have a wire", () => {
  const cut = made(BASE, patchOps(BASE, shown(BASE), shown(BASE).bundles[0]));
  const more = shown(made(cut, resizeOps(shown(cut), "c5", 6)));
  expect(more.ends.filter((e) => e.mate).map((e) => e.ways)).toEqual([6, 6]);
  expect(resizeOps(more, "c4", 2)).toEqual({ error: "C4-3 has a wire" });
});
