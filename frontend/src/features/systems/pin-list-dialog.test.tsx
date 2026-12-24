// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { SystemDocument } from "./api";
import { PinListDialog } from "./pin-list-dialog";

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
afterEach(cleanup);

const document = { occurrences: [{ id: "u1", kind: "device", name: "Pump", source: {}, connectors: [{ name: "J1", pinCount: 1, pins: [{ number: "1", name: "GND" }] }] }] } as unknown as SystemDocument;

it("lets someone who may not edit read the pins, and only that", () => {
  const { rerender } = render(<PinListDialog id="u1" document={document} canEdit={false} onOpenChange={() => undefined} onApply={() => undefined} />);
  expect(screen.getByLabelText("Name of pin 1")).toHaveProperty("readOnly", true);
  expect(screen.getByLabelText("Name of pin 1")).toHaveProperty("value", "GND");
  for (const name of ["Save", "Pin", "CSV", "Remove pin 1"]) expect(screen.queryByRole("button", { name })).toBeNull();
  rerender(<PinListDialog id="u1" document={document} onOpenChange={() => undefined} onApply={() => undefined} />);
  expect(screen.getByLabelText("Name of pin 1")).toHaveProperty("readOnly", false);
  expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
});
