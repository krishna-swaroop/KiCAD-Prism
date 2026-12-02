import { fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { FootprintLayerState, FootprintRenderController } from "@/lib/ecad-renderer";

import { LibraryCrossProbeProvider } from "./library-cross-probe";
import { getComponentValidation } from "./catalog-client";
import {
  FootprintInspectionRail,
  FootprintPadTable,
  useComponentFootprintGeometry,
} from "./library-footprint-inspection";
import type { ParsedPad } from "./library-footprint-geometry";

vi.mock("./catalog-client", () => ({ getComponentValidation: vi.fn() }));

const GEOMETRY = {
  name: "F",
  kicad_version: "10.0.4",
  bounds: { width: 2, height: 2 },
  courtyard: { front: "closed", back: "missing", body_measured: false, body_distance: null, body_inside: true },
  pads: [],
  limit: { value: 0.25, class: "default" },
  clearance: { minimum: 0.5, source: "pad", pad: "1" },
  pitch: { rows: [], minimum: null, tag: [] },
};

function fakeController() {
  let measuring = false;
  let points = 1;
  const controller = {
    zoomBy: vi.fn(),
    resetView: vi.fn(),
    setProbeHighlight: vi.fn(() => 1),
    clearProbeHighlight: vi.fn(),
    layers: vi.fn(() => []),
    setLayerVisible: vi.fn(() => true),
    isolateLayer: vi.fn(() => true),
    applyLayerPreset: vi.fn(),
    setMeasureMode: vi.fn((on: boolean) => {
      measuring = on;
      points = 1;
    }),
    get measureMode() {
      return measuring;
    },
    escapeMeasure: vi.fn(() => {
      if (!measuring) return false;
      if (points) points = 0;
      else measuring = false;
      return true;
    }),
  } satisfies FootprintRenderController;
  return controller;
}

const LAYERS: FootprintLayerState[] = [
  { name: "F.Cu", color: "#c83434", visible: true, highlighted: false },
  { name: "F.Paste", color: "#b4a0a0", visible: true, highlighted: true },
];

describe("FootprintInspectionRail", () => {
  it("gives Escape to measure before the dialog", () => {
    const controller = fakeController();
    const dialogEscape = vi.fn();
    document.addEventListener("keydown", dialogEscape, { capture: true });
    try {
      render(<FootprintInspectionRail controller={controller} layers={LAYERS} measure={null} />);
      fireEvent.click(screen.getByRole("button", { name: /Measure/ }));
      expect(controller.setMeasureMode).toHaveBeenCalledWith(true);
      expect(screen.getByText("Click two points")).toBeInTheDocument();

      fireEvent.keyDown(document.body, { key: "Escape" });
      expect(controller.escapeMeasure).toHaveBeenCalledTimes(1);
      expect(controller.measureMode).toBe(true);
      fireEvent.keyDown(document.body, { key: "Escape" });
      expect(controller.measureMode).toBe(false);
      expect(dialogEscape).not.toHaveBeenCalled();

      // Out of measure mode, Escape is the dialog's again.
      fireEvent.keyDown(document.body, { key: "Escape" });
      expect(dialogEscape).toHaveBeenCalledTimes(1);
    } finally {
      document.removeEventListener("keydown", dialogEscape, { capture: true });
    }
  });

  it("ignores the measure keys when the focus is outside its dialog", () => {
    const controller = fakeController();
    render(
      <>
        <button>outside</button>
        <div role="dialog">
          <FootprintInspectionRail controller={controller} layers={LAYERS} measure={null} />
        </div>
      </>,
    );
    screen.getByRole("button", { name: "outside" }).focus();
    fireEvent.keyDown(document.body, { key: "m", code: "KeyM", ctrlKey: true, shiftKey: true });
    expect(controller.setMeasureMode).not.toHaveBeenCalled();

    screen.getByRole("button", { name: /Measure/ }).focus();
    fireEvent.keyDown(document.body, { key: "m", code: "KeyM", ctrlKey: true, shiftKey: true, repeat: true });
    expect(controller.setMeasureMode).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: "m", code: "KeyM", ctrlKey: true, shiftKey: true });
    expect(controller.setMeasureMode).toHaveBeenCalledWith(true);
  });

  it("shows the measurement in millimetres", () => {
    const controller = fakeController();
    const { rerender } = render(<FootprintInspectionRail controller={controller} layers={LAYERS} measure={null} />);
    fireEvent.click(screen.getByRole("button", { name: /Measure/ }));
    const snap = { kind: "pad", x: 0, y: 0, label: "REF** · 1", net: null };
    rerender(
      <FootprintInspectionRail
        controller={controller}
        layers={LAYERS}
        measure={{
          phase: "done",
          hover: null,
          measurement: { a: snap, b: { ...snap, x: 1.9, label: "REF** · 2" }, distance: 1.9, dx: 1.9, dy: 0, angle: 0 },
        }}
      />,
    );
    expect(screen.getByText("1.900 mm")).toBeInTheDocument();
    expect(screen.getByText("Pad 1 → Pad 2")).toBeInTheDocument();
  });

  it("applies a layer preset", () => {
    const controller = fakeController();
    render(<FootprintInspectionRail controller={controller} layers={LAYERS} measure={null} />);
    fireEvent.click(screen.getByRole("button", { name: "Copper" }));
    expect(controller.applyLayerPreset).toHaveBeenCalledWith("copper");
  });
});

