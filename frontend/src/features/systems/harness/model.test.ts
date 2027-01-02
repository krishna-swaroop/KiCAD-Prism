import { expect, it } from "vitest";

import type { Op, SystemDocument, ViewHarness, ViewPin } from "../api";
import { fitView } from "../use-system";
import { preview } from "../working-copy";
import { curve, wiringGeometry } from "./geometry";
import { allParts } from "./runs";
import { trunksOf } from "./trunks";
import { loom, stack } from "./loom";
import { landing, layoutDraft, planned } from "./layout-edit";
import { facings, joined, places, startOps, unrouted } from "./layout-model";
import { deleteOps, groupOps, insertOps, netsDiffer, parsePoint, readNumber, readSize, refusal, sizeText, ungroupOps } from "./model";
import { parseCell, pasteRows } from "./table-edits";

const cav = (at: string, cavity: string) => ({ at, cavity });
const link = (id: string, a: string, b: string): Op => ({ op: "connect", id, kind: "link", a: { occ: a, conn: "J1" }, b: { occ: b, conn: "J2" } });
const add = (list: string, what: object[]): Op => ({ op: "add-harness-items", harness: "h1", list, items: what });
const NETS: Record<string, string> = { 1: "/VCC", 2: "/GND", 3: "/TX", 4: "/RX" };
const pins = Array.from({ length: 8 }, (_, i) => ({ number: String(i + 1), name: null, net: NETS[i + 1] ?? null, reserved: i === 7 }));

/** The harness as the page has it, with eight pins an end; pin 8 is reserved. */
function shown(document: SystemDocument): ViewHarness {
  const own = document.harnesses![0];
  const ends = own.ends!.map((e) => ({ ...e, name: `${e.occ} ${e.conn}`, at: null, assembly: 0, proposedParts: [], proposedContacts: [], proposedBackshell: null,
    pins: (e.ways ? pins.slice(0, e.ways) : pins).map((p) => ({ ...p, wires: [], contact: null, seal: null, plug: null })) as unknown as ViewPin[] }));
  return fitView({ occurrences: [], connections: [], harnesses: [{ ...own, ends, wires: [], nodes: [], bundles: [], cables: [], proposed: [], bom: [] }] } as never, document).harnesses[0];
}

const BASE = preview({}, [
  link("l1", "a", "b"), { op: "add-harness", id: "h1", name: "Main", links: ["l1"] },
  add("wires", [{ a: cav("c1", "1"), b: cav("c2", "1"), awg: 22 }, { a: cav("c1", "2"), b: cav("c2", "2") }]),
]);
const after = (ops: Op[], from = BASE) => shown(preview(from, ops));
const lines = (h: ViewHarness) => h.wires.map((w) => `${w.id} ${[w.a, w.b].map((e) => `${e.at}${e.cavity ? `-${e.cavity}` : ""}`).join(" ")}`);

it("says why a wire cannot finish on a pin, and what would let it", () => {
  const h = shown(BASE);
  expect(refusal(h, cav("c1", "3"), cav("c2", "3"))).toBeNull();
  expect(refusal(h, cav("c1", "3"), cav("c2", "1"))).toEqual({ message: "C2-1 has W1", fix: "share" });
  expect(refusal(h, cav("c1", "3"), cav("c2", "8"))).toEqual({ message: "C2-8 is reserved", fix: "note" });
  expect(netsDiffer(h, cav("c1", "3"), cav("c2", "4"))).toBe(true);
  // Moving a wire onto its own far end is refused even when another wire shares that pin.
  const shared = shown(preview(BASE, [add("wires", [{ a: cav("c1", "3"), b: cav("c2", "1"), shared: true }])]));
  expect(refusal(shared, cav("c1", "1"), cav("c2", "1"), ["w1"])).toEqual({ message: "W1 ends there already" });
});

