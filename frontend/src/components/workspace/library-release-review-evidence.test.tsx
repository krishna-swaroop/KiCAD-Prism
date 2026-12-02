import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CatalogComponent } from "@/types/catalog";

import { getComponentValidation } from "./catalog-client";
import { ReleaseReviewPanel } from "./library-component-evidence-panels";

vi.mock("./catalog-client", async (original) => ({
  ...(await original<typeof import("./catalog-client")>()),
  getComponentValidation: vi.fn(),
}));

const EVIDENCE = {
  name: "SOT-23",
  kicad_version: "10.0.8",
  bounds: { width: 3, height: 2.5 },
  courtyard: { front: "closed", back: "missing", body_measured: true, body_distance: 0.4, body_inside: true },
  pads: [],
  limit: { value: 0.25, class: "default" },
  clearance: { minimum: 0.3, source: "pad", pad: "1" },
  pitch: { rows: [], minimum: null, tag: [] },
};

function component(runId: string): CatalogComponent {
  return {
    id: "c1",
    name: "MMBT3904",
    revision_id: "r2",
    revision: 2,
    release_status: "qa_review",
    workflow_stage: "qa_review",
    missing_assets: [],
    default_representation_id: "rep",
    representations: [{ id: "rep", is_default: true, display_order: 0, symbol: { id: "sym" }, footprint: { id: "fp" } }],
    assets: [],
    previews: [],
    validation: {
      status: "passed",
      enabled: true,
      release_gate: "block",
      revision_id: "r2",
      error_count: 0,
      warning_count: 0,
      missing_required_assets: [],
      assets: [{ asset_id: "fp", asset_type: "footprint", latest_run: { id: runId } }],
    },
  } as unknown as CatalogComponent;
}

function renderPanel(current: CatalogComponent) {
  return (
    <ReleaseReviewPanel
      component={current}
      currentComponent={current}
      historical={false}
      reviews={[]}
      releases={[]}
      diff={null}
      diffLoading={false}
      user={null}
      onTransition={() => {}}
    />
  );
}

describe("ReleaseReviewPanel geometry evidence", () => {
  beforeEach(() => {
    vi.mocked(getComponentValidation).mockReset();
    // The footprint data panel reads the footprint file; it is not under test.
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response("", { status: 404 }))));
  });

  it("does not keep an old pass when the evidence of a new run cannot be read", async () => {
    vi.mocked(getComponentValidation).mockResolvedValueOnce({
      summary: { revision_id: "r2", status: "passed", error_count: 0, warning_count: 0 },
      runs: [
        {
          id: "run-1",
          asset_id: "fp",
          asset_type: "footprint",
          checker_type: "klc_footprint",
          status: "passed",
          error_count: 0,
          warning_count: 0,
          reports: { json: "", junit: "", stdout: "", stderr: "" },
          findings: [{ id: "f", run_id: "run-1", severity: "info", rule_code: "PRISM-FP-GEOMETRY", rule_url: "", message: "", details: [EVIDENCE] }],
        },
      ],
    } as never);
    const view = render(renderPanel(component("run-1")));
    await waitFor(() => expect(screen.getAllByText("0.300 mm at pad 1 · limit 0.25 mm (default)").length).toBeGreaterThan(0));

    vi.mocked(getComponentValidation).mockRejectedValueOnce(new Error("offline"));
    view.rerender(renderPanel(component("run-2")));
    await waitFor(() => expect(getComponentValidation).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText("0.300 mm at pad 1 · limit 0.25 mm (default)")).not.toBeInTheDocument());
    expect(screen.getAllByText(/^Not validated/).length).toBeGreaterThan(0);
  });
});
