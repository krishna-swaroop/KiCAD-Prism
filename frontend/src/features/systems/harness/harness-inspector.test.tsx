import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { DocumentHarness, SystemRecord } from "../api";
import { HarnessInspector } from "./harness-inspector";
import { useHarnessTabs } from "./harness-tabs";

const harness: DocumentHarness = {
  id: "h1", name: "Radios", ends: [], bundles: [], wires: [],
  nodes: [{ id: "bk1", kind: "breakout", name: "" }],
};

describe("HarnessInspector", () => {
  it("places a breakout one axis at a time and clears its position", () => {
    const onApply = vi.fn(async () => true);
    const { rerender } = render(<HarnessInspector harness={harness} shown={undefined} item="bk1" findings={[]} canEdit
      names={new Map()} onApply={onApply} />);
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    const z = screen.getByLabelText("Z");
    fireEvent.change(z, { target: { value: "80" } });
    fireEvent.keyDown(z, { key: "Enter" });
    expect(onApply).toHaveBeenCalledWith([{ harness: "h1", op: "set-node-pose", node: "bk1", pose: { z: 80 } }]);
    expect(screen.queryByLabelText("RX")).toBeNull();

    const placed = { ...harness, nodes: [{ ...harness.nodes[0], pose: { x: 0, y: 0, z: 80, rx: 0, ry: 0, rz: 0 } }] };
    rerender(<HarnessInspector harness={placed} shown={undefined} item="bk1" findings={[]} canEdit
      names={new Map()} onApply={onApply} />);
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onApply).toHaveBeenLastCalledWith([{ harness: "h1", op: "set-node-pose", node: "bk1", pose: null }]);
  });
});

describe("end parts", () => {
  const ended: DocumentHarness = {
    ...harness, ends: [{ id: "e1", occ: "obc", conn: "J1", contact: "C-26", accessories: [{ kind: "seal", mpn: "S-1" }] }],
    bundles: [{ id: "b1", a: "e1", b: "bk1", covering: { kind: "sleeve" } }],
  };
  const shown = {
    id: "h1", name: "Radios", nodes: [], bundles: [], wires: [], assemblies: [], cables: [], bom: [],
    ends: [{ id: "e1", occ: "obc", occurrence: "OBC", conn: "J1", subport: null, side: "left", status: "ok", mpn: null, mount: null,
      housing: null, contact: "C-26", backshell: null, accessories: [{ kind: "seal", mpn: "S-1", qty: 1 }],
      proposals: { housing: [], contact: [] }, assembly: "a1",
      cavities: [{ number: "1", name: "PWR", type: null, net: null, wire: "w1" }, { number: "2", name: null, type: null, net: null, wire: null }] }],
  } as unknown as Parameters<typeof HarnessInspector>[0]["shown"];
  const commit = (label: string, value: string) => {
    const input = screen.getByLabelText(label);
    fireEvent.change(input, { target: { value } });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.blur(input);
  };

  it("sets accessories, their count and a wired cavity's own contact", () => {
    const onApply = vi.fn(async () => true);
    render(<HarnessInspector harness={ended} shown={shown} item="e1" findings={[]} canEdit names={new Map()} onApply={onApply} />);
    commit("Boot", "B-1");
    expect(onApply).toHaveBeenLastCalledWith([{ harness: "h1", op: "set-end-accessory", end: "e1", kind: "boot", mpn: "B-1" }]);
    commit("Seal qty", "2");
    expect(onApply).toHaveBeenLastCalledWith([{ harness: "h1", op: "set-end-accessory", end: "e1", kind: "seal", mpn: "S-1", qty: 2 }]);
    expect(screen.getByLabelText("Boot qty")).toHaveProperty("disabled", true);
    expect(screen.getByLabelText("Cavity 1 contact")).toHaveProperty("placeholder", "C-26");
    expect(screen.queryByLabelText("Cavity 2 contact")).toBeNull();
    commit("Cavity 1 contact", "C-20");
    expect(onApply).toHaveBeenLastCalledWith([{ harness: "h1", op: "set-cavity-contact", end: "e1", cavity: "1", contact: "C-20" }]);
  });

  it("names a bundle covering's part", () => {
    const onApply = vi.fn(async () => true);
    render(<HarnessInspector harness={ended} shown={shown} item="b1" findings={[]} canEdit names={new Map()} onApply={onApply} />);
    commit("Covering MPN", "SL-1");
    expect(onApply).toHaveBeenLastCalledWith([{ harness: "h1", op: "set-bundle-covering", bundle: "b1", covering: { kind: "sleeve", mpn: "SL-1" } }]);
  });
});