it("reads a pin the way people write it", () => {
  const h = shown(BASE);
  for (const text of ["C1-3", "c1 3", "J1.3", "a J1-3"]) expect(parsePoint(h, text)).toEqual(cav("c1", "3"));
  expect(parsePoint(h, "C1-99")).toEqual({ error: "C1 has no pin 99" });
  expect(parsePoint(h, "J9-1")).toEqual({ error: "No J9-1 here" });
});

it.each(["splice", "resistor", "diode"] as const)("puts a %s into a wire and heals the wire when it goes", (what) => {
  const { ops, id } = insertOps(BASE, shown(BASE), what, [shown(BASE).wires[0]]);
  const inserted = preview(BASE, ops);
  const h = shown(inserted);
  expect(h.wires).toHaveLength(3);
  expect(h.wires[2]).toMatchObject({ b: cav("c2", "1"), awg: 22 });
  const gone = deleteOps(h, [id]);
  const back = after("ops" in gone ? gone.ops : [], inserted);
  expect(lines(back)).toEqual(lines(shown(BASE)));
  expect([back.ends.length, back.nodes.length]).toEqual([2, 0]);
});

it("keeps a splice that joins three wires, and frees the wires of a deleted cable", () => {
  const spliced = preview(preview(BASE, insertOps(BASE, shown(BASE), "splice", [shown(BASE).wires[0]]).ops), [add("wires", [{ a: cav("c2", "5"), b: { at: "s1" } }])]);
  expect(deleteOps(shown(spliced), ["s1"])).toEqual({ error: "S1 has W1, W3, W4" });
  expect(deleteOps(shown(BASE), ["c1"])).toEqual({ error: "C1 comes with its link" });
  const cabled = preview(BASE, groupOps(BASE, shown(BASE), "cable", shown(BASE).wires).ops);
  expect(shown(cabled).cables[0].wires).toEqual(["w1", "w2"]);
  const free = deleteOps(shown(cabled), ["cb1"]);
  expect(after("ops" in free ? free.ops : [], cabled)).toEqual(shown(BASE));
});

it("adds and changes wires from a pasted block, and says which rows it did not use", () => {
  const h = shown(BASE);
  const result = pasteRows(h, h.wires, "C1-1\tC2-1\t24\tred/white\nC1-2\tC2-2\nC1-3\tC2-3\t26\tblue\nC1-4\tC2-3\nC1-5\tC2-8\nC1-6\tC2-6\tthick", 0, "from");
  expect(result).toMatchObject({ added: 1, changed: 1, refused: ["Row 4: C2-3 is used twice", "Row 5: C2-8 is reserved", "Row 6: thick is not a wire size"] });
  const next = after(result.ops);
  expect(lines(next)).toEqual(["w1 c1-1 c2-1", "w2 c1-2 c2-2", "w3 c1-3 c2-3"]);
  expect(next.wires[0]).toMatchObject({ awg: 24, color: "red", stripe: "white" });
  // A blank line skips its row without shifting later lines onto earlier wires.
  const three = shown(preview(BASE, [add("wires", [{ a: cav("c1", "3"), b: cav("c2", "3") }])]));
  expect(parseCell(h, h.wires[0], "color", "RD/wht")).toEqual({ set: { color: "red", stripe: "white" } });
  expect(parseCell(h, h.wires[0], "stripe", "BK")).toEqual({ set: { stripe: "black" } });
  expect(parseCell(h, h.wires[0], "color", "/white")).toEqual({ error: "/white is not a color" });
  expect(parseCell(h, h.wires[0], "color", "mauve")).toEqual({ error: "mauve is not a color" });
  expect(pasteRows(h, h.wires, "Size\tColour\n24\tYE", 0, "size")).toMatchObject({ refused: [], changed: 1 });
  const gapped = pasteRows(three, three.wires, "24\n\t\n26", 0, "size");
  expect(gapped).toMatchObject({ added: 0, changed: 2, refused: [] });
  expect(after(gapped.ops, preview(BASE, [add("wires", [{ a: cav("c1", "3"), b: cav("c2", "3") }])])).wires.map((w) => w.awg)).toEqual([24, undefined, 26]);
  // A heading is one below blank lines too.
  expect(pasteRows(h, h.wires, "\nFrom\tTo\nC1-1\tC2-1", 0, "from")).toMatchObject({ refused: [] });
  // Pasting the same pin for both ends of an existing wire is refused.
  const selfLoop = pasteRows(h, h.wires, "C1-3\tC1-3", 0, "from");
  expect(selfLoop).toMatchObject({ added: 0, changed: 0, refused: ["Row 1: Same pin"] });
});

