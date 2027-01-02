import { expect, it } from "vitest";

import { parseTable } from "@/features/supply/bom-file-model";

import type { Op, SystemDocument, ViewHarness, ViewPin } from "../api";
import { fitView } from "../use-system";
import { changesBetween, preview, undoOps } from "../working-copy";
import { findHeader, guessMapping, importOps, readColour, readLength, readRows, type Row } from "./wire-import";

const cav = (at: string, cavity: string) => ({ at, cavity });
const pins = Array.from({ length: 8 }, (_, i) => ({ number: String(i + 1), name: null, net: null, reserved: i === 7, wires: [], contact: null, seal: null, plug: null }));
const link: Op = { op: "connect", id: "l1", kind: "link", a: { occ: "a", conn: "J1" }, b: { occ: "b", conn: "J2" } };

function shown(document: SystemDocument): ViewHarness {
  const own = document.harnesses![0];
  const ends = own.ends!.map((e) => ({ ...e, name: `${e.occ} ${e.conn}`, at: null, assembly: 0, proposedParts: [], proposedContacts: [], proposedBackshell: null, pins: pins as unknown as ViewPin[] }));
  return fitView({ occurrences: [], connections: [], harnesses: [{ ...own, ends, wires: [], nodes: [], bundles: [], cables: [], proposed: [], bom: [] }] } as never, document).harnesses[0];
}

const BASE = preview({}, [link, { op: "add-harness", id: "h1", name: "Main", links: ["l1"] }, {
  op: "add-harness-items", harness: "h1", list: "wires", items: [
    { a: cav("c1", "1"), b: cav("c2", "1"), awg: 22, color: "red", stripe: "white", part: "M22759", lengthMm: 347, markers: ["A1", "B1"], note: "Keep, \"short\"" },
    { a: cav("c1", "2"), b: cav("c2", "2"), mm2: 0.35, label: "Heater" },
    { a: cav("c1", "3"), b: { at: "c2", land: "backshell" } }],
}]);
const H = shown(BASE);
const plan = (text: string, h = H) => {
  const table = parseTable(text);
  const header = findHeader(table);
  return readRows(h, table.slice(header + 1), guessMapping(table[header] ?? table[0], table.slice(header + 1)));
};
const said = (rows: Row[]) => rows.map((r) => [r.wire?.id ?? null, r.status, r.why ?? r.set]);
const wires = (document: SystemDocument) => Object.fromEntries(document.harnesses![0].wires!.map((w) => [w.id, w]));
const done = (rows: Row[], from = BASE) => wires(preview(from, importOps(shown(from), rows, from.harnesses![0].wires!)));

/** As `harness_outputs.wire_rows` prints `BASE`. */
const EXPORTED = `\uFEFFwire,signal,from,from_connector,from_pin,from_pin_name,to,to_connector,to_pin,to_pin_name,awg,mm2,color,stripe,part,cable,core,twist,label,markers,cut_length_mm,length_source,bundles,note,from_strip_mm,to_strip_mm,not_in_catalog,comes_with,system,harness,part_number,part_revision,revision,date,hidden_boards
W1,VCC,C1,a J1,1,Pin_1,C2,b J2,1,VCC,22,,red,white,M22759,,,,,A1 / B1,347,Typed,,"Keep, ""short""",1.5,1.5,,,Sat,Main,CBL-1,A,3,2027-01-02,
W2,,C1,a J1,2,,C2,b J2,2,,,0.35,,,,,,,Heater,,,Unknown,,,,,,,Sat,Main,CBL-1,A,3,2027-01-02,
W3,,C1,a J1,3,,C2,b J2,Backshell,,,,,,,,,,,,,Unknown,,,,,,,Sat,Main,CBL-1,A,3,2027-01-02,
`;

it("reads the exported wire list back unchanged", () => {
  const view = { ...H, wires: H.wires.map((w) => ({ ...w, gauge: w.awg ?? null, sizeMm2: w.mm2 ?? null, cutFrom: w.part ?? null, cutMm: w.lengthMm ?? null })) };
  const rows = plan(EXPORTED, view);
  expect(said(rows)).toEqual([["w1", "same", {}], ["w2", "same", {}], ["w3", "same", {}]]);
  expect(importOps(view, rows, [])).toEqual([]);
});

