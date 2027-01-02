import { expect, it } from "vitest";

import type { Op, SystemDocument, ViewHarness } from "../api";
import { fitView } from "../use-system";
import { changesBetween, preview, undoOps } from "../working-copy";
import { linkOps } from "./connector-pick";
import { joinOps, patchedLinks, patchOps, patchWires, resizeOps } from "./patch";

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
const all = (document: SystemDocument) => fitView(null as never, document).harnesses;
const cutAt = (n: number, t = 0.5) => made(BASE, patchOps(BASE, shown(BASE), shown(BASE).bundles[n], t));
const at = (h: ViewHarness) => h.wires.map((w) => `${w.id} ${[w.a, w.b].map((e) => `${e.at}${e.cavity ? `-${e.cavity}` : " shell"}`).join(" ")}${w.cable ? ` ${w.cable}` : ""}`);

it("cuts a harness in two, each wire on through its own pin and shields shell to shell", () => {
  const cut = cutAt(0, 0.25);
  const [near, far] = all(cut);
  expect(cut.patches).toEqual([{ id: "pc1", name: "PC1", pinCount: 3, cut: { harness: "h1", other: "h2", items: ["c2", "c3", "bp1", "b2", "b3"], lengths: { b1: 200, w2: 320 } } }]);
  expect(cut.connections!.map((c) => c.through)).toEqual([[{ patch: "pc1", half: "a" }], [{ patch: "pc1", half: "a" }]]);
  expect([near.name, near.links, far.name, far.links]).toEqual(["Main", [{ link: "l1", to: "pc1" }, { link: "l2", to: "pc1" }], "Main 2", [{ link: "l1", from: "pc1" }, { link: "l2", from: "pc1" }]]);
  expect([near, far].map((h) => h.bundles.map((b) => [b.a, b.b, b.lengthMm, b.coverings?.length ?? 0]))).toEqual([
    [["c1", "c4", 50, 1]], [["bp1", "c2", 100, 0], ["c3", "bp1", undefined, 0], ["c4", "bp1", 150, 1]],
  ]);
  expect(at(near)).toEqual(["w1 c1-1 c4-1 cb1", "w2 c1-2 c4-2 cb1", "w3 c1 shell c4 shell cb1", "w4 c4-3 c1-3"]);
  expect(at(far)).toEqual(["w1 c4-1 c2-1 cb1", "w2 c4-2 c2-2 cb1", "w3 c4 shell c2 shell cb1", "w4 c3-1 c4-3"]);
  for (const h of [near, far]) {
    expect(h.wires.every((w) => w.route.length && w.lengthMm === undefined)).toBe(true);
    expect(h.cables.map((c) => [c.id, c.part, c.wires.length])).toEqual([["cb1", "CBL", 3], ["tw1", undefined, 2]]);
    expect(h.wires[0].color).toBe("red");
  }
});

it("makes one harness of the two again when the patch connector goes", () => {
  const joined = joinOps(cutAt(0, 0.25), "pc1");
  const back = made(cutAt(0, 0.25), joined);
  const [h, ...rest] = all(back);
  expect([rest.length, back.patches, h.links, "lost" in joined && joined.lost]).toEqual([0, [], [{ link: "l1" }, { link: "l2" }], []]);
  const [occ, node] = [new Map(h.ends.map((e) => [e.id, e.occ])), h.nodes[0].id];
  const name = (id: string) => occ.get(id) ?? (id === node ? "bp" : id);
  expect(h.wires.map((w) => [`${name(w.a.at)}-${w.a.cavity ?? "shell"}`, `${name(w.b.at)}-${w.b.cavity ?? "shell"}`].sort().join(" ")).sort())
    .toEqual(["a-1 b-1", "a-2 b-2", "a-3 c-1", "a-shell b-shell"]);
  expect(h.bundles.map((b) => [[name(b.a), name(b.b)].sort().join(" "), b.lengthMm, b.coverings?.length ?? 0]).sort()).toEqual([["a bp", 200, 1], ["b bp", 100, 0], ["bp c", undefined, 0]]);
  expect(h.cables.map((c) => [c.part, c.wires.length])).toEqual([["CBL", 3], [undefined, 2]]);
});