it("lists used pins first, and draws a wire between the facing sides", () => {
  const g = wiringGeometry(BASE, shown(BASE), new Set());
  expect(g.cards.map((c) => [c.rows.length, c.hidden, c.side])).toEqual([[2, 6, 1], [2, 6, -1]]);
  expect(wiringGeometry(BASE, shown(BASE), new Set(["c1"])).cards[0].rows).toHaveLength(8);
  const [a, , , b] = curve(g.ports.get("c1/1")!, g.ports.get("c2/1")!);
  expect(a.x).toBeLessThan(b.x);
  const twisted = preview(BASE, groupOps(BASE, shown(BASE), "twist", shown(BASE).wires).ops);
  const { trunks, strands } = trunksOf(shown(twisted), wiringGeometry(twisted, shown(twisted), new Set()).ports);
  expect([trunks.length, [...strands.keys()]]).toEqual([1, shown(twisted).wires.map((w) => w.id)]);
});

it("turns each end to its bundle, and counts the wires no bundle carries", () => {
  const h = shown(BASE);
  expect(unrouted(h)).toEqual([{ a: "c1", b: "c2", wires: ["w1", "w2"] }]);
  const laid = shown(preview(BASE, startOps(BASE, h)));
  const facing = facings(places(BASE, laid), laid.bundles);
  expect([facing.get("c1"), facing.get("c2")]).toEqual([{ x: 1, y: 0 }, { x: -1, y: 0 }]);
});

it("starts a layout: one bundle between two ends, a branch between more; deleting the branch joins what is left", () => {
  expect(after(startOps(BASE, shown(BASE))).bundles.map((b) => [b.a, b.b])).toEqual([["c1", "c2"]]);
  const spliced = preview(BASE, insertOps(BASE, shown(BASE), "splice", [shown(BASE).wires[0]]).ops);
  expect(after(startOps(spliced, shown(spliced)), spliced).bundles.map((b) => [b.a, b.b])).toEqual([["c1", "s1"], ["s1", "c2"]]);
  const three = preview(BASE, [link("l2", "a", "c"), { op: "set-harness", id: "h1", links: ["l1", "l2"] }]);
  const laid = preview(three, startOps(three, shown(three)));
  const h = shown(laid);
  expect(h.bundles).toHaveLength(3);
  expect(joined(h.bundles, "c1", "c3")).toBe(true);
  const two = preview(laid, [
    { op: "remove-harness-items", harness: "h1", list: "bundles", ids: ["b3"] },
    { op: "set-harness-items", harness: "h1", list: "bundles", ids: ["b1", "b2"], set: { lengthMm: 100 } },
  ]);
  const gone = deleteOps(shown(two), ["bp1"]);
  expect(after("ops" in gone ? gone.ops : [], two).bundles).toMatchObject([{ a: "c1", b: "c2", lengthMm: 200 }]);
});

