// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import type { ViewFinding } from "./api";
import { Issues, shortly } from "./rail-parts";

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
