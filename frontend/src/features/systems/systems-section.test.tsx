import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

vi.mock("./api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./api")>()),
  listSystems: vi.fn(async () => ({
    items: [
      { id: "sys_b", name: "Bus", folderId: "f1", revision: 3, etag: "", updatedAt: "",
        counts: { error: 2, warning: 0, info: 0, accepted: 0 }, latestRelease: null },
      { id: "sys_a", name: "Avionics", folderId: null, revision: 7, etag: "", updatedAt: "", counts: null,
        latestRelease: { number: 2, label: "qual", releasedAt: "" } },
    ],
  })),
}));

import { SystemsSection } from "./systems-section";

describe("SystemsSection", () => {
  it("lists systems by folder with their counts and latest release", async () => {
    render(
      <MemoryRouter>
        <SystemsSection folderById={new Map([["f1", { id: "f1", name: "Payload", parent_id: null } as never]])} canCreate={false} />
      </MemoryRouter>,
    );
    const avionics = (await screen.findByText("Avionics")).closest("button")!;
    expect(avionics.textContent).toContain("2 · qual");
    expect(avionics.textContent).toContain("—");
    const bus = screen.getByText("Bus").closest("button")!;
    expect(bus.textContent).toContain("2");
    expect(screen.getByText("Payload")).toBeTruthy();
    expect(screen.queryByText("New system")).toBeNull();
  });
});
