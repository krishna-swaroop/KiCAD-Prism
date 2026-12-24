// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { SystemRecord, ViewFinding } from "./api";
import { ExportDialog } from "./export-dialog";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("lists the errors that keep a system from being exported, and opens what each is about", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ detail: "Not ready", blockers: [{ reason: "errors", detail: "1 unaccepted error" }] }), { status: 409, headers: { "content-type": "application/json" } })));
  const [show, close] = [vi.fn(), vi.fn()];
  const errors = [{ key: "k", code: "c", severity: "error", message: "Pin 3 is gone", items: ["m1"], accepted: null }] as ViewFinding[];
  render(<ExportDialog record={{ id: "s", etag: "e", latestRevision: null } as SystemRecord} errors={errors} onShow={show} onOpenChange={close} />);
  const error = screen.getByRole("button", { name: "Pin 3 is gone" });
  fireEvent.click(screen.getByRole("button", { name: "Export" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Export" })).toHaveProperty("disabled", false));
  expect(screen.queryByText("1 unaccepted error")).toBeNull();
  fireEvent.click(error);
  expect(close).toHaveBeenCalledWith(false);
  expect(show).toHaveBeenCalledWith(["m1"]);
});