it("draws every wire as one strand, and keeps the wires for one way out of a branch together", () => {
  const more = preview(BASE, [
    link("l2", "a", "c"), { op: "set-harness", id: "h1", links: ["l1", "l2"] },
    add("wires", [4, 5, 6].map((n) => ({ a: cav("c1", String(n)), b: n === 5 ? cav("c2", "5") : cav("c3", String(n)) }))),
  ]);
  const laid = preview(more, startOps(more, shown(more)));
  const h = shown(laid);
  // Ways and wires as the engine gives them: c1 to the branch, then on to c2 or c3.
  const by = (end: string) => h.bundles.find((b) => b.a === end)!.id;
  for (const w of h.wires) w.route = [by(w.a.at), by(w.b.at)];
  for (const b of h.bundles) b.wires = h.wires.filter((w) => w.route.includes(b.id)).map((w) => w.id);
  const { strands, joins, runs } = loom(places(laid, h), h);
  expect([strands.size, runs.length, joins.length]).toEqual([5, 3, 2]);
  // From top to bottom where the trunk reaches the branch: first the wires for the upper end.
  const lane = (id: string) => Number(strands.get(id)!.split("C")[2].trim().split(" ").at(-1));
  const y = (end: string) => places(laid, h).find((p) => p.id === end)!.y;
  const sorted = [...h.wires].sort((p, q) => lane(p.id) - lane(q.id)).map((w) => y(w.b.at));
  expect(new Set(sorted).size).toBe(2);
  expect(sorted).toEqual([...sorted].sort((p, q) => p - q));
});

it("stacks what is fitted to a connector behind its housing", () => {
  const h = after([{ op: "set-harness-items", harness: "h1", list: "ends", ids: ["c1"], set: { accessories: [{ kind: "boot" }, { kind: "backshell" }] } }]);
  const [c1, c2] = places(BASE, h);
  expect(stack(c1)).toEqual([{ kind: "backshell", from: 0, to: 22 }, { kind: "boot", from: 22, to: 48 }]);
  expect(stack(c2)).toEqual([]);
});

/** Four ends: c1 and c3 share a trunk that parts to c2 and c4. */
const FOUR = preview(BASE, [
  link("l2", "a", "c"), link("l3", "b", "d"), { op: "set-harness", id: "h1", links: ["l1", "l2", "l3"] },
  add("nodes", [{ id: "bp1", kind: "branch" }, { id: "bp2", kind: "branch" }]),
  add("bundles", [
    { id: "b1", a: "c1", b: "bp1", lengthMm: 100 }, { id: "b2", a: "c3", b: "bp1", lengthMm: 80 }, { id: "b3", a: "bp1", b: "bp2", lengthMm: 200, coverings: [{ kind: "braid", lengthMm: 100 }] },
    { id: "b4", a: "bp2", b: "c2", lengthMm: 60 }, { id: "b5", a: "bp2", b: "c4", lengthMm: 50 },
  ]),
  { op: "set-layout", items: Object.fromEntries(([["c1", 0, 0], ["c3", 0, 200], ["bp1", 100, 100], ["bp2", 300, 100], ["c2", 400, 0], ["c4", 400, 200]] as const).map(([id, lx, ly]) => [`h1/${id}`, { lx, ly }])) },
]);
type Edit = Parameters<typeof planned>[2];
const tree = (doc: SystemDocument) => shown(doc).bundles.map((b) => `${[b.a, b.b].sort().join("-")} ${b.lengthMm ?? "?"}`).sort();
/** Applies the edit one op at a time, as the engine does, and fails where the bundles would close a loop. */
function shaped(edit: Edit, from = FOUR): SystemDocument {
  const plan = planned(from, shown(from), edit);
  if ("error" in plan) throw new Error(plan.error);
  return plan.ops.reduce((doc, op) => {
    const next = preview(doc, [op]);
    const { bundles = [], ends = [], nodes = [] } = next.harnesses![0];
    bundles.forEach((b, i) => expect(joined(bundles.slice(0, i), b.a, b.b)).toBe(false));
    const known = new Set([...ends, ...nodes].map((x) => x.id));
    for (const b of bundles) expect([known.has(b.a), known.has(b.b)]).toEqual([true, true]);
    return next;
  }, from);
}

it("moves a connector to another bundle, keeping the lengths it does not touch", () => {
  const moved = shaped((d) => d.connect({ place: "c4" }, { bundle: "b1", at: { x: 25, y: 25 } }));
  // The branch it left no longer branches, so its two runs are one again.
  expect(tree(moved)).toEqual(["bp1-bp3 75", "bp1-c2 260", "bp1-c3 80", "bp3-c1 25", "bp3-c4 ?"].sort());
});

