import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import * as client from "@/components/workspace/catalog-client";

import type { ViewCable, ViewEnd, ViewHarness, ViewWire } from "../api";
import { UnusedWires } from "./bought-rows";
import { holds } from "./model";
import { boughtOps, inCable, onEnd, pinoutText } from "./pinout";

vi.mock("@/components/workspace/catalog-client", async (original) => ({ ...(await original<typeof client>()), listComponents: vi.fn(), readPinout: vi.fn() }));

const PIGTAIL = { lengthMm: 300, wires: [{ pin: "1", color: "black", awg: 28 }, { pin: "2", color: "red", stripe: "white", awg: 28 }, { pin: "3", awg: 28 }] };
const CROSSED = { lengthMm: 500, wires: [{ pin: "1", to: "2", color: "red" }, { pin: "2", to: "1", color: "blue" }, { pin: "3", to: "5", color: "green" }] };
const wire = (id: string, a: [string, string], b: [string, string], more: object = {}) => ({ id, a: { at: a[0], cavity: a[1] }, b: { at: b[0], cavity: b[1] }, ...more }) as unknown as ViewWire;
const end = (more: object = {}) => ({ id: "c1", kind: "connector", finish: "prewired", proposedParts: [], ...more }) as unknown as ViewEnd;
const core = (id: string, a: [string, string], b: [string, string]) => wire(id, a, b, { cable: "cb1", core: id });
const harness = (wires: ViewWire[]) => ({ id: "h1", wires }) as unknown as ViewHarness;
const cable = { id: "cb1", kind: "cable" } as ViewCable;

beforeEach(() => {
  vi.mocked(client.listComponents).mockResolvedValue({ items: [{ id: "p0", mpn: "PIGTAIL-LONG" }, { id: "p1", mpn: "Pigtail" }] } as never);
  vi.mocked(client.readPinout).mockResolvedValue({ ...PIGTAIL, updatedBy: null, updatedAt: null });
});

it("says how many wires of which size a part has, and how long", () => {
  expect(pinoutText(PIGTAIL)).toBe("3 × 28 AWG, 300 mm");
  expect(pinoutText({ wires: [{ pin: "1", mm2: 0.5 }, { pin: "2" }] })).toBe("1 × 0.5 mm², 1 wire");
});

it("finds a wire of the pinout for each pin once, and a cable's from either end", () => {
  const h = harness([wire("w1", ["s1", "1"], ["c1", "2"]), wire("w2", ["c1", "2"], ["c2", "2"]), wire("w3", ["c1", "9"], ["c2", "9"])]);
  expect(onEnd(h, end(), PIGTAIL).map(([w, p]) => [w.id, p.pin])).toEqual([["w1", "2"]]);
  const found = (wires: ViewWire[]) => inCable(harness(wires), cable, CROSSED).map(([w, p]) => [w.id, p.color]);
  expect(found([core("w1", ["c1", "1"], ["c2", "2"]), core("w2", ["c2", "5"], ["c1", "3"])])).toEqual([["w1", "red"], ["w2", "green"]]);
  expect(found([core("w1", ["c1", "2"], ["c2", "1"]), core("w2", ["c1", "5"], ["c2", "3"])])).toEqual([["w1", "red"], ["w2", "green"]]);
});

it("gives the wires of the chosen part its colors in the same step", async () => {
  const h = harness([wire("w1", ["c1", "2"], ["s1", "1"], { awg: 20 }), wire("w2", ["c1", "3"], ["s1", "1"], { color: "pink" })]);
  const ops = await boughtOps(h, { end: end() }, "PIGTAIL");
  expect(client.readPinout).toHaveBeenCalledWith("p1");
  expect(ops).toMatchObject([
    { list: "ends", ids: ["c1"], set: { part: "PIGTAIL" } }, { list: "wires", ids: ["w1"], set: { color: "red", stripe: "white", awg: null, mm2: null, part: null } }, { list: "wires", ids: ["w2"], set: { awg: null } },
  ]);
  // A color the part does not state stays.
  expect((ops[2] as unknown as { set: object }).set).not.toHaveProperty("color");
  vi.mocked(client.listComponents).mockRejectedValue(new Error("Offline"));
  expect(await boughtOps(h, { end: end() }, "PIGTAIL")).toHaveLength(1);
  expect(await boughtOps(h, { end: end() }, null)).toMatchObject([{ set: { part: null } }]);
});

it("lists the wires nothing is joined to", () => {
  render(<UnusedWires harness={harness([wire("w1", ["c1", "1"], ["s1", "1"])])} end={end({ pinout: PIGTAIL })} />);
  expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["2red/white", "3"]);
});

it("says what holds the wires, and what is still to be chosen", () => {
  expect([holds(end()), holds(end({ part: "P" })), holds(end({ finish: undefined, comesWith: "cb1" })), holds(end({ finish: undefined })), holds(end({ finish: "solder" }))]).toEqual([
    { text: "Pre-wired, no part", open: true }, { text: "Pre-wired, P", open: false }, { text: "Comes with CB1", open: false }, { text: "No housing", open: true }, { text: "Soldered", open: false }]);
});