it("gives what was cut off its numbers and lengths back", () => {
  const numbered = (document: SystemDocument) => { const [h] = all(document); return [
    h.ends.map((e) => `${e.id} ${e.occ}`), h.nodes.map((n) => n.id), at(h), h.cables.map((c) => c.id),
    h.bundles.map((b) => [b.id, b.a, b.b, b.lengthMm, b.estimated]).sort(), h.wires.map((w) => w.lengthMm),
  ]; };
  for (const n of [0, 1, 2]) for (const t of [0.25, 0.5]) expect(numbered(made(cutAt(n, t), joinOps(cutAt(n, t), "pc1")))).toEqual(numbered(BASE));
  // Twice over, and with a half that has a length of its own by then.
  const back = made(cutAt(0), joinOps(cutAt(0), "pc1"));
  const again = made(back, patchOps(back, shown(back), shown(back).bundles.find((b) => b.id === "b1")!, 0.5));
  expect(numbered(made(again, joinOps(again, "pc2")))).toEqual(numbered(BASE));
  const [near] = all(again);
  const longer = preview(again, [{ op: "set-harness-items", harness: near.id, list: "bundles", ids: ["b1"], set: { lengthMm: 120 } }]);
  expect(all(made(longer, joinOps(longer, "pc2")))[0].bundles.find((b) => b.id === "b1")).toMatchObject({ lengthMm: 220, estimated: true });
});

it("does not take a number the harness has given since", () => {
  const cut = cutAt(0);
  const [, far] = all(cut);
  const grown = preview(cut, [{ op: "add-harness-items", harness: far.id, list: "nodes", items: [{ kind: "branch" }] }, { op: "add-harness-items", harness: "h1", list: "nodes", items: [{ kind: "branch" }] }]);
  const [h] = all(made(grown, joinOps(grown, "pc1")));
  expect(h.nodes.map((n) => n.id).sort()).toEqual(["bp1", "bp2", "bp3"]);
});

it("does not give a number back to something else", () => {
  // A splice with a note comes and goes in the near harness; the far one then gets its own first splice.
  const item = (harness: string): Op => ({ op: "add-harness-items", harness, list: "nodes", items: [{ kind: "splice" }] });
  const cut = cutAt(0);
  const [near, far] = all(cut);
  const edited = preview(cut, [item(near.id), { op: "remove-harness-items", harness: near.id, list: "nodes", ids: ["s1"] }, item(far.id)]);
  expect(all(made(edited, joinOps(edited, "pc1")))[0].nodes.map((n) => n.id).sort()).toEqual(["bp1", "s2"]);
});

it("takes nothing back from a harness that was not cut off it", () => {
  // Another harness, with its own c2, is put on the far half in place of the one that was there.
  const cut = preview(cutAt(0), [{ op: "remove-harness", id: "h2" }, { op: "add-harness", id: "h3", name: "Other", links: [{ link: "l1", from: "pc1" }], content: {
    ends: [{ id: "c1", kind: "patch", patch: "pc1", half: "b" }, { id: "c2", kind: "connector", occ: "b", conn: "J1" }], wires: [{ id: "w2", a: cav("c1", "2"), b: cav("c2", "1") }],
  } }]);
  const [h] = all(made(cut, joinOps(cut, "pc1")));
  expect(h.ends.map((e) => [e.id, e.occ])).toEqual([["c1", "a"], ["c5", "b"], ["c6", "c"]]);
  expect(h.wires.map((w) => [w.b.at, w.lengthMm])).toEqual([["c5", undefined]]);
  // A wire drawn anew beyond the cut is not as long as the one before it.
  const again = cutAt(0);
  const far = all(again)[1];
  const old = far.wires.find((w) => w.id === "w2")!;
  const redrawn = preview(again, [{ op: "remove-harness-items", harness: far.id, list: "wires", ids: ["w2"] },
    { op: "add-harness-items", harness: far.id, list: "wires", items: [{ a: { at: old.a.at, cavity: old.a.cavity }, b: cav("c3", "2") }] }]);
  expect(all(made(redrawn, joinOps(redrawn, "pc1")))[0].wires.find((w) => w.id === "w2")!.lengthMm).toBeUndefined();
});

it("does not give part of a wire the length of the whole", () => {
  const once = cutAt(0);
  const far = all(once)[1];
  const twice = made(once, patchOps(once, far, far.bundles.find((b) => b.id === "b2")!));
  const length = (document: SystemDocument, id: string) => all(document).find((h) => h.id === id)!.wires.find((w) => w.id === "w2")!.lengthMm;
  expect(length(made(twice, joinOps(twice, "pc1")), "h1")).toBeUndefined();
  const back = made(twice, joinOps(twice, "pc2"));
  expect(length(made(back, joinOps(back, "pc1")), "h1")).toBe(320);
});