it("cuts a bundle without losing length or covering, and deleting the branch puts it back", () => {
  const cut = shaped((d) => d.branch({ bundle: "b3", at: { x: 150, y: 100 } }));
  expect(tree(cut)).toEqual(["bp1-bp3 50", "bp2-bp3 150", "bp1-c1 100", "bp1-c3 80", "bp2-c2 60", "bp2-c4 50"].sort());
  expect(shown(cut).bundles.flatMap((b) => b.coverings ?? []).reduce((n, c) => n + c.lengthMm!, 0)).toBe(100);
  const back = deleteOps(shown(cut), ["bp3"]);
  expect(tree(after2(back, cut))).toEqual(tree(FOUR));
});
const after2 = (result: ReturnType<typeof deleteOps>, from: SystemDocument) => preview(from, "ops" in result ? result.ops : []);

it("merges runs into one stretch and splits them again, end to end the same length", () => {
  const one = shaped((d) => d.split("b3"));
  expect(tree(one)).toEqual(["bp1-c1 100", "bp1-c2 260", "bp1-c3 80", "bp1-c4 250"].sort());
  const merged = shaped((d) => d.merge(["c2", "c4"]), one);
  expect(tree(merged)).toEqual(["bp1-bp3 112", "bp3-c2 148", "bp3-c4 138", "bp1-c1 100", "bp1-c3 80"].sort());
  expect(tree(after2(deleteOps(shown(FOUR), ["bp2"]), FOUR))).toEqual(tree(one));
  // Merging everything that leaves a branch moves the split along, with no idle branch left behind.
  expect(tree(shaped((d) => d.merge(["b4", "b5"])))).toEqual(["bp1-bp3 222", "bp3-c2 38", "bp3-c4 28", "bp1-c1 100", "bp1-c3 80"].sort());
});

it("gathers runs that do not meet into one trunk, by Merge or by dropping one on the other", () => {
  const two = preview(BASE, [
    link("l2", "a", "c"), link("l3", "d", "e"), { op: "set-harness", id: "h1", links: ["l1", "l3"] },
    add("bundles", [{ id: "b1", a: "c1", b: "c2", lengthMm: 200 }, { id: "b2", a: "c4", b: "c3", lengthMm: 300 }]),
    { op: "set-layout", items: { "h1/c1": { lx: 0, ly: 0 }, "h1/c2": { lx: 400, ly: 0 }, "h1/c3": { lx: 0, ly: 200 }, "h1/c4": { lx: 400, ly: 200 } } },
  ]);
  const trunk = ["bp1-bp2 80", "bp1-c1 60", "bp1-c3 110", "bp2-c2 60", "bp2-c4 110"].sort();
  expect(tree(shaped((d) => d.merge(["b1", "b2"]), two))).toEqual(trunk);
  expect(tree(shaped((d) => d.connect({ bundle: "b2", at: { x: 200, y: 200 } }, { bundle: "b1", at: { x: 200, y: 0 } }), two))).toEqual(trunk);
  // Short bundles (< 2.5 mm) keep their known lengths when merged or gathered.
  const tiny = preview(BASE, [
    link("l2", "a", "c"), link("l3", "d", "e"), { op: "set-harness", id: "h1", links: ["l1", "l3"] },
    add("bundles", [{ id: "b1", a: "c1", b: "c2", lengthMm: 1 }, { id: "b2", a: "c4", b: "c3", lengthMm: 2 }]),
    { op: "set-layout", items: { "h1/c1": { lx: 0, ly: 0 }, "h1/c2": { lx: 400, ly: 0 }, "h1/c3": { lx: 0, ly: 200 }, "h1/c4": { lx: 400, ly: 200 } } },
  ]);
  expect(tree(shaped((d) => d.merge(["b1", "b2"]), tiny))).toEqual(["bp1-bp2 0", "bp1-c1 0.5", "bp1-c3 1", "bp2-c2 0.5", "bp2-c4 1"].sort());
  const shortPair = preview(FOUR, [{ op: "set-harness-items", harness: "h1", list: "bundles", ids: ["b4"], set: { lengthMm: 1 } }, { op: "set-harness-items", harness: "h1", list: "bundles", ids: ["b5"], set: { lengthMm: 2 } }]);
  const shortMerged = shown(shaped((d) => d.merge(["b4", "b5"]), shortPair));
  expect(shortMerged.bundles.every((b) => b.lengthMm !== undefined)).toBe(true);
});

