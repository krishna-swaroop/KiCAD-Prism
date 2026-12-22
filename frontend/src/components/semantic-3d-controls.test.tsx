import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { PrismSemanticViewerElement, PrismSemanticViewState } from "@/types/prism-semantic-viewer";
import { Semantic3dControls } from "./semantic-3d-controls";

const viewState = (overrides: Partial<PrismSemanticViewState> = {}): PrismSemanticViewState => ({
    mode: "3d", layers: [], showBoard: true, showComponents: true, showPlaceholders: true, showVias: true,
    realisticColors: true, separation: 0, isolateNet: false, hasNet: false, ...overrides,
});

describe("Semantic3dControls", () => {
    it("the Vias checkbox follows the viewer and drives it", () => {
        const setShowVias = vi.fn();
        const viewer = Object.assign(document.createElement("div"), {
            getViewState: () => viewState(), setShowVias,
        }) as unknown as PrismSemanticViewerElement;
        render(<Semantic3dControls viewer={viewer} />);
        fireEvent.click(screen.getByText("Settings"));
        const vias = screen.getByRole("checkbox", { name: "Vias" });
        expect(vias.getAttribute("aria-checked")).toBe("true");
        fireEvent.click(vias);
        expect(setShowVias).toHaveBeenCalledWith(false);
        act(() => {
            viewer.dispatchEvent(new CustomEvent("prism-semantic-viewer:viewstatechange", { detail: viewState({ showVias: false }) }));
        });
        expect(vias.getAttribute("aria-checked")).toBe("false");
    });

    it("the sensitivity slider is for orbit only", () => {
        const viewer = Object.assign(document.createElement("div"), { getViewState: () => viewState() }) as unknown as PrismSemanticViewerElement;
        render(<Semantic3dControls viewer={viewer} />);
        fireEvent.click(screen.getByText("Settings"));
        expect(screen.getByText("Orbit sensitivity")).toBeTruthy();
    });
});
