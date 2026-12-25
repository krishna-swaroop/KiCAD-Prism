import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const pickerRenders: string[] = [];

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() } }));
vi.mock("./library-asset-link-picker", () => ({
  LibraryAssetLinkPicker: ({
    suggestQuery = "",
    value,
    onChange,
  }: {
    suggestQuery?: string;
    value: string;
    onChange: (assetId: string) => void;
  }) => {
    pickerRenders.push(suggestQuery);
    return (
      <button type="button" data-testid={`picker-${suggestQuery}`} onClick={() => onChange("asset-linked")}>
        {value || "Unlinked"}
      </button>
    );
  },
}));

import type { ProjectComponentImportProposal } from "@/types/catalog";
import { LibraryImportRemediationGrid } from "./library-import-remediation-grid";

function makeProposal(index: number, overrides: Partial<ProjectComponentImportProposal> = {}): ProjectComponentImportProposal {
  const num = index + 1;
  return {
    id: `proposal-${num}`,
    session_id: "session-1",
    dedupe_key: `key-${num}`,
    component_uid: `uid-${num}`,
    reference: `R${num}`,
    status: "candidate",
    accepted_component_id: "",
    metadata: {
      value: `${num}k`,
      manufacturer: "Yageo",
      manufacturer_part_number: `RC0402-${num}`,
      description: `Resistor ${num}`,
      datasheet: "https://example.com/datasheet.pdf",
      footprint: `PKG-${num}`,
    },
    assets: [
      {
        asset_type: "symbol",
        filename: "R.kicad_sym",
        sha256: "a".repeat(64),
        size_bytes: 128,
        target_library: "Prism_Imported",
        target_name: "R",
        source_path: "project/R.kicad_sym",
      },
      {
        asset_type: "footprint",
        filename: "R_0402.kicad_mod",
        sha256: "b".repeat(64),
        size_bytes: 256,
        target_library: "Prism_Imported",
        target_name: "R_0402",
        source_path: "project/R_0402.kicad_mod",
      },
    ],
    provenance: [],
    findings: [],
    ...overrides,
  };
}

function flushFrame(): Promise<void> {
  return act(async () => {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  });
}

beforeEach(() => {
  pickerRenders.length = 0;
});

