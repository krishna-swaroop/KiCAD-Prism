import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { realizeLogicalOps, type SystemDocument, type SystemRecord, type SystemView, type ViewConnection } from "./api";
import { SystemProperties } from "./system-properties";

function logicalConnection(overrides: Partial<ViewConnection> = {}): ViewConnection {
  return {
    id: "link1",
    kind: "logical",
    a: { occ: "obc", conn: "J1", subport: "sp1" },
    b: { occ: "eps", conn: "J2" },
    status: "mapped",
    basis: "net-match",
    pair: null,
    pins: [
      { a: { number: "1", name: "CAN_H", type: null, net: "CAN_H" }, b: { number: "1", name: "CAN_H", type: null, net: "CAN_H" }, net: "CAN_H" },
      { a: { number: "2", name: "CAN_L", type: null, net: "CAN_L" }, b: { number: "2", name: "CAN_L", type: null, net: "CAN_L" }, net: "CAN_L" },
    ],
    unpaired: [],
    requirements: { signalClass: "CAN-FD", maxCurrentA: 0.5, shielded: true, twistedPair: true },
    allocation: { status: "unallocated", wiredPins: 0, totalPins: 2, harnessIds: [], estimatedOdMm: null },
    ...overrides,
  };
}

describe("realizeLogicalOps", () => {
  it("builds an atomic harness + ends + bundle + wires batch for a fresh logical link", () => {
    const doc: SystemDocument = { occurrences: [], connections: [], harnesses: [] };
    const conn = logicalConnection();
    const res = realizeLogicalOps(doc, conn);
    expect(res.harnessId).toBe("h1");
    expect(res.bundleId).toBe("b1");
    expect(res.ops).toEqual([
      { op: "add-harness", id: "h1", name: "CAN-FD" },
      { op: "add-harness-end", harness: "h1", id: "e1", occ: "obc", conn: "J1", subport: "sp1", side: "left" },
      { op: "add-harness-end", harness: "h1", id: "e2", occ: "eps", conn: "J2", side: "right" },
      { op: "add-bundle", harness: "h1", id: "b1", a: "e1", b: "e2" },
      { op: "add-wire", harness: "h1", id: "w1", a: { end: "e1", cavity: "1" }, b: { end: "e2", cavity: "1" } },
      { op: "add-wire", harness: "h1", id: "w2", a: { end: "e1", cavity: "2" }, b: { end: "e2", cavity: "2" } },
    ]);
  });

  it("reuses an existing harness when one already binds one of the ends", () => {
    const doc: SystemDocument = {
      harnesses: [{
        id: "h1",
        name: "Main",
        ends: [{ id: "e1", occ: "obc", conn: "J1", subport: "sp1" }],
        nodes: [],
        bundles: [],
        wires: [],
      }],
    };
    const res = realizeLogicalOps(doc, logicalConnection());
    expect(res.harnessId).toBe("h1");
    expect(res.bundleId).toBe("b1");
    expect(res.ops.map((o) => o.op)).toEqual(["add-harness-end", "add-bundle", "add-wire", "add-wire"]);
  });
});

describe("SystemProperties logical connection", () => {
  const conn = logicalConnection();
  const record: SystemRecord = {
    id: "sys1",
    name: "Flight",
    folderId: null,
    revision: 3,
    etag: "e3",
    document: {
      subports: [{ id: "sp1", occ: "obc", conn: "J1", name: "CAN", pins: ["1", "2"] }],
      connections: [{ id: "link1", kind: "logical", a: conn.a, b: conn.b }],
    },
  };
  const view: SystemView = {
    systemId: "sys1",
    revision: 3,
    status: "ready",
    retryAfterSeconds: null,
    occurrences: [
      { id: "obc", name: "OBC", kind: "board", status: "ready", source: {}, connectors: [] },
      { id: "eps", name: "EPS", kind: "board", status: "ready", source: {}, connectors: [] },
    ],
    connections: [conn],
    findings: [],
    counts: {},
  };

  it("renders Logical badge, allocation, electrical requirements, and Route in 3D button", () => {
    const onApply = vi.fn(async () => true);
    const onRouteIn3d = vi.fn();
    render(
      <SystemProperties
        system={record}
        view={view}
        selected="link1"
        onSelect={vi.fn()}
        canEdit
        onApply={onApply}
        onRouteIn3d={onRouteIn3d}
      />,
    );

    expect(screen.getAllByText("Logical").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Unallocated (0/2)")).toBeTruthy();
    expect(screen.queryByText("Pair")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Route in 3D/i }));
    expect(onRouteIn3d).toHaveBeenCalledWith(conn);

    const sigInput = screen.getByLabelText("Signal class");
    fireEvent.change(sigInput, { target: { value: "SpaceWire" } });
    fireEvent.blur(sigInput);
    expect(onApply).toHaveBeenCalledWith([
      expect.objectContaining({
        op: "set-connection-requirements",
        id: "link1",
        requirements: expect.objectContaining({ signalClass: "SpaceWire", shielded: true, twistedPair: true }),
      }),
    ]);
  });
});
