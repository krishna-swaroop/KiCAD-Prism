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

  it("accepts a finding with a note and reopens an accepted one", async () => {
    const onApply = vi.fn(async () => true);
    const { rerender } = render(<SystemProperties system={system} view={view} selected={null} onSelect={() => undefined}
      canEdit onApply={onApply} />);
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    const note = screen.getByLabelText("Note");
    expect(screen.getByRole("button", { name: "Accept" }).hasAttribute("disabled")).toBe(true);
    fireEvent.change(note, { target: { value: "Real pitch, kept" } });
    fireEvent.keyDown(note, { key: "Enter" });
    expect(onApply).toHaveBeenCalledWith([{ op: "accept-finding", key: "k", note: "Real pitch, kept" }]);
    await screen.findByRole("button", { name: "Accept" });

    const accepted = { ...view, findings: [{ ...view.findings[0], accepted: { note: "Real pitch, kept", by: "u" } }] };
    rerender(<SystemProperties system={system} view={accepted} selected={null} onSelect={() => undefined}
      canEdit onApply={onApply} />);
    expect(screen.getByText("accepted").getAttribute("title")).toBe("Real pitch, kept");
    expect(screen.queryByText("warning")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Reopen" }));
    expect(onApply).toHaveBeenLastCalledWith([{ op: "unaccept-finding", key: "k" }]);
  });

  it("edits a free occurrence's pose and clears it; a mated one shows none", () => {
    const onApply = vi.fn(async () => true);
    const pose = { x: 1, y: 2, z: 3, rx: 0, ry: 0, rz: 90, matrix: [] };
    const placed = { ...view, placement: { root: "car", occurrences: [
      { occ: "car", source: "root" as const, pose }, { occ: "som", source: "free" as const, pose }] } };
    const { rerender } = render(<SystemProperties system={system} view={placed} selected="som" onSelect={() => undefined}
      canEdit onApply={onApply} />);
    const z = screen.getByLabelText("Z");
    fireEvent.change(z, { target: { value: "12.5" } });
    fireEvent.keyDown(z, { key: "Enter" });
    expect(onApply).toHaveBeenCalledWith([{ op: "set-pose", id: "som", pose: { z: 12.5 } }]);
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onApply).toHaveBeenLastCalledWith([{ op: "clear-pose", id: "som" }]);
    rerender(<SystemProperties system={system} view={placed} selected="car" onSelect={() => undefined} canEdit onApply={onApply} />);
    expect(screen.queryByLabelText("Z")).toBeNull();
  });

  it("shows no finding controls to a reader", () => {
    render(<SystemProperties system={system} view={view} selected={null} onSelect={() => undefined} />);
    expect(screen.queryByRole("button", { name: "Accept" })).toBeNull();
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

describe("SystemProperties occurrence", () => {
  it("renames an occurrence on Enter and switches a board's follow", async () => {
    const onApply = vi.fn(async () => true);
    render(<SystemProperties system={system} view={view} selected="car" onSelect={vi.fn()} canEdit onApply={onApply} />);
    const name = screen.getByLabelText("Name");
    fireEvent.change(name, { target: { value: "Carrier B" } });
    fireEvent.keyDown(name, { key: "Enter" });
    fireEvent.blur(name);
    expect(onApply).toHaveBeenCalledWith([{ op: "rename-occurrence", id: "car", name: "Carrier B" }]);
    fireEvent.click(screen.getByRole("switch", { name: "Follow branch" }));
    expect(onApply).toHaveBeenLastCalledWith([{ op: "set-follow", id: "car", follow: true }]);
  });

  it("shows the name as text to a reader", () => {
    render(<SystemProperties system={system} view={view} selected="car" onSelect={vi.fn()} />);
    expect(screen.getByLabelText("Name")).toBeDisabled();
    expect(screen.getByRole("switch", { name: "Follow branch" })).toBeDisabled();
  });
});

describe("SystemProperties mates", () => {
  const part = (componentId: string, mpn: string) => ({ componentId, mpn, name: mpn, manufacturer: null });
  const j = (name: string, p: ReturnType<typeof part>) => ({ name, mpn: p.mpn, mount: "board", pinCount: 2, part: p, pins: [] });
  const suggestion = (key: string, b: string) => ({ key, a: { occ: "car", conn: "J1" }, b: { occ: b, conn: "J1" },
    basis: "catalog-pair" as const, group: 1, ambiguous: true, complete: false, nets: { agree: 3, compared: 4 } });
  const mated: SystemView = {
    ...view, findings: [],
    occurrences: [
      { ...view.occurrences[0], connectors: [j("J202", part("c1", "DF40-80R")), j("J1", part("c1", "DF40-80R"))] },
      { ...view.occurrences[1], connectors: [j("J1", part("c2", "DF40-80P"))] },
    ],
    connections: [{ ...view.connections[0], pair: null }],
    suggestions: [suggestion("sug:car/J1~som/J1", "som"), suggestion("sug:car/J1~x/J1", "x")],
  };

  it("lists suggested mates and accepts one with a fresh id", async () => {
    const onApply = vi.fn(async () => true);
    const onSelect = vi.fn();
    const { rerender } = render(<SystemProperties system={system} view={mated} selected={null} onSelect={onSelect} />);
    expect(screen.getByText("Suggested mates · 2")).toBeTruthy();
    fireEvent.click(screen.getByText("Carrier / J1 ↔ SoM / J1"));
    expect(onSelect).toHaveBeenCalledWith("sug:car/J1~som/J1");
    rerender(<SystemProperties system={system} view={mated} selected="sug:car/J1~som/J1" onSelect={onSelect}
      canEdit onApply={onApply} />);
    expect(screen.getByText("Rivals · 1")).toBeTruthy();
    expect(screen.getByText("missing")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    await vi.waitFor(() => expect(onSelect).toHaveBeenCalledWith("m1"));
    expect(onApply).toHaveBeenCalledWith([{ op: "accept-suggestions", keys: ["sug:car/J1~som/J1"], ids: ["m1"] }]);
  });

  it("offers to pair a mate's parts only to a catalog writer, and opens the dialog for a mate just drawn", () => {
    const onOffered = vi.fn();
    const { rerender } = render(<SystemProperties system={system} view={mated} selected="m1" onSelect={() => undefined} />);
    expect(screen.queryByRole("button", { name: "Pair parts" })).toBeNull();
    rerender(<SystemProperties system={system} view={mated} selected="m1" onSelect={() => undefined} canPair
      offerPair="m1" onPairOffered={onOffered} />);
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Pair with DF40-80P")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOffered).toHaveBeenCalled();
  });
});
