import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { SystemRecord, SystemView } from "./api";
import { SystemProperties } from "./system-properties";

const system: SystemRecord = { id: "sys_1", name: "Openswitch", folderId: null, revision: 4, etag: "", document: {} };
const pin = (number: string, net: string) => ({ number, name: null, type: null, net });
const view: SystemView = {
  systemId: "sys_1", revision: 4, status: "ready", retryAfterSeconds: null, counts: { error: 0, warning: 1 },
  occurrences: [
    { id: "car", name: "Carrier", kind: "board", status: "ready", source: { projectId: "p", commit: "c" }, connectors: [] },
    { id: "som", name: "SoM", kind: "board", status: "ready", source: { projectId: "q", commit: "d" }, connectors: [] },
  ],
  connections: [{
    id: "m1", kind: "b2b", a: { occ: "car", conn: "J202" }, b: { occ: "som", conn: "J1" }, status: "partial", basis: "catalog-pair",
    pair: { matedGapMm: 1.5, matedGapTolMm: 0.1, keyRelation: "opposite" },
    pins: [{ a: pin("1", "GND"), b: pin("1", "GND"), net: "n1" }],
    unpaired: [{ side: "b", pin: pin("2", "SPARE") }],
  }],
  findings: [{ key: "k", code: "mate.partial", severity: "warning", message: "m1 is partly mapped", items: ["m1"], accepted: null }],
};

describe("SystemProperties", () => {
  it("shows a b2b connection's ends, pair data and pin rows with their status", () => {
    render(<SystemProperties system={system} view={view} selected="m1" onSelect={() => undefined} />);
    expect(screen.getByText("Carrier / J202")).toBeTruthy();
    expect(screen.getByText("SoM / J1")).toBeTruthy();
    expect(screen.getByText("1.5 mm ± 0.1")).toBeTruthy();
    expect(screen.getByText("opposite")).toBeTruthy();
    expect(screen.getByText("Pins · 1 mapped")).toBeTruthy();
    expect(screen.getByText("SPARE")).toBeTruthy();
    expect(screen.getByText("unpaired")).toBeTruthy();
  });

  it("lists every finding when nothing is selected and selects its item on click", () => {
    const onSelect = vi.fn();
    render(<SystemProperties system={system} view={view} selected={null} onSelect={onSelect} />);
    fireEvent.click(screen.getByText("m1 is partly mapped"));
    expect(onSelect).toHaveBeenCalledWith("m1");
  });
});

describe("SystemProperties ports", () => {
  const j1 = { name: "J1", mpn: "DF40", mount: "board", pinCount: 4, part: null,
    pins: [pin("1", "/CAN_H"), pin("2", "/CAN_L"), pin("3", "GND"), pin("4", "VBUS")] };
  const ported: SystemView = {
    ...view, connections: [], findings: [],
    occurrences: [{ ...view.occurrences[0], connectors: [j1] }],
    exports: [{ id: "x1", name: "CAN", end: { occ: "car", conn: "J1", subport: "sp1" }, pins: [pin("1", "/CAN_H")] }],
    subportSuggestions: [{ key: "sps:car/J1/net-CAN", occ: "car", conn: "J1", name: "CAN", basis: "net-family",
      pins: ["1", "2"], nets: ["/CAN_H", "/CAN_L"],
      accept: { op: "accept-subport-suggestion", key: "sps:car/J1/net-CAN", occ: "car", conn: "J1", name: "CAN", pins: ["1", "2"] } }],
  };
  const doc = { subports: [{ id: "sp1", occ: "car", conn: "J1", name: "PWR", pins: ["3", "4"] }],
    exports: [{ id: "x1", name: "POWER", end: { occ: "car", conn: "J1", subport: "sp1" } }] };
  const record = { ...system, document: doc };

  it("accepts a connector's suggestion with a fresh id and selects it", async () => {
    const onApply = vi.fn(async () => true);
    const onSelect = vi.fn();
    render(<SystemProperties system={record} view={ported} selected="car/J1" onSelect={onSelect} canEdit onApply={onApply} />);
    expect(screen.getByText("Suggested · 1")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    await vi.waitFor(() => expect(onSelect).toHaveBeenCalledWith("sp2"));
    expect(onApply).toHaveBeenCalledWith([{ ...ported.subportSuggestions![0].accept, id: "sp2" }]);
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onApply).toHaveBeenLastCalledWith([{ op: "dismiss-subport-suggestion", key: "sps:car/J1/net-CAN" }]);
  });

  it("shows a sub-port's pins with nets and keeps Ungroup off while an export uses it", () => {
    render(<SystemProperties system={record} view={ported} selected="sp1" onSelect={() => undefined} canEdit onApply={async () => true} />);
    expect(screen.getByText("VBUS")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Ungroup" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("renames and unexports an export", async () => {
    const onApply = vi.fn(async () => true);
    const onSelect = vi.fn();
    render(<SystemProperties system={record} view={ported} selected="x1" onSelect={onSelect} canEdit onApply={onApply} />);
    const name = screen.getByLabelText("Name");
    fireEvent.change(name, { target: { value: "PWR_IN" } });
    fireEvent.blur(name);
    expect(onApply).toHaveBeenCalledWith([{ op: "rename-export", id: "x1", name: "PWR_IN" }]);
    fireEvent.click(screen.getByRole("button", { name: "Unexport" }));
    await vi.waitFor(() => expect(onSelect).toHaveBeenCalledWith(null));
  });
});
