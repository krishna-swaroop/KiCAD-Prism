import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/api";

import type { SystemRecord, SystemView } from "./api";

const makeRelease = vi.fn();
// The mock returns an error to throw: a rejected promise inside vi.fn's results is reported as unhandled.
vi.mock("./api", async (original) => ({
  ...(await original<typeof import("./api")>()),
  makeRelease: async (...args: unknown[]) => {
    const result: unknown = makeRelease(...args);
    if (result instanceof Error) throw result;
    return result;
  },
}));

const { ReleaseDialog } = await import("./release-dialog");

const system: SystemRecord = { id: "sys_1", name: "Openswitch", folderId: null, revision: 6, etag: "W/\"e6\"", document: {} };
const view = (over: Partial<SystemView> = {}): SystemView => ({
  systemId: "sys_1", revision: 6, status: "ready", retryAfterSeconds: null, counts: {},
  occurrences: [], connections: [], findings: [], ...over,
});

describe("ReleaseDialog", () => {
  beforeEach(() => makeRelease.mockReset());

  it("blocks on unaccepted errors and lists them", () => {
    render(<ReleaseDialog open onOpenChange={() => undefined} system={system} onReleased={() => undefined}
      view={view({ findings: [
        { key: "a", code: "x", severity: "error", message: "J1 is unmapped", items: [], accepted: null },
        { key: "b", code: "y", severity: "error", message: "accepted one", items: [], accepted: { note: "ok" } },
      ] })} />);
    expect(screen.getByText("1 unaccepted error")).toBeTruthy();
    expect(screen.getByText("J1 is unmapped")).toBeTruthy();
    expect(screen.queryByText("accepted one")).toBeNull();
    expect((screen.getByRole("button", { name: "Release" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("releases at the shown etag with the label", async () => {
    makeRelease.mockReturnValue({ number: 2 });
    const onReleased = vi.fn();
    render(<ReleaseDialog open onOpenChange={() => undefined} system={system} view={view()} onReleased={onReleased} />);
    fireEvent.change(screen.getByLabelText("Label"), { target: { value: " qual " } });
    fireEvent.click(screen.getByRole("button", { name: "Release" }));
    await waitFor(() => expect(onReleased).toHaveBeenCalledWith({ number: 2 }));
    expect(makeRelease).toHaveBeenCalledWith("sys_1", "W/\"e6\"", "qual");
  });

  it("shows the server's blockers when refused", async () => {
    makeRelease.mockReturnValue(new ApiHttpError(422, "blocked", "system_release_blocked",
      { blockers: [{ reason: "cycle", detail: "contains itself" }] }));
    render(<ReleaseDialog open onOpenChange={() => undefined} system={system} view={view()} onReleased={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Release" }));
    expect((await screen.findByRole("alert")).textContent).toContain("contains itself");
  });
});