it("cuts a bundle of no length, and a link whose pins share one", () => {
  const flat = preview(BASE, [{ op: "set-harness-items", harness: "h1", list: "bundles", ids: ["b1"], set: { lengthMm: 0 } }]);
  const cut = made(flat, patchOps(flat, shown(flat), shown(flat).bundles[0]));
  expect(shown(made(cut, joinOps(cut, "pc1"))).bundles.find((b) => b.id === "b1")!.lengthMm).toBe(0);
  const document = preview({}, [link("l1", "b"), { op: "add-harness", id: "h1", name: "Main", links: ["l1"] }, add("nodes", [{ kind: "splice" }]),
    add("wires", [{ a: cav("c1", "1"), b: { at: "s1" } }, { a: cav("c1", "2"), b: { at: "s1" } }, { a: { at: "s1" }, b: cav("c2", "1") }])]);
  const h = shown(document);
  const pins = ["1", "2"].map((number) => ({ number, net: null }));
  const read = { ...h, ends: h.ends.map((e) => ({ ...e, pins })) } as unknown as ViewHarness;
  const shared = made(document, patchWires(document, read, read.wires.filter((w) => w.id === "w3")));
  expect(shared.connections![0].mapping).toEqual({ kind: "pin-map", pinMap: { 1: "1" } });
});

it("keeps the angle a bundle was turned to", () => {
  const turned = preview(BASE, [{ op: "set-layout", items: { "h1/b1": { turn: 45 } } }]);
  const cut = made(turned, patchOps(turned, shown(turned), shown(turned).bundles[0], 0.5));
  expect(all(cut).map((h) => cut.layout![`${h.id}/b1`]?.turn)).toEqual([45, 45]);
  expect(made(cut, joinOps(cut, "pc1")).layout!["h1/b1"].turn).toBe(45);
});

it("undoes a cut and a join", () => {
  const same = (p: SystemDocument, q: SystemDocument) => {
    const text = (d: SystemDocument) => all(d).map((h) => [h.id, h.links, h.ends.map((e) => e.id).sort(), at(h).sort(), h.bundles.map((b) => [b.id, b.a, b.b, b.lengthMm]).sort()]);
    expect(text(p)).toEqual(text(q));
    expect(p.layout ?? {}).toEqual(q.layout ?? {});
    expect([p.connections, p.patches ?? []]).toEqual([q.connections!.map((c) => ({ ...c, through: c.through ?? p.connections!.find((x) => x.id === c.id)!.through })), q.patches ?? []]);
  };
  const cut = cutAt(0);
  same(preview(cut, undoOps(cut, changesBetween(BASE, cut))!), BASE);
  const back = made(cut, joinOps(cut, "pc1"));
  same(preview(back, undoOps(back, changesBetween(cut, back))!), cut);
});

it("names what is beyond the cut after the harness", () => {
  const named = preview(BASE, [{ op: "set-harness", id: "h1", name: "Deck 1" }]);
  expect(all(made(named, patchOps(named, shown(named), shown(named).bundles[0])))[1].name).toBe("Deck 2");
});

it("cuts a link that goes through one already", () => {
  const once = cutAt(1);
  const near = all(once)[0];
  const twice = made(once, patchOps(once, near, near.bundles.find((b) => b.a === "c1")!));
  expect(twice.connections!.map((c) => c.through?.map((t) => t.patch))).toEqual([["pc2", "pc1"], ["pc2"]]);
  expect(all(twice).map((h) => h.links)).toEqual([
    [{ link: "l1", to: "pc2" }, { link: "l2", to: "pc2" }], [{ link: "l1", from: "pc1" }], [{ link: "l1", from: "pc2", to: "pc1" }, { link: "l2", from: "pc2" }],
  ]);
});

it("cuts the bundle that has just the wires picked, with their shield; else only the wires", () => {
  const h = shown(BASE);
  const whole = made(BASE, patchWires(BASE, h, h.wires.slice(0, 2)));
  expect(all(whole).map((x) => [x.bundles.length, x.wires.length])).toEqual([[3, 4], [1, 3]]);
  // Another way round leaves the two sides joined.
  expect(patchWires(BASE, h, [h.wires[0]])).toEqual({ error: "Something else joins the two sides" });
  const bare = preview(BASE, [{ op: "remove-harness-items", harness: "h1", list: "wires", ids: ["w4"] }]);
  expect(patchOps(bare, shown(bare), shown(bare).bundles[2])).toEqual({ error: "B3 has no wires" });
});

