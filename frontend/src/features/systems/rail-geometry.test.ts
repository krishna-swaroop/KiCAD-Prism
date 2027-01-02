import { expect, it } from "vitest";

import type { Point3, Seat, ViewHarness } from "./api";
import { faceOf, minPitch, packed, sectionOf } from "./rail-geometry";
import { traceRows } from "./trace";

const seat = (normal: Point3, key: Point3, pins: Record<string, Point3>) => ({ pointMm: [0, 0, 0], normal, source: "footprint", pins, housing: { atMm: [0, 0, 0], key, sizeMm: [1, 1, 1] } }) as unknown as Seat;

it("shows a connector from behind, not mirrored", () => {
  // Looking down on a board from above, X runs right and Y up. Pin 1 is at the left, so the rows' key points to -X.
  const above = seat([0, 0, 1], [-1, 0, 0], { 1: [0, 2, 0], 2: [2, 2, 0], 3: [0, 0, 0], 4: [2, 0, 0] });
  expect(faceOf(above, ["1", "2", "3", "4"])).toEqual([
    { number: "1", x: 0, y: 0 }, { number: "2", x: 2, y: 0 }, { number: "3", x: 0, y: 2 }, { number: "4", x: 2, y: 2 },
  ]);
  // The same connector on the edge at +X, seen from out there: +Y is at the right, Z is up.
  const edge = seat([1, 0, 0], [0, -1, 0], { 1: [0, 0, 5], 2: [0, 2, 5], 3: [0, 0, 3], 4: [0, 2, 3] });
  expect(faceOf(edge, ["1", "2", "3", "4"])).toEqual(faceOf(above, ["1", "2", "3", "4"]));
});

it("shows no face when a contact's place is unknown or two would cover each other", () => {
  const pins: Record<string, Point3> = { 1: [0, 0, 0], 2: [2, 0, 0], 3: [2, 0, 9] };
  expect(faceOf(null, ["1", "2"])).toBeNull();
  expect(faceOf(seat([0, 0, 1], [-1, 0, 0], pins), ["1", "2", "9"])).toBeNull();
  expect(faceOf(seat([0, 0, 1], [-1, 0, 0], pins), ["1", "2", "3"])).toBeNull();
});

it("packs circles without overlap", () => {
  const discs = packed([2, 1, 1, 3, 1.5, 1, 1, 0.5].map((d, i) => ({ id: `w${i}`, d })));
  expect(discs).toHaveLength(8);
  discs.forEach((a, i) => discs.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan((a.d + b.d) / 2 - 1e-3)));
});

const wire = (id: string, core?: string) => ({ id, core, diameterMm: 1 });
const harness = {
  wires: [wire("w1"), wire("w2", "1"), wire("w3", "2"), wire("w4", "S")],
  cables: [{ id: "cb1", kind: "cable", wires: ["w2", "w3", "w4"], odMm: 4 }],
} as unknown as Pick<ViewHarness, "wires" | "cables">;

it("cuts a bundle through with a cable's cores inside its jacket and its shield left out", () => {
  const cut = sectionOf(harness, ["w1", "w2", "w3", "w4"])!;
  expect(cut.discs.map((d) => d.id).sort()).toEqual(["cb1", "w1", "w2", "w3"]);
  const jacket = cut.discs.find((d) => d.id === "cb1")!;
  for (const id of ["w2", "w3"]) {
    const core = cut.discs.find((d) => d.id === id)!;
    expect(Math.hypot(core.x - jacket.x, core.y - jacket.y) + core.d / 2).toBeLessThanOrEqual(jacket.d / 2);
  }
  expect(sectionOf(harness, [])).toBeNull();
});

it("draws a twisted pair once, inside the cable it runs in", () => {
  const pair = {
    wires: ["w1", "w2", "w3", "w4"].map((id) => wire(id)),
    cables: [{ id: "tw1", kind: "twist", wires: ["w3", "w4"] }, { id: "cb1", kind: "cable", wires: ["w1", "w2", "w3", "w4"], odMm: 5 }],
  } as unknown as Pick<ViewHarness, "wires" | "cables">;
  const cut = sectionOf(pair, ["w1", "w2", "w3", "w4"])!;
  expect(cut.discs.map((d) => d.id).sort()).toEqual(["cb1", "tw1", "w1", "w2", "w3", "w4"]);
  const inside = (id: string, of: string) => {
    const [a, b] = [id, of].map((x) => cut.discs.find((d) => d.id === x)!);
    expect(Math.hypot(a.x - b.x, a.y - b.y) + a.d / 2).toBeLessThanOrEqual(b.d / 2 + 1e-9);
  };
  for (const id of ["tw1", "w1", "w2", "w3", "w4"]) inside(id, "cb1");
  for (const id of ["w3", "w4"]) inside(id, "tw1");
});

it("keeps a net's last way on in its lane and turns the others off it", () => {
  const from = (segment: number) => ({ from: { segment } });
  const rows = traceRows([{ from: null }, from(0), from(1), from(0)] as never);
  expect(rows.map((r) => [r.index, r.lane, r.past, r.turns, r.goesOn])).toEqual([
    [0, 0, [], false, true], [1, 1, [0], true, true], [2, 1, [0], false, false], [3, 0, [], false, false],
  ]);
});

it("detects cross-cell overlaps in faceOf and computes exact minPitch on 400 pins", () => {
  // Two pins straddling the 0.2 mm grid boundary (0.19 and 0.21 -> distance 0.02 < 0.2).
  const close = seat([0, 0, 1], [-1, 0, 0], { 1: [0, 0, 0], 2: [-0.19, 0, 0], 3: [-0.21, 0, 0] });
  expect(faceOf(close, ["1", "2", "3"])).toBeNull();

  // 400-pin 20x20 grid with 1.27 mm pitch plus one slightly closer pair at 0.8 mm.
  const pins = Array.from({ length: 400 }, (_, i) => String(i + 1));
  const map: Record<string, Point3> = Object.fromEntries(pins.map((n, i) => [n, [-(i % 20) * 1.27, Math.floor(i / 20) * 1.27, 0]]));
  map["2"] = [-0.8, 0, 0];
  const face = faceOf(seat([0, 0, 1], [-1, 0, 0], map), pins)!;
  expect(face).toHaveLength(400);
  expect(minPitch(face)).toBeCloseTo(0.8, 6);
});

it("packs 60 mixed-size wires tightly without overlap", () => {
  const sizes = Array.from({ length: 60 }, (_, i) => ({ id: `w${i}`, d: 0.8 + (i % 5) * 0.3 }));
  const discs = packed(sizes);
  expect(discs).toHaveLength(60);
  for (let i = 0; i < discs.length; i += 1) {
    for (let j = i + 1; j < discs.length; j += 1) {
      expect(Math.hypot(discs[i].x - discs[j].x, discs[i].y - discs[j].y)).toBeGreaterThan((discs[i].d + discs[j].d) / 2 - 1e-3);
    }
  }
});