it.each<[string, Edit]>([
  ["Already joined", (d) => d.connect({ place: "c4" }, { place: "bp2" })],
  ["C1 already runs to C2", (d) => d.connect({ place: "c1" }, { place: "c2" })],
  ["Drop on a bundle or a connector", (d) => d.connect({ place: "c1" }, { board: { x: 0, y: 500 } })],
  ["These bundles do not meet", (d) => d.merge(["b1", "b4"])],
  ["Nothing else leaves here", (d) => d.merge(["b3", "b4", "b5"])],
])("refuses: %s", (message, edit) => {
  expect(planned(FOUR, shown(FOUR), edit)).toEqual({ error: message });
});

it("routes the wires no bundle carries, and carries on from what is there", () => {
  const bare = preview(FOUR, [add("wires", [{ a: cav("c3", "4"), b: cav("c4", "4") }]), { op: "remove-harness-items", harness: "h1", list: "bundles", ids: ["b5"] }]);
  expect(unrouted(shown(bare))).toHaveLength(1);
  const draft = layoutDraft(bare, shown(bare));
  draft.route();
  expect(unrouted(shown(preview(bare, draft.ops())))).toEqual([]);
});

it("finds what is under the cursor", () => {
  const h = shown(FOUR);
  expect(landing(places(FOUR, h), h, { x: 200, y: 105 }, 10)).toEqual({ bundle: "b3", at: { x: 200, y: 100 } });
  expect(landing(places(FOUR, h), h, { x: 395, y: 195 }, 10)).toEqual({ place: "c4" });
  expect(landing(places(FOUR, h), h, { x: 200, y: 300 }, 10)).toEqual({ board: { x: 200, y: 300 } });
});

it("lets go of a length typed for a whole wire when a splice cuts it, and carries its note on", () => {
  const typed = preview(BASE, [{ op: "set-harness-items", harness: "h1", list: "wires", ids: ["w1"], set: { lengthMm: 400, note: "Keep clear" } }]);
  const h = after(insertOps(typed, shown(typed), "splice", [shown(typed).wires[0]]).ops, typed);
  expect(h.wires.map((w) => w.lengthMm)).toEqual([undefined, undefined, undefined]);
  expect([h.wires[0].note, h.wires[2].note]).toEqual(["Keep clear", "Keep clear"]);
});

it("takes a cable's shield with it, and a cable or twist with nothing left to hold", () => {
  const h = shown(BASE);
  const cable = groupOps(BASE, h, "cable", h.wires);
  const made = preview(BASE, [...("ops" in cable ? cable.ops : []), add("wires", [{ a: { at: "c1", land: "backshell" }, b: { at: "c2", land: "backshell" }, cable: "cb1", core: "S" }])]);
  const gone = deleteOps(shown(made), ["cb1"]);
  expect(lines(after("ops" in gone ? gone.ops : [], made))).toEqual(lines(h));
  const cores = deleteOps(shown(made), ["w1", "w2"]);
  const left = after("ops" in cores ? cores.ops : [], made);
  expect([left.wires.length, left.cables.length]).toEqual([0, 0]);

  const twist = groupOps(BASE, h, "twist", h.wires);
  const pair = preview(BASE, "ops" in twist ? twist.ops : []);
  const one = after(ungroupOps(shown(pair), "twist", ["w1"]), pair);
  expect([one.cables.length, one.wires.map((w) => w.twist)]).toEqual([0, [undefined, undefined]]);
});

