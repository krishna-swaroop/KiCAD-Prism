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

describe("useHarnessTabs", () => {
  const record: SystemRecord = { id: "s", name: "S", folderId: null, revision: 1, etag: "", document: { harnesses: [harness] } };

  it("opens a harness picked in 3D in the rail, and nothing for an occurrence", () => {
    const { result, rerender } = renderHook(({ selected }) => useHarnessTabs(record, undefined, selected, () => undefined),
      { initialProps: { selected: "h1/bk1" as string | null } });
    expect(result.current.harness).toBeUndefined();
    act(() => result.current.showScene());
    expect(result.current.harness?.id).toBe("h1");
    expect(result.current.item).toBe("bk1");
    expect(result.current.active).toBeNull();
    rerender({ selected: "pkg/board" });
    expect(result.current.harness).toBeUndefined();
  });
});