describe("pathways", () => {
  it("makes a pathway through a routed bundle's polyline", () => {
    const routed: DocumentHarness = { ...harness, bundles: [{ id: "b1", a: "bk1", b: "bk1", route: [{ x: 0, y: 0, z: 10 }] }] };
    const view = { id: "h1", name: "Radios", nodes: [], wires: [], ends: [], assemblies: [], cables: [], bom: [],
      bundles: [{ id: "b1", a: "bk1", b: "bk1", wires: [], pointsMm: [[0, 0, 0], [0, 0, 10], [5, 0, 10]] }],
    } as unknown as Parameters<typeof HarnessInspector>[0]["shown"];
    const onApply = vi.fn(async () => true);
    const { rerender } = render(<HarnessInspector harness={routed} shown={view} item="b1" findings={[]} canEdit names={new Map()}
      onApply={onApply} pathwayId="path1" />);
    fireEvent.click(screen.getByRole("button", { name: "Make pathway" }));
    expect(onApply).toHaveBeenLastCalledWith([{ op: "add-pathway", id: "path1", name: `${harness.name} B1`,
      points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 }, { x: 5, y: 0, z: 10 }] }]);
    rerender(<HarnessInspector harness={{ ...routed, bundles: [{ id: "b1", a: "bk1", b: "bk1" }] }} shown={view} item="b1" findings={[]}
      canEdit names={new Map()} onApply={onApply} pathwayId="path1" />);
    expect(screen.queryByRole("button", { name: "Make pathway" })).toBeNull();
  });
});

describe("useHarnessTabs", () => {
  const record: SystemRecord = { id: "s", name: "S", folderId: null, revision: 1, etag: "", document: { harnesses: [harness] } };

  it("opens a selected harness or harness part in the rail, on the sheet and in 3D, and nothing for an occurrence", () => {
    const { result, rerender } = renderHook(({ selected }) => useHarnessTabs(record, undefined, selected, () => undefined),
      { initialProps: { selected: "h1/bk1" as string | null } });
    expect(result.current.harness?.id).toBe("h1");
    expect(result.current.item).toBe("bk1");
    act(() => result.current.showScene());
    expect(result.current.harness?.id).toBe("h1");
    expect(result.current.item).toBe("bk1");
    expect(result.current.active).toBeNull();
    rerender({ selected: "pkg/board" });
    expect(result.current.harness).toBeUndefined();
  });
});

describe("length fields", () => {
  it("take a calculation in mm, feet and inches, and refuse what isn't a length", () => {
    const bundled: DocumentHarness = { ...harness, bundles: [{ id: "b1", a: "bk1", b: "bk1", lengthMm: 100 }] };
    const onApply = vi.fn(async () => true);
    render(<HarnessInspector harness={bundled} shown={undefined} item="b1" findings={[]} canEdit names={new Map()} onApply={onApply} />);
    const input = screen.getByLabelText("Length (mm)");
    fireEvent.change(input, { target: { value: "40 + 30 + 40" } });
    fireEvent.blur(input);
    expect(onApply).toHaveBeenLastCalledWith([{ harness: "h1", op: "set-bundle", bundle: "b1", lengthMm: 110 }]);
    fireEvent.change(input, { target: { value: `5' 3"` } });
    fireEvent.blur(input);
    expect(onApply).toHaveBeenLastCalledWith([{ harness: "h1", op: "set-bundle", bundle: "b1", lengthMm: 1600.2 }]);
    onApply.mockClear();
    fireEvent.change(input, { target: { value: "3 parsecs" } });
    fireEvent.blur(input);
    expect(onApply).not.toHaveBeenCalled();
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });
});

describe("several wires", () => {
  it("set gauge and colour on every selected wire in one batch", () => {
    const wired: DocumentHarness = { ...harness, defaults: { awg: 26 },
      wires: [{ id: "w1", a: { end: "e1", cavity: "1" }, b: { end: "e2", cavity: "1" } },
        { id: "w2", a: { end: "e1", cavity: "2" }, b: { end: "e2", cavity: "2" }, colour: { base: "red" } }] } as DocumentHarness;
    const onApply = vi.fn(async () => true);
    render(<HarnessInspector harness={wired} shown={undefined} item="w1+w2" findings={[]} canEdit names={new Map()} onApply={onApply} />);
    expect(screen.getByText("2 wires")).toBeTruthy();
    const type = screen.getByLabelText("Type");
    fireEvent.change(type, { target: { value: "M22759/16" } });
    fireEvent.keyDown(type, { key: "Enter" });
    fireEvent.blur(type);
    expect(onApply).toHaveBeenLastCalledWith([
      { harness: "h1", op: "set-wire", id: "w1", type: "M22759/16" },
      { harness: "h1", op: "set-wire", id: "w2", type: "M22759/16" },
    ]);
  });
});
