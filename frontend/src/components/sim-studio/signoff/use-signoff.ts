import { useServerState } from "@/lib/server-state";

import type { SimRun } from "../types";

import { readSignoff } from "./signoff-api";
import type { SignoffReport } from "./signoff-model";

/** The sign-off report of a setup's saved revision and its runs; the last one stays while the next one loads. */
export function useSignoff(projectId: string, setupId: string | null, revision: number | undefined, commit: string | undefined, runs: SimRun[], active: boolean): {
    report: SignoffReport | null;
    error: string | null;
    retry: () => void;
} {
    const progress = runs.flatMap((run) => (run.parent_run_id ? [] : [`${run.run_id}:${run.status}`])).join(" ");
    const read = useServerState(
        active && setupId && revision !== undefined ? ["sim-signoff", projectId, setupId, revision, commit ?? null, progress] : null,
        (signal) => readSignoff(projectId, setupId!, signal),
        { keepPrevious: true },
    );
    const report = read.data && read.data.setup_id === setupId ? read.data : null;
    return { report, error: read.error?.message ?? null, retry: () => void read.refresh() };
}
