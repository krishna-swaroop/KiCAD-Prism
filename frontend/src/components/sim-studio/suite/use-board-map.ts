import { useEffect, useMemo, useState } from "react";

import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { packGrid, packNets, packOf } from "../quantity-pack";
import { gridOf, packOverlay, runBase, type LoadedGrid } from "../run-overlay";
import { useCopperOnly, useViewerBoard, useViewerReady } from "../viewer-board";

import { layerName } from "./quantities";

export type BoardMap =
    | { phase: "off" | "loading" }
    | { phase: "failed"; error: string }
    | { phase: "ready"; grid: LoadedGrid["grid"] | null; range: [number, number]; layers: string[]; nets: string[]; axis: number[]; /** What the longest arrows stand for; null without arrows. */ arrows: number | null };

/**
 * Colours the board with one quantity pack of a run, one copper layer at a time (`layer`; null shows them all).
 * A pack that follows nets draws `net`, or its first; one with an axis (time) draws the value at `plane`, all in one colour range.
 * `arrows` are the packs of a vector's x and y, drawn over the colours.
 */
export function useBoardMap(viewer: PrismSemanticViewerElement | null, projectId: string, runId: string, path: string | null, layer: string | null, { net = null, plane = 0, arrows = null }: { net?: string | null; plane?: number; arrows?: [x: string, y: string] | null } = {}): BoardMap {
    const board = useViewerBoard(viewer, useViewerReady(viewer));
    const [state, setState] = useState<BoardMap>({ phase: "off" });
    const drawn = board.phase === "ready";
    useCopperOnly(viewer, drawn && !!path);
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
                const slices = overlay.kind === "field_grid" ? overlay.grid.slices.map((slice) => layerName(slice.slice_key)) : [];
                setState({ phase: "ready", grid: gridOf(pack, net, at)?.grid ?? null, range, layers: [...new Set(slices)], nets: packNets(pack).filter((item): item is string => item !== null), axis: pack.header.axis?.values ?? [], arrows: null });
            })
            .catch((error) => { if (!cancelled) setState({ phase: "failed", error: error instanceof Error ? error.message : String(error) }); });
        return () => {
            cancelled = true;
            viewer.setAnalyticOverlay?.(null);
        };
    }, [drawn, net, path, plane, projectId, runId, viewer]);
    const ready = state.phase === "ready";
    const [reference, setReference] = useState<number | null>(null);
    const [xPath, yPath] = arrows ?? [];
    useEffect(() => {
        if (!viewer || !ready || !xPath || !yPath || typeof viewer.setAnalyticVectors !== "function") return;
        let cancelled = false;
        Promise.all([xPath, yPath].map((item) => packOf(runBase(projectId, runId), item))).then(([x, y]) => {
            const [gx, gy] = [packGrid(x, net, plane), packGrid(y, net, plane)];
            if (cancelled || !gx || !gy) return;
            setReference(viewer.setAnalyticVectors({ quantity: x.header.quantity.name, units: x.header.quantity.unit, x: gx, y: gy })?.reference ?? null);
        }).catch(() => undefined);
        return () => {
            cancelled = true;
            setReference(null);
            viewer.setAnalyticVectors(null);
        };
    }, [net, plane, projectId, ready, runId, viewer, xPath, yPath]);
    useEffect(() => {
        if (!viewer || !ready) return;
        for (const item of viewer.getViewState?.()?.layers ?? []) {
            // react-doctor-disable-next-line no-pass-data-to-parent, no-pass-live-state-to-parent - `viewer` is the element adapter, not a parent callback
            if (item.name.endsWith(".Cu")) viewer.setLayerVisible?.(item.id, layer === null || item.name === layer);
        }
    }, [layer, ready, viewer]);
    return useMemo(() => (state.phase === "ready" ? { ...state, arrows: reference } : state), [reference, state]);
}
