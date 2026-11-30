import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchApi } from "@/lib/api";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import * as api from "../api";
import { gradientOf } from "../result-look";
import type { SimRun } from "../types";
import { useBoardBundle, useViewerReady } from "../viewer-board";

import { formatHz, type PiResult } from "./pi-result";

/** The field packs' colour ramp, also drawn as the legend. */
const STOPS = ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"];

type Shown = { runId: string; keys: string[]; range: [number, number] | null };

/**
 * The board with a pi-ac field run's plane voltage over it (`v_abs`, V per A
 * into the drive). `run` is the field child; null shows the bare board.
 */
export function FieldBoard({ projectId, commit, run, canMutate, visible }: {
    projectId: string;
    commit: string | undefined;
    run: SimRun | null;
    canMutate: boolean;
    visible: boolean;
}) {
    const { bundleUrl, pending, build } = useBoardBundle(projectId, commit);
    const [viewer, setViewer] = useState<PrismSemanticViewerElement | null>(null);
    const ready = useViewerReady(viewer);
    const [shown, setShown] = useState<Shown | null>(null);
    const [error, setError] = useState<string | null>(null);
    const loading = run?.status === "succeeded" && shown?.runId !== run.run_id && !error;

    useEffect(() => {
        if (!viewer || !ready || run?.status !== "succeeded" || typeof viewer.loadMeshPack !== "function") return;
        let cancelled = false;
        const keys: string[] = [];
        (async () => {
            const result = await api.readResult<PiResult>(projectId, run.run_id);
            const packs = (result.artifacts ?? []).filter((artifact) => artifact.kind === "mesh-pack");
            let range: [number, number] | null = null;
            for (const artifact of packs) {
                const response = await fetchApi(api.runFileUrl(projectId, run.run_id, artifact.path));
                if (!response.ok) throw new Error(`Could not load ${artifact.path}`);
                const summary = await viewer.loadMeshPack!(await response.arrayBuffer(), { key: `${run.run_id}/${artifact.path}` });
                if (cancelled) return;
                if (summary) keys.push(summary.key);
                const field = summary?.fields.find((item) => item.name === "v_abs");
                if (field?.range) range = range ? [Math.min(range[0], field.range[0]), Math.max(range[1], field.range[1])] : field.range;
            }
            if (cancelled) return;
            if (!keys.length) throw new Error("The run wrote no field");
            viewer.setMeshPack?.(keys[0]);
            viewer.setMeshStyle?.({ colorBy: "v_abs", colormap: STOPS, edges: "off", markers: true, range: range ? [0, range[1]] : null });
            setShown({ runId: run.run_id, keys, range });
            setError(null);
        })().catch((reason) => { if (!cancelled) setError(reason instanceof Error ? reason.message : String(reason)); });
        return () => {
            cancelled = true;
            viewer.setMeshPack?.(null);
            for (const key of keys) viewer.unloadMeshPack?.(key);
        };
    }, [projectId, ready, run?.run_id, run?.status, viewer]);

    const field = run?.variant && "field" in run.variant ? run.variant.field : null;
    return (
        <div className="relative h-full min-h-0 overflow-hidden bg-muted/40">
            {bundleUrl ? (
                <prism-semantic-viewer key={bundleUrl} ref={setViewer} bundle-url={bundleUrl} workspace="pcb"
                    active={visible ? "true" : undefined} hide-panel="true" className="block h-full w-full" />
            ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
                    {pending && <Loader2 className="size-5 animate-spin" aria-hidden />}
                    {!pending && canMutate && <Button size="sm" onClick={() => void build()}>Build 3D view</Button>}
                </div>
            )}
            {(loading || run?.status === "queued" || run?.status === "running") && (
                <Badge variant="secondary" className="absolute left-3 top-3 z-10 gap-1">
                    <Loader2 className="size-3 animate-spin" aria-hidden /> {field ? formatHz(field.f_hz) : ""}
                </Badge>
            )}
            {(error || run?.status === "failed") && (
                <Badge variant="destructive" className="absolute left-3 top-3 z-10">{error ?? run?.message ?? "Failed"}</Badge>
            )}
            {field && shown && shown.runId === run?.run_id && shown.range && (
                <div className="absolute bottom-3 right-3 z-10 rounded-md border bg-background/95 px-3 py-2 text-xs shadow-sm backdrop-blur">
                    <div className="mb-1 font-medium">|V|, 1 A at {field.drive}, {formatHz(field.f_hz)}</div>
                    <div className="h-2 w-48 rounded-sm" style={{ background: gradientOf(STOPS) }} />
                    <div className="mt-1 flex justify-between font-mono text-muted-foreground">
                        <span>0</span><span>{(shown.range[1] * 1e3).toPrecision(3)} mV</span>
                    </div>
                </div>
            )}
        </div>
    );
}