it("finds the columns of other people's lists", () => {
  expect(guessMapping(["End A", "Cavity A", "End B", "Cavity B", "Gauge", "Colour", "Cut (mm)", "Batch"])).toEqual(["from", "fromPin", "to", "toPin", "awg", "color", "lengthMm", null]);
  expect(guessMapping(["Wire No.", "From Connector", "From Pin", "To Connector", "To Pin", "Size mm²", "Length (in)", "Wire P/N", "Comments"]))
    .toEqual(["wire", "from", "fromPin", "to", "toPin", "mm2", "lengthIn", "part", "note"]);
  expect(findHeader([["Harness 12", "", ""], ["From", "To", "AWG"], ["C1-1", "C2-1", "22"]])).toBe(1);
  expect(findHeader([["C1-1", "C2-1", "22"]])).toBe(-1);
});

it("reads colours and lengths as they are written", () => {
  expect(["red", "RD", "WHT/BLK", "Red w/ White stripe", "gray"].map(readColour)).toEqual(
    [["red", null], ["red", null], ["white", "black"], ["red", "white"], ["grey", null]].map(([color, stripe]) => ({ color, stripe })));
  expect(["W/BK", "w/r", "R/W"].map(readColour)).toEqual([{ color: "white", stripe: "black" }, { color: "white", stripe: "red" }, { color: "red", stripe: "white" }]);
  expect([readColour("turquoise"), readColour("red/mauve"), readColour("")]).toEqual([null, null, null]);
  expect([readLength("300", "mm"), readLength("12,5 cm", "mm"), readLength("12", "in"), readLength("1.5 ft", "mm"), readLength("long", "mm"), readLength("-3", "mm")]).toEqual([300, 125, 304.8, 457.2, null, null]);
});

it("adds, changes and refuses by the row, and leaves the rest alone", () => {
  const rows = plan("Wire,From,To,Size,Colour,Length\nW1,C1-1,C2-1,20,RD,\n,C1-4,C2-4,#24,WH/BK,300 mm\nW2,,,,blue,-\n,C1-9,C2-5,,,\nW1,,,,,5\n,C1-5,,,,\nW9,,,,red,");
  expect(said(rows)).toEqual([
    ["w1", "changed", { awg: 20, mm2: null }],
    [null, "new", { a: cav("c1", "4"), b: cav("c2", "4"), awg: 24, mm2: null, color: "white", stripe: "black", lengthMm: 300 }],
    ["w2", "changed", { color: "blue" }],
    [null, "refused", "C1 has no pin 9"],
    ["w1", "refused", "W1 is in the list twice"],
    [null, "refused", "From and To are needed"],
    [null, "refused", "No W9 here"],
  ]);
  const now = done(rows);
  expect(now.w1).toMatchObject({ awg: 20, color: "red", stripe: "white", lengthMm: 347 });
  expect(now.w4).toEqual({ id: "w4", a: cav("c1", "4"), b: cav("c2", "4"), awg: 24, color: "white", stripe: "black", lengthMm: 300 });
  expect(Object.keys(now)).toHaveLength(4);
});

it("knows a wire by its pins, whichever way round, and keeps a name of its own", () => {
  const rows = plan("Conductor Name,From,To\nCAN_H,C2-1,C1-1\nheater,,\nW77,C1-5,C2-5");
  expect(said(rows)).toEqual([["w1", "changed", { label: "CAN_H" }], ["w2", "same", {}], [null, "new", { a: cav("c1", "5"), b: cav("c2", "5") }]]);
});

it("lets wires take each other's pins, and refuses a pin that stays in use", () => {
  const swap = plan("Wire,From,To\nW1,C1-2,C2-1\nW2,C1-1,C2-2");
  expect(said(swap).map(([, status]) => status)).toEqual(["changed", "changed"]);
  const now = done(swap);
  expect([now.w1.a, now.w2.a, now.w1.part, now.w2.label]).toEqual([cav("c1", "2"), cav("c1", "1"), "M22759", "Heater"]);
  expect(importOps(H, swap, BASE.harnesses![0].wires!).map((op) => op.op)).toEqual(["remove-harness-items", "add-harness-items"]);
  // W2 cannot go to a reserved pin, so it keeps the one W1 wanted.
  expect(said(plan("Wire,From,To\nW1,C1-2,C2-1\nW2,C1-8,C2-2"))).toEqual([["w1", "refused", "C1-2 has W2"], ["w2", "refused", "C1-8 is reserved"]]);
  expect(said(plan("From,To,Note\nC1-8,C2-8,Spare\nC1-4,C2-4,\nC1-4,C2-5,"))).toMatchObject([[null, "new", {}], [null, "new", {}], [null, "refused", "C1-4 has another row's wire"]]);
});