it("reads a wire's size in either unit, and a number alone in the one in use", () => {
  const read = (text: string, metric?: boolean) => { const size = readSize(text, metric); return size && sizeText(size.awg, size.mm2); };
  expect(["22", "22 AWG", "0.5", "0,5 mm2", "1 mm²", "22.5 awg", "60", "0 mm2", "-1", "thick", ""].map((t) => read(t)))
    .toEqual(["22 AWG", "22 AWG", "0.5 mm²", "0.5 mm²", "1 mm²", null, null, null, "-1 AWG", null, null]);
  expect(["1", "22 AWG"].map((t) => read(t, true))).toEqual(["1 mm²", "22 AWG"]);
  // A diameter is no area.
  expect(read("0.5 mm")).toBeNull();
  const next = after(pasteRows(shown(BASE), shown(BASE).wires, "0.5 mm²", 0, "size").ops);
  // A wire sized in gauges stays so where the harness is in mm².
  const h = { ...shown(BASE), defaults: { mm2: 0.5 } };
  const size = (wire: object) => parseCell(h, { ...h.wires[0], ...wire }, "size", "24");
  expect(size({ awg: 22, gauge: 22, sizeMm2: null })).toEqual({ set: { awg: 24, mm2: null } });
  expect(size({ gauge: null, sizeMm2: 0.5 })).toEqual({ set: { awg: null, mm2: 24 } });
  expect([next.wires[0].awg, next.wires[0].mm2]).toEqual([undefined, 0.5]);
});

it("reads a number with its unit or a decimal comma", () => {
  expect(["120", "120 mm", "12,5", "1,500", "24 AWG", "abc", ""].map((t) => readNumber(t, /awg/i.test(t) ? "AWG" : "mm"))).toEqual([120, 120, 12.5, null, 24, null, null]);
});

it("marks the lengths a cut or a gathering guessed, and drops where the whole was measured", () => {
  const measured = preview(BASE, [add("bundles", [{ a: "c1", b: "c2", lengthMm: 500, measured: { tool: "solidcraft", design: "Deck" } }])]);
  const plan = planned(measured, shown(measured), (d) => d.branch({ bundle: "b1", at: { x: 0, y: 0 } }));
  const cut = after("ops" in plan ? plan.ops : [], measured);
  expect(cut.bundles.reduce((n, b) => n + b.lengthMm!, 0)).toBe(500);
  expect(cut.bundles.map((b) => [b.estimated, b.measured])).toEqual([[true, undefined], [true, undefined]]);
  const typed = after([{ op: "set-harness-items", harness: "h1", list: "bundles", ids: ["b1"], set: { lengthMm: 90 } }], preview(measured, "ops" in plan ? plan.ops : []));
  expect(typed.bundles[0].estimated).toBeUndefined();
});

it("keeps what is bought with a bundle when two become one", () => {
  const parts = allParts({ parts: [{ part: "CLIP", quantity: 2 }, {}] }, { parts: [{ part: "CLIP" }, { part: "FERRITE" }] }, {});
  expect(parts).toEqual([{ part: "CLIP", quantity: 3 }, {}, { part: "FERRITE" }]);
  expect(allParts({}, {})).toBeUndefined();
  // A line takes 1000 at most.
  expect(allParts({ parts: [{ part: "CLIP", quantity: 600 }] }, { parts: [{ part: "CLIP", quantity: 600 }] })).toHaveLength(2);
});

it("keeps the other parts of a stretch that is shared no more", () => {
  const document = preview(FOUR, [{ op: "set-harness-items", harness: "h1", list: "bundles", ids: ["b3"], set: { parts: [{ part: "FERRITE" }] } }]);
  const bought = (doc: SystemDocument) => shown(doc).bundles.flatMap((b) => b.parts ?? []);
  expect(bought(shaped((d) => d.split("b3"), document))).toEqual([{ part: "FERRITE" }]);
  expect(bought(after2(deleteOps(shown(document), ["bp2"]), document))).toEqual([{ part: "FERRITE" }]);
});