it("draws the links a new harness needs, and uses one the sheet has", () => {
  const document = preview({}, [link("l1", "b")]);
  expect(linkOps(document, "b/J1", ["a/J1", "c/J2"])).toEqual({
    links: [{ link: "l1" }, { link: "l2" }], ops: [{ op: "connect", id: "l2", kind: "link", a: { occ: "b", conn: "J1" }, b: { occ: "c", conn: "J2" } }],
  });
  // A link that is in a harness is not taken from it.
  expect(linkOps(BASE, "a/J1", ["b/J1"]).links).toEqual([{ link: "l3" }]);
});

it("marks the links that go through a patch connector", () => {
  expect([...patchedLinks(cutAt(1))]).toEqual(["l1"]);
  expect(patchedLinks(BASE).size).toBe(0);
});

it("gives both halves spare pins, and keeps the pins that have a wire", () => {
  const cut = cutAt(0);
  const more = made(cut, resizeOps(cut, "pc1", 6));
  expect(all(more).map((h) => h.ends.find((e) => e.patch)!.pins.length)).toEqual([6, 6]);
  expect(resizeOps(more, "pc1", 2)).toEqual({ error: "C4-3 has a wire" });
});

it("gives a link nobody mapped the pins its wires join, when one is cut", () => {
  const document = preview({}, [link("l1", "b"), { op: "add-harness", id: "h1", name: "Main", links: ["l1"] }, add("wires", [{ a: cav("c1", "1"), b: cav("c2", "3") }])]);
  const h = shown(document);
  const pins = ["1", "2", "3"].map((number) => ({ number, net: null }));
  const read = { ...h, ends: h.ends.map((e) => ({ ...e, pins })) } as unknown as ViewHarness;
  const cut = made(document, patchWires(document, read, read.wires));
  expect(cut.connections![0].mapping).toEqual({ kind: "pin-map", pinMap: { 1: "3" } });
  expect(cut.patches![0].pins).toEqual({ 1: [{ link: "l1", pin: "1" }] });
});

it("finds a link's pins through a fuse", () => {
  const wires = [{ a: cav("c1", "1"), b: cav("f1", "1") }, { a: cav("f1", "2"), b: cav("f2", "1") }, { a: cav("f2", "2"), b: cav("c2", "3") }, { a: cav("c1", "2"), b: cav("c2", "2") }];
  const document = preview({}, [link("l1", "b"), { op: "add-harness", id: "h1", name: "Main", links: ["l1"] }, add("nodes", [{ kind: "fuse" }, { kind: "fuse" }]), add("wires", wires)]);
  const h = shown(document);
  const pins = ["1", "2", "3"].map((number) => ({ number, net: null }));
  const read = { ...h, ends: h.ends.map((e) => ({ ...e, pins })) } as unknown as ViewHarness;
  const cut = made(document, patchWires(document, read, read.wires.filter((w) => w.id === "w2" || w.id === "w4")));
  expect(cut.connections![0].mapping).toEqual({ kind: "pin-map", pinMap: { 1: "3", 2: "2" } });
  expect(cut.patches![0]).toMatchObject({ pinCount: 2, pins: { 1: [{ link: "l1", pin: "1" }], 2: [{ link: "l1", pin: "2" }] } });
});

it("keeps other parts once, through a cut and a join", () => {
  const parts = (at: string, list: "bundles" | "ends", part: string): Op => ({ op: "set-harness-items", harness: "h1", list, ids: [at], set: { parts: [{ part, quantity: 3 }] } });
  const document = preview(BASE, [parts("b1", "bundles", "CLIP"), parts("c1", "ends", "TAG")]);
  const bought = (doc: SystemDocument) => all(doc).flatMap((h) => [...h.bundles, ...h.ends].flatMap((x) => x.parts ?? [])).map((p) => `${p.quantity} ${p.part}`).sort();
  const cut = made(document, patchOps(document, shown(document), shown(document).bundles[0], 0.5));
  expect(bought(cut)).toEqual(["3 CLIP", "3 TAG"]);
  expect(bought(made(cut, joinOps(cut, "pc1")))).toEqual(["3 CLIP", "3 TAG"]);
});