describe("LibraryImportRemediationGrid windowing and memoization", () => {
  it("bounds mounted DOM rows for large sessions and renders later rows on scroll", async () => {
    const proposals = Array.from({ length: 600 }, (_, index) => makeProposal(index));
    const { container } = render(
      <LibraryImportRemediationGrid
        sessionId="session-1"
        proposals={proposals}
        canWrite
        onShowDetailView={vi.fn()}
        onRefresh={vi.fn()}
      />,
    );

    const initialRows = container.querySelectorAll("[data-row]");
    expect(initialRows.length).toBeGreaterThan(0);
    expect(initialRows.length).toBeLessThan(60);
    expect(screen.getByLabelText("Manufacturer for R1")).toBeInTheDocument();
    expect(screen.queryByLabelText("Manufacturer for R500")).not.toBeInTheDocument();

    const scroller = screen.getByTestId("import-remediation-scroll-region");
    act(() => {
      scroller.scrollTop = 500 * 37;
      fireEvent.scroll(scroller);
    });
    await flushFrame();

    const scrolledRows = container.querySelectorAll("[data-row]");
    expect(scrolledRows.length).toBeGreaterThan(0);
    expect(scrolledRows.length).toBeLessThan(60);
    expect(screen.getByLabelText("Manufacturer for R500")).toBeInTheDocument();
    expect(screen.queryByLabelText("Manufacturer for R1")).not.toBeInTheDocument();
  });

  it("re-renders only affected rows on cell edit, checkbox toggle, and targeted fill-down", () => {
    const proposals = Array.from({ length: 12 }, (_, index) => makeProposal(index));
    render(
      <LibraryImportRemediationGrid
        sessionId="session-1"
        proposals={proposals}
        canWrite
        onShowDetailView={vi.fn()}
        onRefresh={vi.fn()}
      />,
    );

    expect(pickerRenders).toHaveLength(12);

    // Editing one cell re-renders only that row.
    pickerRenders.length = 0;
    fireEvent.change(screen.getByLabelText("Manufacturer for R1"), { target: { value: "Vishay" } });
    expect(pickerRenders).toEqual(["PKG-1"]);

    // Toggling one row checkbox re-renders only that row.
    pickerRenders.length = 0;
    fireEvent.click(screen.getByRole("checkbox", { name: "Select R2" }));
    expect(pickerRenders).toEqual(["PKG-2"]);

    // Filling down from R1 into the single selected row (R2) re-renders only R2.
    pickerRenders.length = 0;
    const r1Manufacturer = screen.getByLabelText("Manufacturer for R1");
    const fillButton = r1Manufacturer.parentElement?.querySelector(
      "button[title='Fill this value down into selected rows']"
    );
    expect(fillButton).toBeTruthy();
    fireEvent.click(fillButton!);
    expect(screen.getByLabelText("Manufacturer for R2")).toHaveValue("Vishay");
    expect(pickerRenders).toEqual(["PKG-2"]);
  });

  it("applies select-all, fill-down, filtering, and grouping toggles across windowed rows", async () => {
    // Rows 0 and 1 share an MPN so grouping collapses 500 proposals into 499 rows.
    const proposals = Array.from({ length: 500 }, (_, index) =>
      index === 1
        ? makeProposal(index, {
            metadata: {
              ...makeProposal(index).metadata,
              manufacturer_part_number: "RC0402-1",
            },
          })
        : makeProposal(index)
    );

    render(
      <LibraryImportRemediationGrid
        sessionId="session-1"
        proposals={proposals}
        canWrite
        onShowDetailView={vi.fn()}
        onRefresh={vi.fn()}
      />,
    );

    // Grouped by default: R1 and R2 merge into one row, leaving 499 ready rows.
    expect(screen.getByRole("button", { name: "Import all ready (499)" })).toBeInTheDocument();
    expect(screen.getByLabelText("Manufacturer for R1, R2")).toBeInTheDocument();

    // Turn grouping off -> 500 individual rows.
    fireEvent.click(screen.getByRole("button", { name: "Group by MPN" }));
    expect(screen.getByRole("button", { name: "Import all ready (500)" })).toBeInTheDocument();
    expect(screen.getByLabelText("Manufacturer for R1")).toBeInTheDocument();
    expect(screen.getByLabelText("Manufacturer for R2")).toBeInTheDocument();

    // Edit R1, select all 500 rows, and fill down across off-screen rows too.
    fireEvent.change(screen.getByLabelText("Manufacturer for R1"), { target: { value: "MurataFilled" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all visible rows" }));
    expect(screen.getByRole("button", { name: "Import selected (500)" })).toBeInTheDocument();

    const r1Manufacturer = screen.getByLabelText("Manufacturer for R1");
    const fillButton = r1Manufacturer.parentElement?.querySelector(
      "button[title='Fill this value down into selected rows']"
    );
    fireEvent.click(fillButton!);

    // Scroll to the bottom and verify off-screen row R500 received the fill-down value.
    const scroller = screen.getByTestId("import-remediation-scroll-region");
    act(() => {
      scroller.scrollTop = 499 * 37;
      fireEvent.scroll(scroller);
    });
    await flushFrame();
    expect(screen.getByLabelText("Manufacturer for R500")).toHaveValue("MurataFilled");

    // Filtering resets scroll to the top and immediately reveals the matching row.
    fireEvent.change(screen.getByLabelText("Filter rows"), { target: { value: "RC0402-250" } });
    expect(scroller.scrollTop).toBe(0);
    expect(screen.getByLabelText("Manufacturer for R250")).toHaveValue("MurataFilled");
  });
});
