import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { chooseOption } from "@/test/select";
import type { LibraryFolderDiscovery, LibraryFolderDiscoveryComponent } from "@/types/catalog";
import { LibraryFolderDiscoveryDialog } from "./library-folder-discovery-dialog";

function component(
  overrides: Partial<LibraryFolderDiscoveryComponent> & { id: string; symbol_name: string }
): LibraryFolderDiscoveryComponent {
  return {
    library: "Devices",
    metadata: {
      value: overrides.symbol_name,
      description: "Test part",
      datasheet: "https://example.test/part.pdf",
      manufacturer: "Acme",
      manufacturer_part_number: `MPN-${overrides.symbol_name}`,
      fields: {},
    },
    symbol: { relative_path: "symbols/Devices.kicad_sym" },
    footprint_reference: "Package:Body",
    footprint: {
      status: "resolved",
      selected: { relative_path: "footprints/Package.pretty/Body.kicad_mod", library: "Package", name: "Body" },
      candidates: [{ relative_path: "footprints/Package.pretty/Body.kicad_mod", library: "Package", name: "Body" }],
    },
    models: [],
    findings: [],
    existing_component: null,
    ...overrides,
  };
}

function discoveryWith(components: LibraryFolderDiscoveryComponent[]): LibraryFolderDiscovery {
  return {
    components,
    required_paths: [],
    inventory_file_count: 4,
    discovery_file_count: 2,
    existing_component_count: components.filter((item) => item.existing_component !== null).length,
  };
}

describe("LibraryFolderDiscoveryDialog", () => {
  it("selects and approves ambiguous and suggested components once a candidate footprint is chosen", async () => {
    const onApprove = vi.fn();
    const discovery = discoveryWith([
      component({
        id: "comp-ambiguous",
        symbol_name: "U_AMBIG",
        footprint: {
          status: "ambiguous",
          selected: null,
          candidates: [
            { relative_path: "footprints/A.pretty/Body.kicad_mod", library: "A", name: "Body" },
            { relative_path: "footprints/B.pretty/Body.kicad_mod", library: "B", name: "Body" },
          ],
        },
      }),
      component({
        id: "comp-suggested",
        symbol_name: "U_SUGG",
        footprint: {
          status: "suggested",
          selected: null,
          candidates: [
            { relative_path: "footprints/Devices.pretty/U_SUGG_SOIC8.kicad_mod", library: "Devices", name: "U_SUGG_SOIC8" },
          ],
        },
      }),
    ]);

    render(
      <LibraryFolderDiscoveryDialog
        discovery={discovery}
        open
        submitting={false}
        onOpenChange={vi.fn()}
        onApprove={onApprove}
        onAttachFootprint={vi.fn()}
        onAttachModel={vi.fn()}
      />,
    );

    const ambigCheckbox = screen.getByRole("checkbox", { name: "Import U_AMBIG" });
    const suggCheckbox = screen.getByRole("checkbox", { name: "Import U_SUGG" });
    expect(ambigCheckbox).toBeDisabled();
    expect(ambigCheckbox).not.toBeChecked();
    expect(suggCheckbox).toBeDisabled();
    expect(suggCheckbox).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Approve 0 components" })).toBeDisabled();

    await chooseOption("Choose footprint for U_AMBIG", "footprints/B.pretty/Body.kicad_mod");
    expect(ambigCheckbox).toBeEnabled();
    expect(ambigCheckbox).toBeChecked();
    expect(screen.getByRole("button", { name: "Approve 1 component" })).toBeEnabled();

    await chooseOption("Choose footprint for U_SUGG", "footprints/Devices.pretty/U_SUGG_SOIC8.kicad_mod");
    expect(suggCheckbox).toBeEnabled();
    expect(suggCheckbox).toBeChecked();
    expect(screen.getByRole("button", { name: "Approve 2 components" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Approve 2 components" }));
    expect(onApprove).toHaveBeenCalledWith(
      ["comp-ambiguous", "comp-suggested"],
      {
        "comp-ambiguous": "footprints/B.pretty/Body.kicad_mod",
        "comp-suggested": "footprints/Devices.pretty/U_SUGG_SOIC8.kicad_mod",
      },
    );
  });

  it("omits a resolved-by-choice component when unchecked and drops stale choices after re-discovery", async () => {
    const onApprove = vi.fn();
    const resolved = component({ id: "comp-resolved", symbol_name: "R_OK" });
    const ambiguous = component({
      id: "comp-ambiguous",
      symbol_name: "U_AMBIG",
      footprint: {
        status: "ambiguous",
        selected: null,
        candidates: [
          { relative_path: "footprints/A.pretty/Body.kicad_mod", library: "A", name: "Body" },
          { relative_path: "footprints/B.pretty/Body.kicad_mod", library: "B", name: "Body" },
        ],
      },
    });

    const { rerender } = render(
      <LibraryFolderDiscoveryDialog
        discovery={discoveryWith([resolved, ambiguous])}
        open
        submitting={false}
        onOpenChange={vi.fn()}
        onApprove={onApprove}
        onAttachFootprint={vi.fn()}
        onAttachModel={vi.fn()}
      />,
    );

    await chooseOption("Choose footprint for U_AMBIG", "footprints/A.pretty/Body.kicad_mod");
    expect(screen.getByRole("checkbox", { name: "Import U_AMBIG" })).toBeChecked();

    // Unchecking excludes it from both approved IDs and footprint resolutions.
    fireEvent.click(screen.getByRole("checkbox", { name: "Import U_AMBIG" }));
    expect(screen.getByRole("checkbox", { name: "Import U_AMBIG" })).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "Approve 1 component" }));
    expect(onApprove).toHaveBeenLastCalledWith(["comp-resolved"], {});

    // Re-checking includes it again.
    fireEvent.click(screen.getByRole("checkbox", { name: "Import U_AMBIG" }));
    expect(screen.getByRole("checkbox", { name: "Import U_AMBIG" })).toBeChecked();

    // Re-running discovery with a new candidate set that no longer holds the old path drops the stale choice.
    const rediscovered = discoveryWith([
      resolved,
      component({
        ...ambiguous,
        footprint: {
          status: "ambiguous",
          selected: null,
          candidates: [
            { relative_path: "footprints/C.pretty/Body.kicad_mod", library: "C", name: "Body" },
            { relative_path: "footprints/D.pretty/Body.kicad_mod", library: "D", name: "Body" },
          ],
        },
      }),
    ]);
    rerender(
      <LibraryFolderDiscoveryDialog
        discovery={rediscovered}
        open
        submitting={false}
        onOpenChange={vi.fn()}
        onApprove={onApprove}
        onAttachFootprint={vi.fn()}
        onAttachModel={vi.fn()}
      />,
    );

    expect(screen.getByRole("checkbox", { name: "Import U_AMBIG" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Import U_AMBIG" })).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "Approve 1 component" }));
    expect(onApprove).toHaveBeenLastCalledWith(["comp-resolved"], {});
  });
});
