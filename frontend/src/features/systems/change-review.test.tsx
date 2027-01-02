// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { SystemChange } from "./api";
import { ChangeReview } from "./change-review";

afterEach(cleanup);

const change = (occurrence: string, name: string): SystemChange => ({
  occurrence,
  name,
  kind: "board",
  status: "ready",
  detail: null,
  from: { projectId: "p1", commit: "1111111" },
  to: { projectId: "p1", commit: "2222222" },
  interface: { connectorsAdded: [], connectorsRemoved: [], connectorsChanged: [] },
  connections: ["l1"],
  exports: [],
  delta: { counts: { before: {}, after: {} }, connections: [], findings: { cleared: [], raised: [] } },
  accept: { op: "accept-change", id: occurrence, to: "2222222" },
});

it("shows 'Not now' updates again after closing via selecting an item or accepting the last one", () => {
  const changes = [change("a", "Main"), change("b", "Aux")];
  const onOpenChange = vi.fn();
  const onAccept = vi.fn();
  const onSelect = vi.fn();
  const ui = (open: boolean) => (
    <ChangeReview open={open} onOpenChange={onOpenChange} changes={changes} canEdit onAccept={onAccept} onSelect={onSelect} />
  );
  const { rerender } = render(ui(true));

  // Hide Main with "Not now", then close the sheet by selecting Aux.
  fireEvent.click(screen.getAllByRole("button", { name: "Not now" })[0]);
  expect(screen.queryByRole("article", { name: "Main" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Aux" }));
  expect(onSelect).toHaveBeenCalledWith("b");
  expect(onOpenChange).toHaveBeenCalledWith(false);

  // Reopen: Main must be visible again, matching the "Updates · 2" count.
  rerender(ui(false));
  rerender(ui(true));
  expect(screen.getByRole("article", { name: "Main" })).toBeTruthy();
  expect(screen.getByRole("article", { name: "Aux" })).toBeTruthy();

  // Hide Main with "Not now", then accept Aux (the last visible one, which closes the sheet).
  fireEvent.click(screen.getAllByRole("button", { name: "Not now" })[0]);
  fireEvent.click(screen.getByRole("button", { name: "Accept" }));
  expect(onAccept).toHaveBeenCalledWith(changes[1]);

  // If the save failed/stayed in changes and the user reopens Updates, both Main and Aux appear again.
  rerender(ui(false));
  rerender(ui(true));
  expect(screen.getByRole("article", { name: "Main" })).toBeTruthy();
  expect(screen.getByRole("article", { name: "Aux" })).toBeTruthy();
});
