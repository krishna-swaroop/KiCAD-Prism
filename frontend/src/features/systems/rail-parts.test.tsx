// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { ViewFinding } from "./api";
import { Head, Issues, Title, shortly } from "./rail-parts";

afterEach(cleanup);
const finding = (code: string, subject: string, message: string, items: string[] = []) => ({ key: `${code}:${subject}`, code, severity: "warning", message, items, accepted: null }) as ViewFinding;

it("says a part is not in the catalog, not only where", () => {
  expect(shortly(finding("harness.part-unresolved", "h1/c1:x", "SHR-04 is not in the catalog: Carrier J1"))).toBe("SHR-04 is not in the catalog");
  expect(shortly(finding("harness.reserved-pin", "h1/c1:3", "C1: pin 3 is reserved"))).toBe("Pin 3 is reserved");
});

it("shows two voltages joined on whatever joins them, and only there", () => {
  const findings = [finding("electrical.voltage", "u1#+5V0", "Different voltages joined"), finding("electrical.undriven", "u1#+5V0", "Nothing drives it")];
  const { rerender } = render(<Issues findings={findings} about={() => false} nets={new Set(["net:u1#+5V0"])} />);
  expect(screen.getByText("Different voltages joined")).toBeTruthy();
  expect(screen.queryByText("Nothing drives it")).toBeNull();
  rerender(<Issues findings={findings} about={() => false} nets={new Set(["net:u1#GND", null])} />);
  expect(screen.queryByText("Different voltages joined")).toBeNull();
});

it("opens the rest of a long problem with a press", () => {
  vi.stubGlobal("ResizeObserver", class { constructor(private readonly tell: () => void) {} observe() { this.tell(); } disconnect() {} });
  const tall = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(400);
  const long = `Ground meets another net: ${Array.from({ length: 30 }, (_, i) => `GND on board-${i}`).join(", ")}`;
  render(<Issues findings={[finding("electrical.ground", "u1", long, ["h1"])]} match={{ exact: "h1" }} />);
  expect(screen.getByText(long).className).toContain("line-clamp");
  fireEvent.click(screen.getByRole("button", { name: "More" }));
  expect(screen.getByText(long).className).not.toContain("line-clamp");
  cleanup();
  tall.mockReturnValue(0);
  render(<Issues findings={[finding("electrical.ground", "u1", long, ["h1"])]} match={{ exact: "h1" }} />);
  expect(screen.queryByRole("button", { name: "More" })).toBeNull();
  tall.mockRestore();
  vi.unstubAllGlobals();
});

it("gives someone who may not edit a name to read, not a field", () => {
  render(<Head type="harness" name={<Title label="Harness name" name="Fan" canEdit={false} onRename={() => {}} />} note="H1" />);
  expect(screen.getByRole("heading", { name: "Fan" })).toBeTruthy();
  expect(screen.queryByRole("textbox")).toBeNull();
});

it("indexes exact, prefix, and net findings identically to the predicate matcher, errors first", () => {
  const findings: ViewFinding[] = [
    { ...finding("conn.warn", "u1/J1", "Warning on J1", ["u1/J1"]), severity: "warning" },
    { ...finding("conn.err", "u1/J1/1", "Error on J1 pin 1", ["u1/J1/1"]), severity: "error" },
    { ...finding("conn.other", "u10/J1", "Other board", ["u10/J1"]), severity: "error" },
    { ...finding("electrical.voltage", "u1#+5V0", "Voltage clash", []), severity: "error" },
    { ...finding("harness.note", "u1", "Info only", ["u1"]), severity: "info" },
  ];
  const { rerender } = render(<Issues findings={findings} match={{ prefix: "u1" }} />);
  // Errors appear before warnings; u10/J1 must not match prefix u1; info is excluded.
  expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Error on J1 pin 1", "Warning on J1"]);
  rerender(<Issues findings={findings} match={{ exact: ["u1/J1"] }} nets={new Set(["net:u1#+5V0"])} skip={["conn.warn"]} />);
  expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Voltage clash"]);
});

it("shows the problems of several things in the order they are listed, whichever is selected first", () => {
  const findings = [finding("a.one", "w2", "First", ["h1/w2"]), finding("a.two", "w1", "Second", ["h1/w1"]), finding("a.three", "w1", "Third", ["h1/w1"])];
  render(<Issues findings={findings} match={{ exact: ["h1/w1", "h1/w2"] }} />);
  expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["First", "Second", "Third"]);
});