/** `BASE` with more wires, shown with the sizes, parts and lengths they have. */
const withWires = (...more: Record<string, unknown>[]) => {
  const document = preview(BASE, [{ op: "add-harness-items", harness: "h1", list: "wires", items: more } as Op]);
  const view = shown(document);
  return { document, view: { ...view, wires: view.wires.map((w) => ({ ...w, gauge: w.awg ?? null, sizeMm2: w.mm2 ?? null, cutFrom: w.part ?? null, cutMm: w.lengthMm ?? null })) } };
};

it("tells wires of one name apart by their pins", () => {
  const { view } = withWires({ a: cav("c1", "4"), b: cav("c2", "4"), label: "GND" }, { a: cav("c1", "5"), b: cav("c2", "5"), label: "GND" });
  expect(said(plan("Wire,From,To,Colour\nGND,C1-5,C2-5,black\nGND,C1-4,C2-4,black\nGND,C1-6,C2-6,black", view))).toEqual([
    ["w5", "changed", { color: "black" }], ["w4", "changed", { color: "black" }],
    [null, "new", { a: cav("c1", "6"), b: cav("c2", "6"), color: "black", label: "GND" }]]);
  // A name alone does not say which of the two.
  expect(said(plan("Wire,Colour\nGND,black", view))).toEqual([[null, "refused", "No GND here"]]);
  // One name, but neither end: another wire that happens to be called the same.
  expect(said(plan("Wire,From,To\nHeater,C1-6,C2-6", view))).toMatchObject([[null, "new", { label: "Heater" }]]);
});

it("gives parallel wires each the row most like it", () => {
  const land = (at: string) => ({ at, land: "backshell" });
  const { view } = withWires({ a: land("c1"), b: land("c2"), color: "green", awg: 20 }, { a: land("c1"), b: land("c2"), color: "black", awg: 24 });
  expect(said(plan("From,To,AWG,Colour\nC1-Backshell,C2-Backshell,24,black\nC1-Backshell,C2-Backshell,20,green", view))).toEqual([["w5", "same", {}], ["w4", "same", {}]]);
});

it("turns a row written from the other end, with its markers", () => {
  const rows = plan("Wire,From,To,Markers\nW1,C2-1,C1-1,B1 / A1\nW2,C2-4,C1-2,");
  expect(said(rows)).toEqual([["w1", "same", {}], ["w2", "changed", { b: cav("c2", "4") }]]);
  expect(rows[1].cells).toMatchObject({ from: { text: "C1-2" }, to: { text: "C2-4", was: "C2-2" } });
});

it("keeps what it has no word for, and does not touch a stripe it is not told of", () => {
  const { view } = withWires({ a: cav("c1", "4"), b: cav("c2", "4"), color: "turquoise" });
  const rows = plan("Wire,Colour,Stripe\nW4,turquoise,\nW1,blue,\nW2,,white", view);
  expect(said(rows)).toEqual([["w4", "same", {}], ["w1", "changed", { color: "blue" }], ["w2", "changed", { stripe: "white" }]]);
  expect(rows[1].cells.color).toEqual({ text: "blue/white", was: "red/white", changed: true });
  expect(said(plan("From,To,Stripe\nC1-5,C2-5,white"))).toEqual([[null, "refused", "A stripe needs a color"]]);
});

it("reads a size without a unit by its numbers, and a pin without its connector as the wire's own", () => {
  expect(guessMapping(["From", "To", "Size"], [["C1-1", "C2-1", "0.5"], ["C1-2", "C2-2", "1"]])).toEqual(["from", "to", "mm2"]);
  expect(guessMapping(["From", "To", "Size"], [["C1-1", "C2-1", "22"]])).toEqual(["from", "to", "awg"]);
  // What is crimped on is no pin.
  expect(guessMapping(["From", "From Terminal", "To", "To Contact"])).toEqual(["from", null, "to", null]);
  expect(said(plan("Wire,From Pin,To\nW1,4,\n,4,C2-4"))).toEqual([["w1", "changed", { a: cav("c1", "4") }], [null, "refused", "Which connector has pin 4"]]);
});

