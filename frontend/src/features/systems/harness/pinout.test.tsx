import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import * as client from "@/components/workspace/catalog-client";

import type { ViewCable, ViewEnd, ViewHarness, ViewWire } from "../api";
import { BoughtPart, UnusedWires } from "./bought-rows";
import { holds } from "./model";
import { boughtOps, findPinout, inCable, onEnd, pinoutText } from "./pinout";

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
  vi.mocked(client.readPinout).mockResolvedValue(PIGTAIL);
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

it("tells a crossed pair's ends apart by its colors", () => {
  const pair = { wires: [{ pin: "1", to: "2", color: "red" }, { pin: "2", to: "1", color: "blue" }] };
  const drawn = (near: string, far: string) => [{ ...core("w1", [near, "1"], [far, "2"]), color: "Blue" }, { ...core("w2", [near, "2"], [far, "1"]), color: "red" }] as ViewWire[];
  for (const [near, far] of [["c1", "c2"], ["c2", "c1"]]) expect(inCable(harness(drawn(near, far)), cable, pair).map(([w, p]) => [w.id, p.color])).toEqual([["w1", "blue"], ["w2", "red"]]);
});

it("matches what the engine does, and clears a typed length only for one the part has", () => {
  const jumper = harness([wire("w1", ["c1", "2"], ["c1", "1"])]);
  expect(onEnd(jumper, end(), PIGTAIL).map(([w, p]) => [w.id, p.pin])).toEqual([["w1", "2"]]);
  const spliced = harness([{ ...core("w1", ["c1", "1"], ["s1", ""]), b: { at: "s1" } } as ViewWire]);
  expect(inCable(spliced, cable, PIGTAIL)).toEqual([]);
  const cores = harness([core("w1", ["c1", "1"], ["c2", "2"])]);
  const cleared = (pinout: typeof CROSSED | { wires: typeof CROSSED.wires }) => "lengthMm" in (boughtOps(cores, { cable }, "CABLE", pinout)[1] as unknown as { set: object }).set;
  expect([cleared(CROSSED), cleared({ wires: CROSSED.wires })]).toEqual([true, false]);
});

it("gives the wires of the chosen part its colors in the same step", () => {
  const h = harness([wire("w1", ["c1", "2"], ["s1", "1"], { awg: 20 }), wire("w2", ["c1", "3"], ["s1", "1"], { color: "pink" })]);
  const ops = boughtOps(h, { end: end() }, "PIGTAIL", PIGTAIL);
  expect(ops).toMatchObject([
    { list: "ends", ids: ["c1"], set: { part: "PIGTAIL" } }, { list: "wires", ids: ["w1"], set: { color: "red", stripe: "white", awg: null, mm2: null, part: null } }, { list: "wires", ids: ["w2"], set: { awg: null } },
  ]);
  // A color the part does not state stays.
  expect((ops[2] as unknown as { set: object }).set).not.toHaveProperty("color");
  expect(boughtOps(h, { end: end() }, "PIGTAIL", null)).toHaveLength(1);
});

it("finds the part by its whole number, and only the last one chosen counts", async () => {
  expect((await findPinout("PIGTAIL"))?.lengthMm).toBe(300);
  expect(client.readPinout).toHaveBeenCalledWith("p1");
  const onApply = vi.fn();
  render(<BoughtPart harness={harness([])} item={{ end: end() }} pinout={undefined} canEdit onApply={onApply} />);
  const choose = (mpn: string) => { const field = screen.getByRole("textbox", { name: "Part" }); fireEvent.change(field, { target: { value: mpn } }); fireEvent.blur(field); };
  let slow = () => {};
  vi.mocked(client.listComponents).mockImplementationOnce(() => new Promise((done) => { slow = () => done({ items: [] } as never); }));
  choose("SLOW");
  choose("PIGTAIL");
  await waitFor(() => expect(onApply).toHaveBeenCalledTimes(1));
  slow();
  await new Promise((done) => setTimeout(done, 20));
  expect(onApply.mock.calls.map(([ops]) => ops[0].set)).toEqual([{ part: "PIGTAIL" }]);
});

it("saves a part typed for one thing when another is clicked before the catalog answers", async () => {
  const [onApply, onOther] = [vi.fn(), vi.fn()];
  const { rerender, unmount } = render(<BoughtPart harness={harness([])} item={{ end: end() }} pinout={undefined} canEdit onApply={onApply} />);
  let finish = () => {};
  vi.mocked(client.listComponents).mockImplementationOnce(() => new Promise((done) => { finish = () => done({ items: [] } as never); }));
  const field = screen.getByRole("textbox", { name: "Part" });
  fireEvent.change(field, { target: { value: "LATE" } });
  fireEvent.blur(field);
  rerender(<BoughtPart harness={harness([])} item={{ end: end({ id: "c9" }) }} pinout={undefined} canEdit onApply={onOther} />);
  unmount();
  finish();
  await vi.waitFor(() => expect(onApply).toHaveBeenCalledTimes(1));
  expect(onApply.mock.calls[0][0][0]).toMatchObject({ ids: [end().id], set: { part: "LATE" } });
  expect(onOther).not.toHaveBeenCalled();
});

it("lists the wires nothing is joined to", () => {
  render(<UnusedWires harness={harness([wire("w1", ["c1", "1"], ["s1", "1"])])} end={end({ pinout: PIGTAIL })} />);
  expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["2red/white", "3"]);
});

it("says what holds the wires, and what is still to be chosen", () => {
  expect([holds(end()), holds(end({ part: "P" })), holds(end({ finish: undefined, comesWith: "cb1" })), holds(end({ finish: undefined })), holds(end({ finish: "solder" }))]).toEqual([
    { text: "Pre-wired, no part", open: true }, { text: "Pre-wired, P", open: false }, { text: "Comes with CB1", open: false }, { text: "No housing", open: true }, { text: "Soldered", open: false }]);
});
