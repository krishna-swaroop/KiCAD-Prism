import { useEffect, useState } from "react";

import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { packOf } from "../quantity-pack";
import { packOverlay, quantityArtifact, runBase } from "../run-overlay";
import type { SimRun } from "../types";
import { useViewerBoard, useViewerReady } from "../viewer-board";

import { layerName, type ThermalResult } from "./thermal-model";

export type TemperatureMap =
    | { phase: "off" | "loading" }
    | { phase: "failed"; error: string }
    | { phase: "ready"; range: [number, number]; layers: string[] };

/** Colours the board with a thermal run's temperature, one copper layer at a time (`layer`; null shows them all). */
export function useTemperatureMap(viewer: PrismSemanticViewerElement | null, projectId: string, run: SimRun | null, result: ThermalResult | null, layer: string | null): TemperatureMap {
    const board = useViewerBoard(viewer, useViewerReady(viewer));
    const [state, setState] = useState<TemperatureMap>({ phase: "off" });
    const path = result ? quantityArtifact((result.artifacts ?? []), "temperature_c")?.path ?? null : null;
    const runId = run?.run_id ?? null;
    const drawn = board.phase === "ready";
    useEffect(() => {
        if (!viewer || !drawn || !runId || !path) {
            setState({ phase: "off" });
            return;
        }
        let cancelled = false;
        setState({ phase: "loading" });
        packOf(runBase(projectId, runId), path)
            .then((pack) => {
                if (cancelled) return;
                const { overlay, range } = packOverlay(pack, null);
                viewer.setAnalyticOverlay(overlay);
                // the copper alone: solder mask and parts would cover the colours
                viewer.setShowBoard?.(false);
                viewer.setShowComponents?.(false);
                const slices = overlay.kind === "field_grid" ? overlay.grid.slices.map((slice) => layerName(slice.slice_key)) : [];
                setState({ phase: "ready", range, layers: [...new Set(slices)] });
            })
            .catch((error) => { if (!cancelled) setState({ phase: "failed", error: error instanceof Error ? error.message : String(error) }); });
        return () => {
            cancelled = true;
            viewer.setAnalyticOverlay?.(null);
            viewer.setShowBoard?.(true);
            viewer.setShowComponents?.(true);
        };
    }, [drawn, path, projectId, runId, viewer]);
    const ready = state.phase === "ready";
    useEffect(() => {
        if (!viewer || !ready) return;
        for (const item of viewer.getViewState?.()?.layers ?? []) {
            if (item.name.endsWith(".Cu")) viewer.setLayerVisible?.(item.id, layer === null || item.name === layer);
        }
    }, [layer, ready, viewer]);
    return state;
}
