import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { SystemDocument, ViewConnector, ViewOccurrence } from "./api";
import { ConnectorProperties } from "./connector-properties";
import { bindTargets } from "./harness/end-binding";

const connector = { name: "J24", mpn: "M80", mount: "smd", pinCount: 4, pins: [] } as unknown as ViewConnector;
const occurrences = [
  { id: "cmbd", name: "CMBD", kind: "board", status: "ready", source: {}, connectors: [connector] },
] as unknown as ViewOccurrence[];

describe("connector actions (U-1)", () => {
  const props = (document: SystemDocument, onApply = vi.fn(async (_ops: Record<string, unknown>[]) => true)) => ({
    occ: "cmbd", occName: "CMBD", connector, document, suggestions: [], canEdit: true, onApply, onSelect: vi.fn(),
  });

  it("exports a connector under its own name, or prefixed when the name is taken", () => {
    const first = props({});
    const { unmount } = render(<ConnectorProperties {...first} />);
    fireEvent.click(screen.getByText("Export"));
    expect(first.onApply).toHaveBeenCalledWith([{ op: "export", id: "x1", name: "J24", end: { occ: "cmbd", conn: "J24" } }]);
    unmount();
    const taken = props({ exports: [{ id: "x1", name: "J24", end: { occ: "obc", conn: "J24" } }] } as SystemDocument);
    render(<ConnectorProperties {...taken} />);
    fireEvent.click(screen.getByText("Export"));
    expect(taken.onApply).toHaveBeenCalledWith([expect.objectContaining({ name: "CMBD_J24" })]);
  });

  it("starts a harness block bound to the connector", () => {
    const p = props({ layout: { cmbd: { x: 10, y: 20 } } });
    render(<ConnectorProperties {...p} />);
    fireEvent.click(screen.getByText("New harness"));
    const ops = p.onApply.mock.calls[0][0];
    expect(ops[0]).toMatchObject({ op: "add-harness", id: "h1" });
    expect(ops.at(-1)).toEqual({ op: "bind-harness-end", harness: "h1", end: "e1", occ: "cmbd", conn: "J24" });
  });
});

describe("bindTargets (U-2)", () => {
  it("lists connectors and sub-ports by label", () => {
    const targets = bindTargets(occurrences, { subports: [{ id: "sp1", occ: "cmbd", conn: "J24", name: "PWR", pins: ["1"] }] });
    expect([...targets]).toEqual([
      ["CMBD / J24", { occ: "cmbd", conn: "J24" }],
      ["CMBD / J24 / PWR", { occ: "cmbd", conn: "J24", subport: "sp1" }],
    ]);
  });
});