describe("useComponentFootprintGeometry", () => {
  it("gives no evidence for a revision that is not the current one", async () => {
    const run = {
      id: "run",
      asset_id: "fp",
      asset_type: "footprint",
      findings: [{ id: "f", run_id: "run", severity: "info", rule_code: "PRISM-FP-GEOMETRY", rule_url: "", message: "", details: [GEOMETRY] }],
    };
    vi.mocked(getComponentValidation).mockResolvedValue({ summary: { revision_id: "r2" }, runs: [run] } as never);

    const current = renderHook(() => useComponentFootprintGeometry("c1", "r2", "fp", true));
    await waitFor(() => expect(current.result.current.result?.state).toBe("measured"));
    const historical = renderHook(() => useComponentFootprintGeometry("c1", "r1", "fp", true));
    await waitFor(() => expect(historical.result.current.result?.state).toBe("not_validated"));
  });

  it("hides the old evidence when a new run cannot be read", async () => {
    const run = {
      id: "run",
      asset_id: "fp",
      asset_type: "footprint",
      findings: [{ id: "f", run_id: "run", severity: "info", rule_code: "PRISM-FP-GEOMETRY", rule_url: "", message: "", details: [GEOMETRY] }],
    };
    vi.mocked(getComponentValidation).mockResolvedValueOnce({ summary: { revision_id: "r2" }, runs: [run] } as never);
    const hook = renderHook(({ runs }) => useComponentFootprintGeometry("c1", "r2", "fp", true, runs), {
      initialProps: { runs: "c1:r2:run" },
    });
    await waitFor(() => expect(hook.result.current.result?.state).toBe("measured"));

    vi.mocked(getComponentValidation).mockRejectedValueOnce(new Error("offline"));
    hook.rerender({ runs: "c1:r2:run-2" });
    expect(hook.result.current.result).toBeNull();
    await waitFor(() => expect(hook.result.current.error).toBe("offline"));
    expect(hook.result.current.result).toBeNull();
  });
});

describe("FootprintPadTable", () => {
  const pads: ParsedPad[] = [
    { number: "1", type: "smd", shape: "rect", at: { position: { x: -1, y: 0 } }, size: { x: 1, y: 1 }, layers: ["F.Cu"] },
    { number: "2", type: "smd", shape: "rect", at: { position: { x: 1, y: 0 } }, size: { x: 1, y: 1 }, layers: ["F.Cu"] },
  ];

  it("latches a pad from its row button", () => {
    render(
      <LibraryCrossProbeProvider resetKey="a">
        <FootprintPadTable pads={pads} result={{ state: "not_validated" }} />
      </LibraryCrossProbeProvider>,
    );
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows[1]).toHaveAttribute("aria-selected", "false");
    fireEvent.click(screen.getByRole("button", { name: "Show pad 2" }));
    expect(rows[1]).toHaveAttribute("aria-selected", "true");
    expect(rows[0]).toHaveAttribute("aria-selected", "false");
  });
});
