import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { fetchApi, fetchJson } from "@/lib/api";
import { isAbortError } from "@/lib/jobs";
import { usePoll } from "@/lib/server-state";
import { ensureSemanticViewerLoaded } from "@/lib/viewer-scripts";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

interface WebGpuStatus {
    available: boolean;
    status: string;
    bundle_url?: string;
    generated_at?: string;
}

const ignorePollError = () => undefined;

/**
 * The 3D view's bundle of a commit for `<prism-semantic-viewer>`: its URL once
 * built, whether a build is under way, and `build` to start one.
 */
export function useBoardBundle(projectId: string, commit: string | undefined, active = true) {
    const [status, setStatus] = useState<WebGpuStatus | null>(null);
    const [building, setBuilding] = useState(false);
    const query = commit ? `?commit=${encodeURIComponent(commit)}` : "";
    const loadStatus = useCallback(async (signal?: AbortSignal) => {
        try {
            const next = await fetchJson<WebGpuStatus>(
                `/api/projects/${encodeURIComponent(projectId)}/webgpu-3d/status${query}`,
                signal ? { signal } : undefined,
            );
            if (!signal?.aborted) setStatus(next);
        } catch (error) {
            if (signal?.aborted || isAbortError(error)) return;
            toast.error(error instanceof Error ? error.message : String(error));
        }
    }, [projectId, query]);
    useEffect(() => {
        void ensureSemanticViewerLoaded();
    }, []);
    useEffect(() => {
        const controller = new AbortController();
        void loadStatus(controller.signal);
        return () => controller.abort();
    }, [loadStatus]);
    const pending = building || status?.status === "building";
    const pollStatus = useCallback(async (signal: AbortSignal) => {
        await loadStatus(signal);
    }, [loadStatus]);
    usePoll(active && pending, pollStatus, {
        intervalMs: 3000,
        whileVisible: true,
        onError: ignorePollError,
    });
    useEffect(() => { if (status?.status === "ready") setBuilding(false); }, [status?.status]);
    const build = useCallback(async () => {
        setBuilding(true);
        try {
            await fetchApi(`/api/projects/${encodeURIComponent(projectId)}/webgpu-3d/generate`, {
                method: "POST",
                body: JSON.stringify({ commit: commit || undefined }),
            });
        } catch (error) {
            setBuilding(false);
            toast.error(error instanceof Error ? error.message : String(error));
        }
    }, [commit, projectId]);
    const bundleUrl = status?.available && status.bundle_url
        ? `${status.bundle_url}${status.bundle_url.includes("?") ? "&" : "?"}viewer=${encodeURIComponent(status.generated_at || "ready")}`
        : null;
    return { bundleUrl, pending, build };
}

export type ViewerBoardState =
    | { phase: "off" }
    | { phase: "loading" }
    | { phase: "ready" }
    | { phase: "failed"; error: string };

/** How long a board may take to draw before the result view gives up on it. */
const BOARD_TIMEOUT_MS = 180_000;

/** Whether `viewer` has said it is ready (each element says so once). */
export function useViewerReady(viewer: PrismSemanticViewerElement | null): boolean {
    const [readyOne, setReadyOne] = useState<PrismSemanticViewerElement | null>(null);
    useEffect(() => {
        if (!viewer) return;
        const onReady = () => setReadyOne(viewer);
        viewer.addEventListener("prism-semantic-viewer:ready", onReady);
        return () => viewer.removeEventListener("prism-semantic-viewer:ready", onReady);
    }, [viewer]);
    return viewer !== null && readyOne === viewer;
}

/**
 * Whether the viewer has drawn its board. The viewer draws the commit's
 * design bundle (V2a), the bundle the run solved, so a run's overlay goes
 * onto the board already on screen: no geometry of its own to download.
 * Ready once the viewer reports its analytic copper.
 */
export function useViewerBoard(viewer: PrismSemanticViewerElement | null, viewerReady: boolean): ViewerBoardState {
    const [state, setState] = useState<ViewerBoardState>({ phase: "off" });
    useEffect(() => {
        if (!viewer || !viewerReady || typeof viewer.analyticStats !== "function") {
            setState({ phase: "off" });
            return;
        }
        const started = performance.now();
        let timer = 0;
        const check = () => {
            if (viewer.analyticStats()) {
                setState({ phase: "ready" });
            } else if (performance.now() - started > BOARD_TIMEOUT_MS) {
                setState({ phase: "failed", error: "The board did not finish drawing" });
            } else {
                timer = window.setTimeout(check, 200);
            }
        };
        setState({ phase: "loading" });
        check();
        return () => window.clearTimeout(timer);
    }, [viewer, viewerReady]);
    return state;
}

/** While `on`, only the copper shows, from above at first: the solder mask and the parts would cover a result's colours. */
export function useCopperOnly(viewer: PrismSemanticViewerElement | null, on: boolean) {
    const turned = useRef<PrismSemanticViewerElement | null>(null);
    useEffect(() => {
        if (!viewer || !on) return;
        viewer.setShowBoard?.(false);
        viewer.setShowComponents?.(false);
        const camera = turned.current === viewer ? null : viewer.cameraState?.();
        turned.current = viewer;
        // react-doctor-disable-next-line no-pass-live-state-to-parent - `viewer` is the element adapter, not a parent callback
        if (camera) viewer.setCameraState?.({ ...camera, azimuth: 0, polar: 0 });
        return () => {
            viewer.setShowBoard?.(true);
            viewer.setShowComponents?.(true);
        };
    }, [on, viewer]);
}