it("adds up the other parts of a connector both harnesses are on", () => {
  // Both halves' harnesses have a wire to A: one straight, one through the patch connector.
  const document = preview({}, [
    link("l1", "b"), link("l2", "c"), { op: "add-patch", id: "pc1", name: "PC1", pinCount: 2 }, { op: "set-through", id: "l1", through: [{ patch: "pc1", half: "a" }] },
    { op: "add-harness", id: "h1", name: "Near", links: [{ link: "l1", to: "pc1" }] }, { op: "add-harness", id: "h2", name: "Far", links: [{ link: "l1", from: "pc1" }, { link: "l2" }] },
  ]);
  const ends = all(document).map((h) => [h.id, h.ends.find((e) => e.occ === "a")!.id]);
  const tagged = preview(document, ends.map(([harness, id], i): Op => ({ op: "set-harness-items", harness, list: "ends", ids: [id], set: { parts: [{ part: ["NEAR", "FAR"][i] }] } })));
  const joined = made(tagged, joinOps(tagged, "pc1"));
  expect(all(joined)[0].ends.find((e) => e.occ === "a")!.parts).toEqual([{ part: "NEAR" }, { part: "FAR" }]);
});

it("keeps the parts of a bundle that has nothing to go on to", () => {
  const document = preview(BASE, [{ op: "set-harness-items", harness: "h1", list: "bundles", ids: ["b1"], set: { parts: [{ part: "CLIP", quantity: 3 }] } }]);
  const cut = made(document, patchOps(document, shown(document), shown(document).bundles[0], 0.5));
  const far = all(cut)[1];
  const bare = preview(cut, [{ op: "remove-harness-items", harness: far.id, list: "bundles", ids: far.bundles.filter((b) => [b.a, b.b].includes(far.ends.find((e) => e.patch)!.id)).map((b) => b.id) }]);
  const joined = all(made(bare, joinOps(bare, "pc1")))[0];
  expect(joined.ends.find((e) => e.occ === "a")!.parts).toEqual([{ part: "CLIP", quantity: 3 }]);
});

it("does not cut a cable that is bought finished", () => {
  const document = preview(BASE, [{ op: "set-harness-items", harness: "h1", list: "cables", ids: ["cb1"], set: { bought: true } }]);
  expect(patchOps(document, shown(document), shown(document).bundles[0], 0.5)).toEqual({ error: "CB1 is bought finished" });
});

it("joins what two halves say of the same kind, and leaves no number for a later item", () => {
  const noted = preview(BASE, [{ op: "set-harness", id: "h1", notes: [{ text: "Both", at: ["c1", "c2"] }], pictures: [{ file: "a.png", at: ["c1", "c2"] }] }]);
  const cut = made(noted, patchOps(noted, shown(noted), shown(noted).bundles[0], 0.5));
  const far = all(cut)[1];
  const idsOf = (h: typeof far) => [...h.ends, ...h.nodes, ...h.bundles].map((x) => x.id);
  expect(far.notes![0].at!.length).toBeGreaterThan(0);
  expect(far.notes![0].at!.every((id) => idsOf(far).includes(id))).toBe(true);
  const [back] = all(made(cut, joinOps(cut, "pc1")));
  const where = (at: string[]) => at.map((id) => { const e = back.ends.find((x) => x.id === id)!; return `${e.occ} ${e.conn}`; }).sort();
  const was = noted.harnesses![0].ends!.filter((e) => ["c1", "c2"].includes(e.id)).map((e) => `${e.occ} ${e.conn}`).sort();
  expect([back.notes!.length, where(back.notes![0].at!), where(back.pictures![0].at!)]).toEqual([1, was, was]);
});

it("takes each note to the half it is about, and back once", () => {
  const notes = [{ text: "All of it" }, { text: "Near", at: ["c1"] }, { text: "Far", at: ["c2", "bp1"] }, { text: "Cut", at: ["b1"] }];
  const noted = preview(BASE, [{ op: "set-harness", id: "h1", notes, pictures: [{ file: "a.png", at: ["c3"] }] }]);
  const cut = made(noted, patchOps(noted, shown(noted), shown(noted).bundles[0], 0.5));
  expect(all(cut).map((h) => [h.notes?.map((n) => n.text), h.pictures?.length ?? 0])).toEqual([[["All of it", "Near", "Cut"], 0], [["Far", "Cut"], 1]]);
  const [back] = all(made(cut, joinOps(cut, "pc1")));
  expect(back.notes?.map((n) => n.text)).toEqual(["All of it", "Near", "Cut", "Far"]);
  const ids = [...back.ends, ...back.nodes].map((x) => x.id);
  expect([...back.notes!.at(-1)!.at!, ...back.pictures![0].at!].every((id) => ids.includes(id))).toBe(true);
});
