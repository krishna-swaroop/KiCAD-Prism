import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import * as api from "../api";
import { gradientOf } from "../result-look";
import { BoardCursors, meshField, type Spot } from "../suite/board-cursors";
import { useCursors } from "../suite/cursors";
import type { SimRun } from "../types";
import { useBoardBundle, useViewerReady } from "../viewer-board";
import { volts } from "../dc-drop/results/format";

import { formatHz, type PiResult } from "./pi-result";

/** The field packs' colour ramp, also drawn as the legend. */
const STOPS = ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"];

type Layer = { key: string; name: string; range: [number, number]; rail: number };
type Shown = { runId: string; keys: string[]; layers: Layer[] };

/** The board layer a field pack's slice is ("copper-front" → F.Cu, "copper-in3" → In3.Cu). */
export function layerOf(path: string): string | null {
    const slice = path.split("/").pop()?.replace(/\.meshpack$/, "") ?? "";
    if (slice === "copper-front") return "F.Cu";
    if (slice === "copper-back") return "B.Cu";
    const inner = /^copper-in(\d+)$/.exec(slice);
    return inner ? `In${inner[1]}.Cu` : null;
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
            const packs = (result.artifacts ?? []).filter((artifact) => artifact.kind === "mesh-pack" && layerOf(artifact.path));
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
                if (field?.range) layers.push({ key: summary.key, name: layerOf(artifact.path)!, range: field.range, rail });
            }
            if (cancelled) return;
            if (!keys.length || !layers.length) throw new Error("The run wrote no field");
            viewer.setMeshPack?.(keys[0]);
            // the field alone, from above: no board body, no parts
            viewer.setViewMode?.("3d");
            viewer.setShowBoard?.(false);
            viewer.setHiddenComponents?.(viewer.getComponentReferences?.() ?? []);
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
            for (const key of keys) viewer.unloadMeshPack?.(key);
        };
    }, [net, projectId, ready, run.run_id, run.status, viewer]);

    // the layer the viewer shows now: the reading is made anew with it
    const [drawn, setDrawn] = useState<string | null>(null);
    // one layer at a time, coloured on its own range
    const shownLayer = shown?.runId === run.run_id ? shown?.layers.find((item) => item.name === layer) ?? null : null;
    useEffect(() => {
        if (!viewer || !shownLayer) return;
        for (const item of viewer.getViewState?.()?.layers ?? []) viewer.setLayerVisible?.(item.id, item.name === shownLayer.name);
        viewer.setMeshStyle?.({ colorBy: "v_abs", colormap: STOPS, edges: "off", markers: true, range: [0, shownLayer.range[1]] });
        setDrawn(shownLayer.key);
    }, [shownLayer, viewer]);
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
                <div className="absolute right-3 top-3 z-10">
                    <Select value={layer ?? ""} onValueChange={setLayer}>
                        <SelectTrigger size="sm" aria-label="Layer" className="h-7 bg-background/95 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            {shown.layers.map((item) => <SelectItem key={item.name} value={item.name} className="text-xs">{item.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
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
                <div className="absolute bottom-3 right-3 z-10 rounded-md border bg-background/95 px-3 py-2 text-xs shadow-sm backdrop-blur">
                    <div className="mb-1 font-medium">|V| on {shownLayer.name}, 1 A at {field.drive}, {formatHz(field.f_hz)}</div>
                    <div className="h-2 w-48 rounded-sm" style={{ background: gradientOf(STOPS) }} />
                    <div className="mt-1 flex justify-between font-mono text-muted-foreground">
                        <span>0</span><span>{(shownLayer.range[1] * 1e3).toPrecision(3)} mV</span>
                    </div>
                </div>
            )}
        </div>
    );
}
