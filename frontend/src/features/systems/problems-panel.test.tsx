// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { ViewFinding } from "./api";
import { ProblemsPanel } from "./problems-panel";

afterEach(cleanup);

const finding = (code: string, message: string, items: string[]): ViewFinding => ({
  key: `${code}:x`, code, severity: "warning", message, items, accepted: null,
});

it("puts what is electrically wrong first, on its own too, and hands over the pin it is about", () => {
  const onShow = vi.fn();
  render(<ProblemsPanel canEdit onShow={onShow} onApply={vi.fn()} findings={[
    finding("catalog.missing", "X is not in the catalog", ["a"]),
    finding("electrical.voltage", "Different voltages joined", ["a", "a/J1/1", "b"]),
  ]} />);
  fireEvent.click(screen.getByRole("button", { name: /2 ?warnings/ }));
  expect(screen.getAllByRole("listitem").map((row) => row.textContent)).toEqual(["Different voltages joinedAccept", "X is not in the catalogAccept"]);
  fireEvent.click(screen.getByRole("button", { name: "1 electrical" }));
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  fireEvent.click(screen.getByText("Different voltages joined"));
  expect(onShow).toHaveBeenCalledWith(["a", "a/J1/1", "b"]);
});

it("lets an error be accepted, and says who accepted what", () => {
  const onApply = vi.fn();
  render(<ProblemsPanel of="Main" canEdit onShow={vi.fn()} onApply={onApply} findings={[
    { ...finding("mate.conn-reused", "J1 is used by M1, M2", ["a"]), severity: "error" },
    { ...finding("electrical.voltage", "Different voltages joined", ["a"]), accepted: { note: "Bench only", by: "Ana", at: "2026-12-03T10:00:00Z" } },
  ]} />);
  expect(screen.getByText("Main")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /1 ?error/ }));
  fireEvent.click(screen.getByRole("button", { name: "Accept" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Reason" }), { target: { value: "Known" } });
  fireEvent.keyDown(screen.getByRole("textbox", { name: "Reason" }), { key: "Enter" });
  expect(onApply).toHaveBeenCalledWith([{ op: "accept-finding", key: "mate.conn-reused:x", note: "Known" }]);
  fireEvent.click(screen.getByRole("button", { name: "1 accepted" }));
  expect(screen.getByText(/^Bench only · Ana · /)).toBeTruthy();
});

it("lists the pins a finding counts once it is opened", () => {
  const pins = [{ number: "4", schematic: "FAN_PWM", pcb: ["FAN_TACH", "GND"] }, { number: "7", schematic: null, pcb: [] }];
  render(<ProblemsPanel canEdit onShow={vi.fn()} onApply={vi.fn()} findings={[{ ...finding("board.pcb-net-mismatch", "Main J1: 2 pins have different nets in schematic and PCB", ["a"]), severity: "error", pins }]} />);
  fireEvent.click(screen.getByRole("button", { name: /1 ?error/ }));
  expect(screen.queryByRole("table")).toBeNull();
  const row = screen.getByText("Main J1: 2 pins have different nets in schematic and PCB");
  fireEvent.click(row);
  expect(screen.getAllByRole("row").map((r) => r.textContent)).toEqual(["PinSchematicPCB", "4FAN_PWMFAN_TACH, GND", "7UnconnectedUnconnected"]);
  fireEvent.click(row);
  expect(screen.queryByRole("table")).toBeNull();
});

it("calls the lowest severity info, not notes, which a harness has its own of", () => {
  render(<ProblemsPanel canEdit onShow={vi.fn()} onApply={vi.fn()} findings={[{ ...finding("harness.estimated", "B1 is estimated", ["b1"]), severity: "info" }]} />);
  expect(screen.getByRole("button", { name: /^1 ?info$/ })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /note/ })).toBeNull();
});
