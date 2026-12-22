import { expect, it } from "vitest";

import type { Op, SystemDocument, ViewHarness, ViewPin } from "../api";
import { fitView } from "../use-system";
import { preview } from "../working-copy";
import { curve, groupMarks, wiringGeometry } from "./geometry";
import { loom, stack } from "./loom";
import { facings, joined, places, startOps, unrouted } from "./layout-model";
import { deleteOps, groupOps, insertOps, netsDiffer, parsePoint, refusal } from "./model";
import { pasteRows } from "./table-edits";

const cav = (at: string, cavity: string) => ({ at, cavity });
const link = (id: string, a: string, b: string): Op => ({ op: "connect", id, kind: "link", a: { occ: a, conn: "J1" }, b: { occ: b, conn: "J2" } });
const add = (list: string, what: object[]): Op => ({ op: "add-harness-items", harness: "h1", list, items: what });
const NETS: Record<string, string> = { 1: "/VCC", 2: "/GND", 3: "/TX", 4: "/RX" };
const pins = Array.from({ length: 8 }, (_, i) => ({ number: String(i + 1), name: null, net: NETS[i + 1] ?? null, reserved: i === 7 }));

/** The harness as the page has it, with eight pins an end; pin 8 is reserved. */
function shown(document: SystemDocument): ViewHarness {
  const own = document.harnesses![0];
  const ends = own.ends!.map((e) => ({ ...e, name: `${e.occ} ${e.conn}`, assembly: 0, proposedParts: [],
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
});

it("reads a pin the way people write it", () => {
  const h = shown(BASE);
  for (const text of ["C1-3", "c1 3", "J1.3", "a J1-3"]) expect(parsePoint(h, text)).toEqual(cav("c1", "3"));
  expect(parsePoint(h, "C1-99")).toEqual({ error: "C1 has no pin 99" });
  expect(parsePoint(h, "J9-1")).toEqual({ error: "No J9-1 here" });
});

it.each(["splice", "resistor", "diode", "inline"] as const)("puts a %s into a wire and heals the wire when it goes", (what) => {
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
  expect(result).toMatchObject({ added: 1, changed: 1, refused: ["Row 4: C2-3 is used twice", "Row 5: C2-8 is reserved", "Row 6: thick is not a gauge"] });
  const next = after(result.ops);
  expect(lines(next)).toEqual(["w1 c1-1 c2-1", "w2 c1-2 c2-2", "w3 c1-3 c2-3"]);
  expect(next.wires[0]).toMatchObject({ awg: 24, color: "red", stripe: "white" });
});

it("lists used pins first, and draws a wire between the facing sides", () => {
  const g = wiringGeometry(BASE, shown(BASE), new Set());
  expect(g.cards.map((c) => [c.rows.length, c.hidden, c.side])).toEqual([[2, 6, 1], [2, 6, -1]]);
  expect(wiringGeometry(BASE, shown(BASE), new Set(["c1"])).cards[0].rows).toHaveLength(8);
  const [a, , , b] = curve(g.ports.get("c1/1")!, g.ports.get("c2/1")!);
  expect(a.x).toBeLessThan(b.x);
  const twisted = preview(BASE, groupOps(BASE, shown(BASE), "twist", shown(BASE).wires).ops);
  expect(groupMarks(shown(twisted), wiringGeometry(twisted, shown(twisted), new Set()))).toHaveLength(1);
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
