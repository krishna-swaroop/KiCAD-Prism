import { useEffect, useState } from "react";

import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { packNets, packOf } from "../quantity-pack";
import { gridOf, packOverlay, runBase, type LoadedGrid } from "../run-overlay";
import { useViewerBoard, useViewerReady } from "../viewer-board";

import { layerName } from "./quantities";

export type BoardMap =
    | { phase: "off" | "loading" }
    | { phase: "failed"; error: string }
    | { phase: "ready"; grid: LoadedGrid["grid"] | null; range: [number, number]; layers: string[]; nets: string[]; axis: number[] };

/**
 * Colours the board with one quantity pack of a run, one copper layer at a time (`layer`; null shows them all).
 * A pack that follows nets draws `net`, or its first; one with an axis (time) draws the value at `plane`, all in one colour range.
 */
export function useBoardMap(viewer: PrismSemanticViewerElement | null, projectId: string, runId: string, path: string | null, layer: string | null, { net = null, plane = 0 }: { net?: string | null; plane?: number } = {}): BoardMap {
    const board = useViewerBoard(viewer, useViewerReady(viewer));
    const [state, setState] = useState<BoardMap>({ phase: "off" });
    const drawn = board.phase === "ready";
    useEffect(() => {
        if (!viewer || !drawn || !path) {
            setState({ phase: "off" });
            return;
        }
        let cancelled = false;
        setState({ phase: "loading" });
        packOf(runBase(projectId, runId), path)
            .then((pack) => {
                if (cancelled) return;
                const at = Math.min(plane, Math.max(0, (pack.header.axis?.values.length ?? 1) - 1));
                const { overlay, range } = packOverlay(pack, net, at);
                viewer.setAnalyticOverlay(overlay);
                // the copper alone: solder mask and parts would cover the colours
                viewer.setShowBoard?.(false);
                viewer.setShowComponents?.(false);
                const slices = overlay.kind === "field_grid" ? overlay.grid.slices.map((slice) => layerName(slice.slice_key)) : [];
                setState({ phase: "ready", grid: gridOf(pack, net, at)?.grid ?? null, range, layers: [...new Set(slices)], nets: packNets(pack).filter((item): item is string => item !== null), axis: pack.header.axis?.values ?? [] });
            })
            .catch((error) => { if (!cancelled) setState({ phase: "failed", error: error instanceof Error ? error.message : String(error) }); });
        return () => {
            cancelled = true;
            viewer.setAnalyticOverlay?.(null);
            viewer.setShowBoard?.(true);
            viewer.setShowComponents?.(true);
        };
    }, [drawn, net, path, plane, projectId, runId, viewer]);
    const ready = state.phase === "ready";
    useEffect(() => {
        if (!viewer || !ready) return;
        for (const item of viewer.getViewState?.()?.layers ?? []) {
            if (item.name.endsWith(".Cu")) viewer.setLayerVisible?.(item.id, layer === null || item.name === layer);
        }
    }, [layer, ready, viewer]);
    return state;
}
