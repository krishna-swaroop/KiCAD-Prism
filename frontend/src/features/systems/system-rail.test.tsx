// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { Faces, SystemDocument, SystemRecord, SystemView } from "./api";
import { SystemRail } from "./system-rail";

afterEach(cleanup);

const IDS = ["cpu", "relay", "power"];
const pin = (number: string) => ({ number, name: `P${number}`, type: null, net: null });
const mate = (id: string, a: string, b: string, faces: Faces) => ({
  id, kind: "mate", a: { occ: a, conn: "J1" }, b: { occ: b, conn: "J1" }, faces, status: "mapped", basis: "by-number", unpaired: [], proposed: [], harnesses: [], stretches: [],
  pins: ["1", "2"].map((n) => ({ a: pin(n), b: pin(n), net: `net:${n}` })),
});
const M1 = mate("m1", "cpu", "relay", { a: "top", b: "bottom" });
const M2 = mate("m2", "relay", "power", { a: "top", b: "bottom" });

function open(selected: string, { mount = "stack-through", mates = [M1, M2], marked = [] as string[] } = {}) {
  const occurrences = IDS.map((id) => ({ id, name: id, kind: "board", source: {}, status: "ready", connectors: [{ name: "J1", mpn: null, mount, pinCount: 2, pins: [pin("1"), pin("2")] }] }));
  const document = { occurrences, connections: mates.map(({ id, kind, a, b, faces }) => ({ id, kind, a, b, faces })), stackThrough: marked } as unknown as SystemDocument;
  const view = { occurrences, connections: mates, harnesses: [], findings: [], suggestions: [], subportSuggestions: [], places: [] } as unknown as SystemView;
  const onApply = vi.fn();
  render(<SystemRail record={{ id: "s", name: "Stack", document } as unknown as SystemRecord} view={view} selected={selected} canEdit onSelect={vi.fn()} onTrace={vi.fn()} onApply={onApply} onDelete={vi.fn()} onOpenHarness={vi.fn()} onNewHarness={vi.fn()} />);
  return onApply;
}

it("marks a connector stack-through, unless the catalog or KiCad already says so", () => {
  const onApply = open("relay/J1", { mount: "board", mates: [] });
  fireEvent.click(screen.getByRole("switch", { name: "Stack-through" }));
  expect(onApply).toHaveBeenCalledWith([{ op: "set-stack-through", items: { "relay/J1": true } }]);
  cleanup();
  open("relay/J1", { mates: [] });
  expect((screen.getByRole("switch", { name: "Stack-through" }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByText("Set in the catalog or KiCad")).toBeTruthy();
  cleanup();
  const off = open("relay/J1", { marked: ["relay/J1"] });
  fireEvent.click(screen.getByRole("switch", { name: "Stack-through" }));
  expect(off).toHaveBeenCalledWith([{ op: "set-stack-through", items: { "relay/J1": false } }]);
  // Each pin is in the mates on both sides.
  expect(screen.getAllByText("M1, M2")).toHaveLength(2);
});

it("turns a mate over only where the other side is free, and sets its gap", () => {
  open("m1");
  // The relay card's top is taken by the power card.
  expect(screen.getAllByRole("combobox").map((c) => [c.getAttribute("aria-label"), c.textContent, (c as HTMLButtonElement).disabled])).toEqual([["cpu J1", "Top", true], ["relay J1", "Bottom", true]]);
  cleanup();
  const onApply = open("m1", { mates: [M1] });
  expect(screen.getAllByRole("combobox").every((c) => !(c as HTMLButtonElement).disabled)).toBe(true);
  const gap = screen.getByRole("textbox", { name: "Board gap" });
  fireEvent.change(gap, { target: { value: "15.24" } });
  fireEvent.blur(gap);
  expect(onApply).toHaveBeenCalledWith([{ op: "set-mate", id: "m1", gapMm: 15.24 }]);
});

it("keeps the pins of units apart by name, as they have no nets", () => {
  open("m1");
  expect(screen.getByText("P1")).toBeTruthy();
  expect(screen.getByText("P2")).toBeTruthy();
});
