import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { forgetServerState, invalidateServerState } from "@/lib/server-state";
import type { User } from "@/types/auth";
import type { DesignBlock } from "@/types/design-blocks";
import {
  getDesignBlock,
  getDesignBlockAudit,
  getDesignBlockUsage,
  importDesignBlocks,
  listDesignBlocks,
  transitionDesignBlock,
  updateDesignBlockMetadata,
} from "./design-blocks-client";
import { DesignBlockList } from "./design-block-list";
import { DesignBlockPage } from "./design-block-page";

vi.mock("./design-blocks-client");
vi.mock("./design-block-viewer", () => ({ DesignBlockViewer: () => <div data-testid="viewer" /> }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const designer = { email: "designer@example.com", name: "Designer", role: "designer" } as User;
const qa = { email: "qa@example.com", name: "QA", role: "qa" } as User;
const viewer = { email: "viewer@example.com", name: "Viewer", role: "viewer" } as User;

function makeBlock(stage: DesignBlock["current_revision"]["workflow_stage"] = "qa_review"): DesignBlock {
  return {
    id: "blk1",
    library: "power",
    name: "buck",
    kicad_lib_id: "Prism_power:buck",
    released_revision_id: "",
    created_by: "designer@example.com",
    created_at: "2026-12-17T00:00:00Z",
    updated_at: "2026-12-17T00:00:00Z",
    etag: '"design-block:blk1:rev2"',
    current_revision: {
      id: "rev2",
      version: 2,
      parent_revision_id: "rev1",
      change_summary: "Update design block metadata",
      workflow_stage: stage,
      description: "3V3 buck",
      keywords: "dc",
      fields: { Vout: "3V3" },
      has_board: true,
      schematic_sha256: "a".repeat(64),
      board_sha256: "b".repeat(64),
      manifest_hash: "m".repeat(64),
      created_by: "designer@example.com",
      created_at: "2026-12-17T00:00:00Z",
      parts: [
        { reference: "R1", symbol_uuid: "s1", lib_id: "Prism:R", component_id: "cmp1", catalog_revision_id: "r", basis: "stamp", component_name: "10k", component_mpn: "RC0603", status: "current" },
        { reference: "U1", symbol_uuid: "s2", lib_id: "Vendor:TPS", component_id: "", catalog_revision_id: "", basis: "", component_name: "", component_mpn: "", status: "not_in_catalog" },
      ],
    },
  };
}

function Location() {
  const location = useLocation();
  return <output data-testid="location">{location.search}</output>;
}

beforeEach(() => {
  vi.clearAllMocks();
  forgetServerState(["catalog"]);
});

describe("DesignBlockList", () => {
  const listing = {
    total: 1,
    items: [{ id: "blk1", library: "power", name: "buck", kicad_lib_id: "Prism_power:buck", current_revision_id: "rev2", released_revision_id: "", version: 2, workflow_stage: "open" as const, description: "3V3 buck", keywords: "", has_board: true, updated_at: "2026-12-17T00:00:00Z" }],
  };

  it("lists blocks with the KiCad library ID the agent installs and opens one", async () => {
    vi.mocked(listDesignBlocks).mockResolvedValue(listing);
    const onOpen = vi.fn();
    render(<MemoryRouter><DesignBlockList user={designer} onOpenBlock={onOpen} /></MemoryRouter>);

    fireEvent.click(await screen.findByText("buck"));
    expect(screen.getByText("Prism_power:buck")).toBeTruthy();
    expect(screen.getByText("Schematic + board")).toBeTruthy();
    expect(onOpen).toHaveBeenCalledWith("blk1");
  });

  it("keeps the search in the URL and sends it to the server", async () => {
    vi.mocked(listDesignBlocks).mockResolvedValue(listing);
    render(<MemoryRouter initialEntries={["/?blocksPage=3"]}><DesignBlockList user={designer} onOpenBlock={vi.fn()} /><Location /></MemoryRouter>);
    await screen.findByText("buck");

    fireEvent.change(screen.getByLabelText("Search design blocks"), { target: { value: "ldo" } });

    expect(screen.getByTestId("location").textContent).toBe("?blocksQ=ldo");
    await waitFor(() => expect(listDesignBlocks).toHaveBeenLastCalledWith(expect.objectContaining({ q: "ldo", offset: 0 }), expect.anything()));
  });

  it("does not let a viewer import", async () => {
    vi.mocked(listDesignBlocks).mockResolvedValue(listing);
    render(<MemoryRouter><DesignBlockList user={viewer} onOpenBlock={vi.fn()} /></MemoryRouter>);
    await screen.findByText("buck");
    expect((screen.getByRole("button", { name: /Import/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("imports an archive into the named library and opens the first block", async () => {
    vi.mocked(listDesignBlocks).mockResolvedValue(listing);
    vi.mocked(importDesignBlocks).mockResolvedValue([makeBlock("open")]);
    const onOpen = vi.fn();
    render(<MemoryRouter><DesignBlockList user={designer} onOpenBlock={onOpen} /></MemoryRouter>);
    fireEvent.click(await screen.findByRole("button", { name: /Import/ }));

    const archive = new File(["zip"], "power.zip", { type: "application/zip" });
    fireEvent.change(screen.getByLabelText("Archive"), { target: { files: [archive] } });
    fireEvent.change(screen.getByLabelText("Library"), { target: { value: " power " } });
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Import/ }));

    await waitFor(() => expect(onOpen).toHaveBeenCalledWith("blk1"));
    expect(importDesignBlocks).toHaveBeenCalledWith(archive, "power");
  });
});

describe("DesignBlockPage", () => {
  const renderPage = (user: User) =>
    render(<MemoryRouter><DesignBlockPage blockId="blk1" user={user} onBack={vi.fn()} onOpenComponent={vi.fn()} /></MemoryRouter>);

  it("shows how each part links to the catalog", async () => {
    vi.mocked(getDesignBlock).mockResolvedValue(makeBlock());
    renderPage(designer);
    expect(await screen.findByText("Catalog parts (1 need attention)")).toBeTruthy();
    expect(screen.getByText("Not in catalog")).toBeTruthy();
    expect(screen.getByText("10k · RC0603")).toBeTruthy();
  });

  it("links each project that places the block to the scanned commit", async () => {
    vi.mocked(getDesignBlock).mockResolvedValue(makeBlock());
    vi.mocked(getDesignBlockUsage).mockResolvedValue([
      { project_id: "prj1", project_name: "Power board", commit: "c0ffee1234", scanned_at: "2026-12-17T00:00:00Z", documents: ["board", "schematic"], groups: 2 },
    ]);
    render(<MemoryRouter initialEntries={["/?blockTab=usage"]}><DesignBlockPage blockId="blk1" user={viewer} onBack={vi.fn()} onOpenComponent={vi.fn()} /></MemoryRouter>);

    expect(await screen.findByText("Power board")).toBeTruthy();
    expect(screen.getByText("Board and Schematic · 2 placements")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Open project/ }).getAttribute("href")).toBe("/project/prj1?commit=c0ffee1234");
  });

  it("names the workflow stages in the audit trail as the workflow does", async () => {
    vi.mocked(getDesignBlock).mockResolvedValue(makeBlock());
    vi.mocked(getDesignBlockAudit).mockResolvedValue([{
      id: "e1", sequence: 4, revision_id: "rev2", event_type: "workflow.transitioned", actor: "admin@example.com",
      details: { from: "qa_review", to: "done", review_note: "Bias checked", self_approval_override_reason: "One account" },
      previous_hash: "p", event_hash: "h", created_at: "2026-12-17T00:00:00Z",
    }]);
    render(<MemoryRouter initialEntries={["/?blockTab=audit"]}><DesignBlockPage blockId="blk1" user={viewer} onBack={vi.fn()} onOpenComponent={vi.fn()} /></MemoryRouter>);

    expect(await screen.findByText("QA review → Approved — Bias checked (override: One account)")).toBeTruthy();
  });

  it("offers QA the review decisions and requires a note to request changes", async () => {
    vi.mocked(getDesignBlock).mockResolvedValue(makeBlock("qa_review"));
    vi.mocked(transitionDesignBlock).mockResolvedValue(makeBlock("in_progress"));
    renderPage(qa);

    expect(await screen.findByRole("button", { name: "Move to Approved" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Request changes" }));
    const confirm = within(screen.getByRole("dialog")).getByRole("button", { name: /Confirm decision/ }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText(/Review note/), { target: { value: "Swap the inductor" } });
    fireEvent.click(confirm);

    await waitFor(() => expect(transitionDesignBlock).toHaveBeenCalledWith("blk1", "rev2", {
      workflow_stage: "in_progress",
      review_note: "Swap the inductor",
      self_approval_override_reason: "",
      expected_manifest_hash: "m".repeat(64),
    }));
  });

  it("keeps a decision on the revision the reviewer opened it on", async () => {
    vi.mocked(getDesignBlock).mockResolvedValue(makeBlock("qa_review"));
    vi.mocked(transitionDesignBlock).mockResolvedValue(makeBlock("done"));
    renderPage(qa);
    fireEvent.click(await screen.findByRole("button", { name: "Move to Approved" }));

    const newer = makeBlock("qa_review");
    newer.current_revision = { ...newer.current_revision, id: "rev3", manifest_hash: "n".repeat(64) };
    vi.mocked(getDesignBlock).mockResolvedValue(newer);
    await act(() => invalidateServerState(["catalog", "design-blocks"]));
    await waitFor(() => expect(getDesignBlock).toHaveBeenCalledTimes(2));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Confirm decision/ }));

    await waitFor(() => expect(transitionDesignBlock).toHaveBeenCalledWith("blk1", "rev2", expect.objectContaining({
      expected_manifest_hash: "m".repeat(64),
    })));
  });

  it("does not offer a designer the approval", async () => {
    vi.mocked(getDesignBlock).mockResolvedValue(makeBlock("qa_review"));
    renderPage(designer);
    await screen.findByText("buck");
    expect(screen.queryByRole("button", { name: "Move to Approved" })).toBeNull();
  });

  it("saves metadata against the revision on screen", async () => {
    vi.mocked(getDesignBlock).mockResolvedValue(makeBlock("open"));
    vi.mocked(updateDesignBlockMetadata).mockResolvedValue(makeBlock("open"));
    renderPage(designer);

    fireEvent.click(await screen.findByRole("button", { name: /Edit/ }));
    fireEvent.change(screen.getByLabelText("Keywords"), { target: { value: "dc power" } });
    fireEvent.click(screen.getByRole("button", { name: /Save/ }));

    await waitFor(() => expect(updateDesignBlockMetadata).toHaveBeenCalledWith("blk1", "rev2", {
      description: "3V3 buck",
      keywords: "dc power",
      fields: { Vout: "3V3" },
    }));
  });
});
