import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import * as api from "../api";
import { useResultLook } from "../result-look";
import { BoardCursors, meshField, type Spot } from "../suite/board-cursors";
import { useCursors } from "../suite/cursors";
import { MapBar, MapSelect, ScaleLegend } from "../suite/map-controls";
import { layerName } from "../suite/quantities";
import type { SimRun } from "../types";
import { useBoardBundle, useViewerReady } from "../viewer-board";
import { volts } from "../dc-drop/results/format";

import { formatHz, type PiResult } from "./pi-result";

type Layer = { key: string; name: string; range: [number, number]; rail: number };
type Shown = { runId: string; keys: string[]; layers: Layer[] };

/** The board layer a field pack's slice is ("out/copper-in3.meshpack" is In3.Cu); null for what is no copper layer. */
function copperLayer(path: string): string | null {
    const name = layerName(path.split("/").pop()?.replace(/\.meshpack$/, ""));
    return name.endsWith(".Cu") ? name : null;
}

/**
 * The board with a pi-ac field run's plane voltage over it (`v_abs`, V per A
 * into the drive), one copper layer at a time. `run` is the field child.
 */
export function FieldBoard({ projectId, commit, run, net, canMutate, visible }: {
    projectId: string;
    /** The rail's net: the board opens on the inner layer carrying most of it. */
    net?: string;
    commit: string | undefined;
    run: SimRun;
    canMutate: boolean;
    visible: boolean;
}) {
    const { bundleUrl, pending, build } = useBoardBundle(projectId, commit, visible);
    const [viewer, setViewer] = useState<PrismSemanticViewerElement | null>(null);
    const ready = useViewerReady(viewer);
    const [shown, setShown] = useState<Shown | null>(null);
    const [layer, setLayer] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const loading = run.status === "succeeded" && shown?.runId !== run.run_id && !error;

    useEffect(() => {
        if (!viewer || !ready || run.status !== "succeeded" || typeof viewer.loadMeshPack !== "function") return;
        let cancelled = false;
        const keys: string[] = [];
        (async () => {
            const result = await api.readResult<PiResult>(projectId, run.run_id);
            // the copper layers' packs (the distant reference planes would cover the view)
            const packs = (result.artifacts ?? []).filter((artifact) => artifact.kind === "mesh-pack" && copperLayer(artifact.path));
            const layers: Layer[] = [];
            for (const artifact of packs) {
                const response = await fetchApi(api.runFileUrl(projectId, run.run_id, artifact.path));
                if (!response.ok) throw new Error(`Could not load ${artifact.path}`);
                const summary = await viewer.loadMeshPack!(await response.arrayBuffer(), { key: `${run.run_id}/${artifact.path}` });
                if (cancelled) return;
                if (!summary) continue;
                keys.push(summary.key);
                const field = summary.fields.find((item) => item.name === "v_abs");
                // the rail's copper on this layer (mm²; triangle counts on an older viewer)
                const rail = (summary.layers ?? []).filter((item) => !!net && item.netKey === net)
                    .reduce((sum, item) => sum + (item.areaMm2 ?? item.pieceTriangles), 0);
                if (field?.range) layers.push({ key: summary.key, name: copperLayer(artifact.path)!, range: field.range, rail });
            }
            if (cancelled) return;
            if (!keys.length || !layers.length) throw new Error("The run wrote no field");
            viewer.setMeshPack?.(keys[0]);
            // the field alone, from above: no board body, no parts
            viewer.setViewMode?.("3d");
            viewer.setShowBoard?.(false);
            viewer.setHiddenComponents?.(viewer.getComponentReferences?.() ?? []);
            // the other nets' copper wears its layer's colour, which reads as a voltage
            if (net) {
                viewer.setHighlightedNets?.([{ netName: net }]);
                viewer.setNetIsolation?.(true);
            }
            const camera = viewer.cameraState?.();
            if (camera) viewer.setCameraState?.({ ...camera, azimuth: 0, polar: 0 });
            setShown({ runId: run.run_id, keys, layers });
            // the layer with the most of the rail's copper: its plane
            setLayer((current) => current && layers.some((l) => l.name === current) ? current
                : [...layers].sort((a, b) => b.rail - a.rail)[0].name);
            setError(null);
        })().catch((reason) => { if (!cancelled) setError(reason instanceof Error ? reason.message : String(reason)); });
        return () => {
            cancelled = true;
            viewer.setMeshPack?.(null);
            viewer.setNetIsolation?.(false);
            viewer.setHighlightedNets?.([]);
            for (const key of keys) viewer.unloadMeshPack?.(key);
        };
    }, [net, projectId, ready, run.run_id, run.status, viewer]);

    // the layer the viewer shows now: the reading is made anew with it
    const [drawn, setDrawn] = useState<string | null>(null);
    // one layer at a time, coloured on its own range
    const shownLayer = shown?.runId === run.run_id ? shown?.layers.find((item) => item.name === layer) ?? null : null;
    const look = useResultLook(viewer, !!shownLayer);
    const stops = look.fieldStops;
    useEffect(() => {
        if (!viewer || !shownLayer) return;
        for (const item of viewer.getViewState?.()?.layers ?? []) viewer.setLayerVisible?.(item.id, item.name === shownLayer.name);
        viewer.setMeshStyle?.({ colorBy: "v_abs", colormap: stops, edges: "off", markers: true, range: [0, shownLayer.range[1]] });
        setDrawn(shownLayer.key);
    }, [shownLayer, stops, viewer]);
    const reading = useMemo(() => (viewer && drawn ? meshField(viewer, "v_abs", { name: "Voltage at 1 A", format: volts }) : null), [drawn, viewer]);
    const cursors = useCursors<Spot>();
    const [host, setHost] = useState<HTMLDivElement | null>(null);
    const field = run.variant && "field" in run.variant ? run.variant.field : null;
    return (
        <div ref={setHost} className="relative h-full min-h-0 overflow-hidden bg-muted/40">
            {bundleUrl ? (
                // hidden until the field is on it: the bare board, tilted, would show first
                <div className={cn("h-full w-full", shown?.runId !== run.run_id && "invisible")}>
                    <prism-semantic-viewer key={bundleUrl} ref={setViewer} bundle-url={bundleUrl} workspace="pcb"
                        active={visible ? "true" : undefined} hide-panel="true" className="block h-full w-full" />
                </div>
            ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
                    {pending && <Loader2 className="size-5 animate-spin" aria-hidden />}
                    {!pending && canMutate && <Button size="sm" onClick={() => void build()}>Build 3D view</Button>}
                </div>
            )}
            {shown && shown.runId === run.run_id && (
                <MapBar look={look} marks={false}>
                    {shown.layers.length > 1 && <MapSelect label="Layer" value={layer} options={shown.layers.map((item) => ({ value: item.name, label: item.name }))} onChange={setLayer} />}
                </MapBar>
            )}
            {(loading || run.status === "queued" || run.status === "running") && (
                <Badge variant="secondary" className="absolute left-3 top-3 z-10 gap-1">
                    <Loader2 className="size-3 animate-spin" aria-hidden /> {field ? formatHz(field.f_hz) : ""}
                </Badge>
            )}
            {(error || run.status === "failed") && (
                <Badge variant="destructive" className="absolute left-3 top-3 z-10">{error ?? run.message ?? "Failed"}</Badge>
            )}
            <BoardCursors viewer={viewer} host={host} active={visible && !!shownLayer} field={reading} cursors={cursors} />
            {field && shownLayer && (
                <ScaleLegend title={`Voltage for 1 A into ${field.drive} at ${formatHz(field.f_hz)}`} stops={stops} ends={[volts(0), volts(shownLayer.range[1])]} />
            )}
        </div>
    );
}