it("refuses what the engine would, and not the rows beside it", () => {
  const long = "x".repeat(121);
  expect(said(plan(`From,To,Label,Length\nC1-4,C2-4,${long},\nC1-5,C2-5,,2000000\nC1-6,C2-6,ok,`))).toEqual([
    [null, "refused", "Label is over 120 characters"], [null, "refused", "2000000 is too long"], [null, "new", { a: cav("c1", "6"), b: cav("c2", "6"), label: "ok" }]]);
});

it("reads a few thousand wires at once", () => {
  const rows = Array.from({ length: 5000 }, () => "W1,C1-1,C2-1");
  const began = performance.now();
  expect(plan(`Wire,From,To\n${rows.join("\n")}`).filter((r) => r.status === "refused")).toHaveLength(4999);
  expect(performance.now() - began).toBeLessThan(2000);
});

it("turns a wire by its connectors when it moves to other pins", () => {
  expect(said(plan("Wire,From,To\nW1,C2-3,C1-3"))).toMatchObject([["w1", "changed", { b: cav("c2", "3") }]].map(([id]) => [id, "refused", "C1-3 has W3"]));
  expect(said(plan("Wire,From,To\nW1,C2-4,C1-4"))).toEqual([["w1", "changed", { a: cav("c1", "4"), b: cav("c2", "4") }]]);
});

it("takes a pin from its own column as it is written", () => {
  const named = ["1", "-1", "-"].map((number) => ({ ...pins[0], number })) as unknown as ViewPin[];
  const view = { ...H, wires: [], ends: H.ends.map((e) => ({ ...e, pins: named })) };
  expect(said(plan("From,From Pin,To,To Pin\nC1,-1,C2,-", view))).toEqual([[null, "new", { a: cav("c1", "-1"), b: cav("c2", "-") }]]);
});

it("reads lengths in inches from pasted rows, whole gauges and colours in any case", () => {
  expect(said(plan("From\tTo\tLength\nC1-4\tC2-4\t12\"\nC1-5\tC2-5\t14\"")).map(([, status, set]) => [status, (set as { lengthMm: number }).lengthMm])).toEqual([["new", 304.8], ["new", 355.6]]);
  expect(guessMapping(["From", "To", "Size"], [["C1-1", "C2-1", "22.0"]])[2]).toBe("awg");
  const { view } = withWires({ a: cav("c1", "4"), b: cav("c2", "4"), color: "Turquoise" });
  expect(said(plan("Wire,Colour\nW4,Turquoise", view))).toEqual([["w4", "same", {}]]);
});

it("gives a pin to the next row that wants it when the first one cannot be used", () => {
  // W1 wants a pin W2 keeps after all, which leaves C1-4 to the last row.
  expect(said(plan("Wire,From,To\nW1,C1-4,C2-2\n,C1-4,C2-6\nW2,C1-8,C2-5"))).toMatchObject([["w1", "refused", "C2-2 has W2"], [null, "new", {}], ["w2", "refused", "C1-8 is reserved"]]);
});

it("takes back more different changes than one batch has room for", () => {
  const many = preview(BASE, [{ op: "add-harness-items", harness: "h1", list: "wires", items: Array.from({ length: 600 }, (_, i) => ({ a: { at: "c1", land: "open" }, b: { at: "c2", land: "open" }, lengthMm: i + 1, label: `L${i}` })) } as Op]);
  const view = shown(many);
  const rows = readRows({ ...view, wires: view.wires.map((w) => ({ ...w, cutMm: w.lengthMm ?? null })) }, view.wires.slice(3).map((w) => [w.id, "5000"]), ["wire", "lengthMm"]);
  const ops = importOps(view, rows, many.harnesses![0].wires!);
  const after = preview(many, ops);
  const back = undoOps(after, changesBetween(many, after))!;
  expect(back.length).toBeLessThan(500);
  expect(preview(after, back).harnesses![0].wires).toEqual(many.harnesses![0].wires);
});

it("reads past the mark a list of ours puts before what looks like a formula", () => {
  const rows = plan("wire,from,from_pin,to,to_pin,label\nW1,C1,1,C2,1,\u200b+12V\n\u200bW2,C1,2,C2,2,Heater");
  expect(said(rows)).toEqual([["w1", "changed", { label: "+12V" }], ["w2", "same", {}]]);
});
