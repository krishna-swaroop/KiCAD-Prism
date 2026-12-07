import { describe, expect, it } from "vitest";
import { renderHook, act } from "@testing-library/react";

import type { SystemRecord } from "../api";
import { useSheetHistory } from "./sheet-history";
import { needsOutline, wireInk } from "../harness/geometry";

function makeRecord(revision = 1): SystemRecord {
  return {
    id: "sys_1",
    name: "Demo",
    folderId: null,
    revision,
    etag: `rev-${revision}`,
    document: {
      occurrences: [
        { id: "obc", name: "OBC", kind: "board", source: { projectId: "p1" } },
        { id: "pdu", name: "PDU", kind: "board", source: { projectId: "p2" } },
      ],
      connections: [],
      layout: { obc: { x: 10, y: 20 } },
    },
  };
}

describe("wire contrast helpers", () => {
  it("flags black, white, and yellow for contrast outlines", () => {
    expect(needsOutline("black")).toBe(true);
    expect(needsOutline("white")).toBe(true);
    expect(needsOutline("yellow")).toBe(true);
    expect(needsOutline("red")).toBe(false);
    expect(needsOutline(null)).toBe(false);
  });

  it("picks dark ink on light insulation and light ink on dark insulation", () => {
    expect(wireInk("white")).toBe("#111827");
    expect(wireInk("yellow")).toBe("#111827");
    expect(wireInk("black")).toBe("#f8fafc");
    expect(wireInk("blue")).toBe("#f8fafc");
  });
});

describe("useSheetHistory", () => {
  it("snapshots layout moves, restores on undo, and drops pending revision tracking on failed apply", async () => {
    const calls: Record<string, unknown>[][] = [];
    let shouldSucceed = false;
    const onApply = async (ops: Record<string, unknown>[]) => {
      calls.push(ops);
      return shouldSucceed;
    };

    const { result, rerender } = renderHook(
      ({ rec }: { rec: SystemRecord }) => useSheetHistory(rec, onApply),
      { initialProps: { rec: makeRecord(1) } },
    );

    // Failed apply must not push undo nor poison revision 2.
    await act(async () => {
      const ok = await result.current.apply([{ op: "set-layout", items: { obc: { x: 50, y: 60 } } }]);
      expect(ok).toBe(false);
    });
    expect(result.current.canUndo).toBe(false);

    // Now succeed.
    shouldSucceed = true;
    await act(async () => {
      const ok = await result.current.apply([{ op: "set-layout", items: { obc: { x: 50, y: 60 } } }]);
      expect(ok).toBe(true);
    });
    expect(result.current.canUndo).toBe(true);

    // Simulate server advancing revision to 2 with updated layout.
    const rev2 = makeRecord(2);
    rev2.document.layout = { obc: { x: 50, y: 60 } };
    rerender({ rec: rev2 });
    expect(result.current.canUndo).toBe(true);

    // Undo restores previous coordinates.
    await act(async () => {
      result.current.undo();
    });
    expect(calls.at(-1)).toEqual([{ op: "set-layout", items: { obc: { x: 10, y: 20 } } }]);
  });
});
