import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { usePoll } from "@/lib/server-state";
import * as api from "../api";
import type { SimRun } from "../types";

import type { PiResult } from "./pi-result";

/** Window event (detail: the parent run id) when a script asks for a field or a what-if on a run. */
export const CHILD_RUN_EVENT = "prism-sim-studio:child-run";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
const ignorePollError = () => undefined;
const busy = (run: SimRun) => run.status === "queued" || run.status === "running";

/** Results of succeeded runs by id, fetched once each. */
export function usePiResults<R = PiResult>(projectId: string, runs: (SimRun | null)[]): Record<string, R> {
    const [results, setResults] = useState<Record<string, R>>({});
    const wanted = runs.filter((run): run is SimRun => run?.status === "succeeded").map((run) => run.run_id).join(",");
    useEffect(() => {
        let cancelled = false;
        for (const runId of wanted ? wanted.split(",") : []) {
            if (results[runId]) continue;
            api.readResult<R>(projectId, runId)
                .then((result) => { if (!cancelled) setResults((current) => ({ ...current, [runId]: result })); })
                .catch((error) => toast.error(message(error)));
        }
        return () => { cancelled = true; };
    }, [projectId, wanted]); // eslint-disable-line react-hooks/exhaustive-deps -- `results` only skips what is fetched
    return results;
}

/**
 * A run's children of one kind (field views or what-ifs), newest first, polled
 * while one is going and the view is active and visible, and `reload` after
 * queueing another.
 */
export function useChildRuns(projectId: string, parent: SimRun | null, kind: "field" | "what_if", active = true) {
    // Kept with the parent they were listed for, so another parent never shows them.
    const [listed, setListed] = useState<{ parentId: string; runs: SimRun[] } | null>(null);
    const [tick, setTick] = useState(0);
    const parentId = parent?.status === "succeeded" ? parent.run_id : null;
    const children = listed && listed.parentId === parentId ? listed.runs : [];
    const going = children.some(busy);
    const loadChildren = useCallback(async (signal?: AbortSignal) => {
        if (!parentId) return;
        try {
            const value = await api.listChildren(projectId, parentId, signal);
            if (!signal?.aborted) {
                setListed({ parentId, runs: value.filter((run) => run.variant && kind in run.variant) });
            }
        } catch {
            // Transient poll errors are retried on the next tick.
        }
    }, [kind, parentId, projectId]);
    useEffect(() => {
        if (!parentId) return;
        const controller = new AbortController();
        void loadChildren(controller.signal);
        // a script's request on this run (window.prismSimStudio)
        const onChild = (event: Event) => {
            if ((event as CustomEvent<string>).detail === parentId) void loadChildren(controller.signal);
        };
        window.addEventListener(CHILD_RUN_EVENT, onChild);
        return () => {
            controller.abort();
            window.removeEventListener(CHILD_RUN_EVENT, onChild);
        };
    }, [loadChildren, parentId, tick]);
    usePoll(active && going && Boolean(parentId), loadChildren, {
        intervalMs: 2000,
        whileVisible: true,
        onError: ignorePollError,
    });
    const submit = useCallback(async (queue: (runId: string) => Promise<SimRun>): Promise<SimRun | null> => {
        if (!parentId) return null;
        try {
            const run = await queue(parentId);
            setTick((value) => value + 1);
            return run;
        } catch (error) {
            toast.error(message(error));
            return null;
        }
    }, [parentId]);
    return { children, submit };
}

/** A run's field views, and `field` to queue another (the one shown follows the newest). */
export function useFieldRuns(projectId: string, parent: SimRun | null, active = true) {
    const { children, submit } = useChildRuns(projectId, parent, "field", active);
    const field = useCallback(async (fHz: number, drive: string) => {
        await submit((runId) => api.submitField(projectId, runId, fHz, drive));
    }, [projectId, submit]);
    return { fields: children, field };
}
