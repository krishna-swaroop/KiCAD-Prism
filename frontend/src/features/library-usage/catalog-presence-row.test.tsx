import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ProposalCatalogMatch } from "@/components/workspace/library-import-catalog-match";
import type { ProjectComponentImportProposal } from "@/types/catalog";

import { CatalogPresenceRow } from "./catalog-presence-row";
import type { CatalogComponentSummary, CatalogPresence } from "./library-usage-api";

const getCatalogPresence = vi.hoisted(() => vi.fn());
vi.mock("./library-usage-api", async (original) => ({
  ...(await original<typeof import("./library-usage-api")>()),
  getCatalogPresence,
}));

const component = (overrides: Partial<CatalogComponentSummary> = {}): CatalogComponentSummary => ({
  componentId: "cmp-1",
  name: "100nF 0603",
  manufacturer: "Acme",
  mpn: "C0603-100N",
  active: true,
  releasedRevisionId: "rev-2",
  releasedVersion: 2,
  draftRevisionId: "",
  draftVersion: null,
  assetsFrom: "released",
  assets: { symbol: true, footprint: true, "3dmodel": false },
  ...overrides,
});

function answer(item: CatalogPresence["items"][number]["component"]) {
  getCatalogPresence.mockResolvedValue({
    commit: "abc",
    items: [{ reference: "C1", basis: item ? "identity" : "", placedRevisionId: "", component: item }],
  } satisfies CatalogPresence);
}

function renderRow(props: { canPropose?: boolean; onPropose?: () => void } = {}) {
  return render(
    <MemoryRouter>
      <CatalogPresenceRow
        projectId="p1"
        commit="abc"
        reference="C1"
        canPropose={props.canPropose ?? true}
        proposing={false}
        onPropose={props.onPropose ?? (() => undefined)}
      />
    </MemoryRouter>,
  );
}

describe("CatalogPresenceRow", () => {
  beforeEach(() => getCatalogPresence.mockReset());

  it("ticks the assets the library part has and offers the missing ones", async () => {
    answer(component());
    const onPropose = vi.fn();
    renderRow({ onPropose });

    expect(await screen.findByText("100nF 0603")).toBeTruthy();
    expect(screen.getByLabelText("Symbol: in library")).toBeTruthy();
    expect(screen.getByLabelText("Footprint: in library")).toBeTruthy();
    expect(screen.getByLabelText("3D model: missing")).toBeTruthy();
    expect(screen.getByText("v2")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Propose missing" }));
    expect(onPropose).toHaveBeenCalledOnce();
    expect(getCatalogPresence).toHaveBeenCalledWith("p1", "abc", ["C1"], expect.anything());
  });

  it("opens a complete library part instead of proposing", async () => {
    answer(component({ assets: { symbol: true, footprint: true, "3dmodel": true }, draftVersion: 3, draftRevisionId: "rev-3" }));
    renderRow();

    expect(await screen.findByRole("link", { name: "Open" })).toBeTruthy();
    expect(screen.getByText("v2 · v3 in draft")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Propose/ })).toBeNull();
  });

  it("offers a new part when the library has none", async () => {
    answer(null);
    renderRow();

    expect(await screen.findByText("Not in library")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Propose part" })).toBeTruthy();
  });

  it("proposes nothing for a role that cannot write the library", async () => {
    answer(component());
    renderRow({ canPropose: false });

    expect(await screen.findByRole("link", { name: "Open" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Propose/ })).toBeNull();
  });

  it("shows a retired part without an action", async () => {
    answer(component({ active: false }));
    renderRow();

    expect(await screen.findByText("Retired")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("ProposalCatalogMatch", () => {
  const proposal = (catalog_match: ProjectComponentImportProposal["catalog_match"]) =>
    ({ status: "candidate", catalog_match }) as ProjectComponentImportProposal;

  it("names a new part", () => {
    render(<MemoryRouter><ProposalCatalogMatch proposal={proposal(null)} /></MemoryRouter>);
    expect(screen.getByText("New part")).toBeTruthy();
  });

  it("names the library part and what accepting adds", () => {
    render(<MemoryRouter><ProposalCatalogMatch proposal={proposal({ ...component(), adds: ["3dmodel"] })} /></MemoryRouter>);
    expect(screen.getByText("Adds 3D model")).toBeTruthy();
    expect(screen.getByRole("link").textContent).toBe("100nF 0603 v2");
  });

  it("says when the library part already has everything", () => {
    render(<MemoryRouter><ProposalCatalogMatch proposal={proposal({ ...component(), adds: [] })} /></MemoryRouter>);
    expect(screen.getByText("In library")).toBeTruthy();
  });
});
