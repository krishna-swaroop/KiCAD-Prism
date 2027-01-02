// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";

import type { SystemTrace, TraceStop } from "./api";
import { TracePanel } from "./trace-panel";

const stop = (reason: TraceStop["reason"], at: string | null = null) => ({ reason, at });
const pin = (conn: string, number: string, why: TraceStop | null) => ({ conn, number, schematicNet: null, to: [], stop: why });
const trace = {
  status: "ready", retryAfterSeconds: null, names: ["CAN_P", "CANH"],
  segments: [
    {
      at: "a", name: "OBC", source: { projectId: "obc", commit: "c1" }, within: [], net: "/CAN_P", from: null,
      pins: [
        ...Array.from({ length: 9 }, (_, i) => pin("J4", String(i + 1), stop("unconnected"))),
        pin("J5", "1", stop("restricted", "IO J1")),
        { ...pin("J1", "4", null), schematicNet: "/CAN_X", to: [{ segment: 1, conn: "J2", number: "9", connection: { id: "m1", kind: "mate", path: "", harness: null } }] },
      ],
      parts: [{ ref: "U4", value: "TCAN", mpn: null, dnp: false, pins: [{ number: "7", name: "CANH" }] }],
      series: [{ id: "a/R5", ref: "R5", value: "0", dnp: false, net: "/CAN_P_R", harness: null, segment: null }],
    },
    {
      at: "p/x", name: "MODEM", source: { projectId: "modem", commit: "c2" }, within: [{ name: "RADIO", revision: 3 }], net: "/CANH",
      from: { segment: 0, connection: { id: "m1", kind: "mate", path: "", harness: null }, part: null, a: { conn: "J1", number: "4" }, b: { conn: "J2", number: "9" }, pins: 1 },
      pins: [pin("J2", "9", null)], parts: [], series: [],
    },
  ],
} as unknown as SystemTrace;

function show() {
  const calls = { onSelect: vi.fn(), onTrace: vi.fn(), onClose: vi.fn() };
  render(<MemoryRouter><TracePanel request={{ start: { at: "a", net: "/CAN_P" }, through: ["a/L1"] }} trace={trace} error={null} {...calls} /></MemoryRouter>);
  return calls;
}

afterEach(cleanup);

it("says where each pin goes or why it stops, many pins of a connector as a count", () => {
  show();
  const lines = within(screen.getByRole("list", { name: "OBC pins" })).getAllByRole("listitem").map((li) => li.textContent);
  expect(lines).toEqual(["J4 · 9 pinsNot connected", "J5.1Restricted IO J1", "J1.4M1"]);
  expect(screen.getByText("Schematic: /CAN_X at J1.4")).toBeTruthy();
});

it("names the package's revision and opens the hop's far connector", () => {
  const { onSelect } = show();
  const link = screen.getByRole("link", { name: "Open MODEM schematic" }).getAttribute("href")!;
  expect(link).toContain("commit=c2");
  expect(link).toContain("sel=J2.9");
  fireEvent.click(screen.getByRole("button", { name: "RADIO (rev 3) › MODEM" }));
  // A board inside a package is not on this sheet; its package is.
  expect(onSelect).toHaveBeenCalledWith("p");
});

it("goes on through a series part only when asked", () => {
  const { onTrace } = show();
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(onTrace).toHaveBeenCalledWith({ start: { at: "a", net: "/CAN_P" }, through: ["a/L1", "a/R5"] });
});

it("names the harness and the wires that carry a hop", () => {
  const [first, second] = trace.segments;
  const carrier = { id: "h1", name: "Radio loom", wires: ["W3"], parts: ["R1"] };
  const from = { ...second.from!, connection: { ...second.from!.connection!, id: "l1", kind: "link" as const, harnesses: [carrier], patches: ["PC1"] } };
  render(<MemoryRouter><TracePanel request={{ start: { at: "a", net: "/CAN_P" }, through: [] }} error={null}
    trace={{ ...trace, segments: [first, { ...second, from }] }} onSelect={vi.fn()} onTrace={vi.fn()} onClose={vi.fn()} /></MemoryRouter>);
  expect(screen.getByText("· PC1 · Radio loom H1-W3, R1")).toBeTruthy();
});

it("keeps the boards in sight under a net of many names", () => {
  const names = Array.from({ length: 300 }, (_, i) => `GND_${i}`);
  render(<MemoryRouter><TracePanel request={{ start: { at: "a", net: "/GND_0" }, through: [] }} trace={{ ...trace, names }} error={null} onSelect={vi.fn()} onTrace={vi.fn()} onClose={vi.fn()} /></MemoryRouter>);
  expect(screen.queryByText(/GND_20\b/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "291 more" }));
  expect(screen.getByText(/GND_299/)).toBeTruthy();
});
