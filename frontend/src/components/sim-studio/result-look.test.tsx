import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { useMarkLabels, useResultLook } from "./result-look";

const viewer = () => ({ setAnalyticStyle: vi.fn(), analyticColormaps: () => ({ colormaps: { viridis: ["#000000", "#ffffff"], ember: ["#111111", "#eeeeee"] }, defaults: { fieldColormap: "viridis" } }) }) as unknown as PrismSemanticViewerElement;

describe("the look of results", () => {
    it("is one for every board, and keeps from the viewer what is not its own", () => {
        const [a, b] = [viewer(), viewer()];
        const dc = renderHook(() => useResultLook(a, true));
        const thermal = renderHook(() => useResultLook(b, true));
        const labels = renderHook(() => useMarkLabels());
        act(() => dc.result.current.update({ fieldColormap: "ember", labels: false }));
        expect(thermal.result.current.fieldStops).toEqual(["#111111", "#eeeeee"]);
        expect(b.setAnalyticStyle).toHaveBeenLastCalledWith({ fieldColormap: "ember" });
        expect(labels.result.current).toBe(false);
        act(() => thermal.result.current.reset());
        expect(dc.result.current.style.fieldColormap).toBe("viridis");
        expect(labels.result.current).toBe(true);
    });
});
