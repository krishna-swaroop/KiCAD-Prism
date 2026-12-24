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

    it("board appearance starts at the board's own values, previews presets and resets", () => {
        const setBoardAppearance = vi.fn();
        const appearance = (mask: string | null): PrismSemanticViewState["appearance"] => ({
            soldermask: { board: "Green / Black", value: mask, presets: ["Green", "White"] },
            silkscreen: { board: null, value: null, presets: ["White", "Black"] },
            finish: { board: "None", value: null, presets: ["ENIG", "OSP"] },
        });
        const viewer = Object.assign(document.createElement("div"), {
            getViewState: () => viewState({ appearance: appearance(null) }), setBoardAppearance,
        }) as unknown as PrismSemanticViewerElement;
        render(<Semantic3dControls viewer={viewer} />);
        fireEvent.click(screen.getByText("Settings"));
        const mask = screen.getByRole("combobox", { name: "Solder mask" });
        expect(mask.textContent).toBe("Board (Green / Black)");
        expect(screen.getByRole("combobox", { name: "Silkscreen" }).textContent).toBe("Board");
        expect(screen.getByRole("combobox", { name: "Finish" }).textContent).toBe("Board (None)");
        const reset = screen.getByRole<HTMLButtonElement>("button", { name: "Reset" });
        expect(reset.disabled).toBe(true);

        fireEvent.keyDown(mask, { key: "Enter" });
        expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(["Board (Green / Black)", "Green", "White"]);
        fireEvent.keyDown(screen.getByRole("option", { name: "White" }), { key: "Enter" });
        expect(setBoardAppearance).toHaveBeenLastCalledWith({ soldermask: "White" });
        expect(mask.textContent).toBe("Board (Green / Black)");

        act(() => {
            viewer.dispatchEvent(new CustomEvent("prism-semantic-viewer:viewstatechange", { detail: viewState({ appearance: appearance("White") }) }));
        });
        expect(mask.textContent).toBe("White");
        fireEvent.keyDown(mask, { key: "Enter" });
        fireEvent.keyDown(screen.getByRole("option", { name: "Board (Green / Black)" }), { key: "Enter" });
        expect(setBoardAppearance).toHaveBeenLastCalledWith({ soldermask: null });
        fireEvent.click(reset);
        expect(setBoardAppearance).toHaveBeenLastCalledWith(null);
    });
});
