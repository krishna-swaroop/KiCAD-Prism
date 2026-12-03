import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { SystemChange } from "./api";
import { ChangeReview } from "./change-review";

const change = (over: Partial<SystemChange> = {}): SystemChange => ({
  occurrence: "car", name: "Carrier", kind: "board",
  from: { commit: "aaaaaaaaaaaaaaaa" }, to: { projectId: "p", commit: "bbbbbbbbbbbbbbbb" },
  status: "ready", detail: null,
  interface: {
    connectorsAdded: ["J9"], connectorsRemoved: [],
    connectorsChanged: [{ name: "J202", pinsAdded: [], pinsRemoved: ["7"], pinsRenamed: [],
      netsChanged: [{ pin: "3", from: "SDA", to: "I2C_SDA" }], mpnChanged: null, datumMoved: false }],
  },
  connections: ["m1"], exports: [],
  delta: {
    findings: { raised: [{ key: "k", code: "mate.partial", severity: "error", message: "m1 lost pin 7", items: ["m1"], accepted: null }], cleared: [] },
    connections: [{ id: "m1", before: "ok", after: "partial" }],
    counts: { before: { error: 0, warning: 1 }, after: { error: 1, warning: 1 } },
    status: "ready",
  },
  accept: { op: "accept-change", id: "car", to: { projectId: "p", commit: "bbbbbbbbbbbbbbbb" } },
  ...over,
});

describe("ChangeReview", () => {
  it("shows the interface diff, the affected connections and the findings delta", () => {
    render(<ChangeReview open onOpenChange={() => undefined} changes={[change()]} canEdit onAccept={async () => undefined} onSelect={() => undefined} />);
    expect(screen.getByText("Changes · 1")).toBeTruthy();
    expect(screen.getByText("J9")).toBeTruthy();
    expect(screen.getByText("m1 lost pin 7")).toBeTruthy();
    expect(screen.getByText("0 → 1")).toBeTruthy();
  });

  it("accepts with the change, and keep pinned hides it", async () => {
    const onAccept = vi.fn(async () => undefined);
    const item = change();
    render(<ChangeReview open onOpenChange={() => undefined} changes={[item]} canEdit onAccept={onAccept} onSelect={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    await waitFor(() => expect(onAccept).toHaveBeenCalledWith(item));
    fireEvent.click(screen.getByRole("button", { name: "Keep pinned" }));
    expect(screen.queryByRole("article", { name: "Carrier" })).toBeNull();
    expect(screen.getByText("No changes")).toBeTruthy();
  });

  it("disables Accept for a pending candidate or a viewer", () => {
    const { rerender } = render(<ChangeReview open onOpenChange={() => undefined} changes={[change({ status: "pending" })]} canEdit
      onAccept={async () => undefined} onSelect={() => undefined} />);
    expect((screen.getByRole("button", { name: "Accept" }) as HTMLButtonElement).disabled).toBe(true);
    rerender(<ChangeReview open onOpenChange={() => undefined} changes={[change()]} canEdit={false}
      onAccept={async () => undefined} onSelect={() => undefined} />);
    expect((screen.getByRole("button", { name: "Accept" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
