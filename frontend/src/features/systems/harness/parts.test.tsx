import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { SystemBomLine } from "../api";
import { itemRuns, kinds } from "./parts";
import { PartsTable } from "./parts-table";

afterEach(cleanup);
const items = (...names: string[]) => names.map((name) => ({ id: name.toLowerCase(), name }));
const line = (kind: string, mpn: string | null, uses: SystemBomLine["uses"], more: Partial<SystemBomLine> = {}): SystemBomLine => ({
  kind, mpn, manufacturer: null, description: null, quantity: uses.reduce((n, u) => n + u.quantity, 0), lengthMm: null, unknownLengths: 0, uses, ...more,
});
const taken = (harness: string | null, quantity: number, names: string[], more = {}) => ({ harness, quantity, lengthMm: null, unknownLengths: 0, items: items(...names), ...more });
const LINES = [
  line("wire", "M22759", [taken("h1", 3, ["W1", "W2", "W3"], { lengthMm: 300, unknownLengths: 1 }), taken("h2", 1, ["W1"], { lengthMm: 50 })], { lengthMm: 350, unknownLengths: 1 }),
  line("housing", "HSG", [taken("h1", 1, ["C1"])]), line("housing", null, [taken("h1", 1, ["C2"]), taken("h2", 1, ["C2"])]),
  line("feed-through", "FEED", [taken(null, 1, ["PC1"])]),
];

it("goes by kind, what is not chosen first", () => {
  expect(kinds(LINES).map((k) => [k.kind, k.lines.map((l) => l.mpn)])).toEqual([["housing", [null, "HSG"]], ["wire", ["M22759"]], ["feed-through", ["FEED"]]]);
});

it("writes items that follow on as one", () => {
  expect(itemRuns(items("W2", "W1", "W10", "W7", "C9", "C8", "W3")).map((r) => r.text)).toEqual(["C8–C9", "W1–W3", "W7", "W10"]);
  expect(itemRuns([{ id: "a/J4", name: "RADIO J4" }, { id: "a/J5", name: "RADIO J5" }]).map((r) => r.text)).toEqual(["RADIO J4", "RADIO J5"]);
});

it("does not say there are none while boards are read", () => {
  render(<PartsTable lines={[]} short={new Set()} reading onOpen={vi.fn()} />);
  expect(screen.queryByText("No parts yet")).toBeNull();
});

it("says what each harness takes and opens it there", () => {
  const onOpen = vi.fn();
  render(<PartsTable lines={LINES} short={new Set(["h2/w1"])} names={new Map([["h1", "Main"], ["h2", "Deck"]])} onOpen={onOpen} />);
  const wire = within(screen.getByRole("rowgroup", { name: "Wire" }));
  expect(wire.getByText("350 mm + 1 without length")).toBeTruthy();
  expect(wire.getAllByRole("listitem").map((x) => x.textContent)).toEqual(["Main300 mm + 1 without lengthW1–W3", "Deck50 mmW1"]);
  // One of its wires may be cut too short.
  expect(wire.getByText("350 mm + 1 without length").className).toContain("text-warning-text");
  fireEvent.click(wire.getByRole("button", { name: "W1–W3" }));
  fireEvent.click(screen.getByRole("button", { name: "PC1" }));
  expect(onOpen.mock.calls).toEqual([["h1", ["w1", "w2", "w3"]], [null, ["pc1"]]]);
  fireEvent.click(screen.getByRole("button", { name: "1 not chosen" }));
  expect(screen.queryByText("M22759")).toBeNull();
  expect(screen.getByText("Not chosen")).toBeTruthy();
});
