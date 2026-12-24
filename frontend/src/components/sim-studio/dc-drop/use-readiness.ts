import { useServerState } from "@/lib/server-state";

import * as api from "../api";
import type { SetupReadiness } from "../types";

/** The readiness of a setup's saved revision on its board's `commit`; the last report stays while the next one loads. */
export function useReadiness(projectId: string, setupId: string | null, revision: number | undefined, commit: string | undefined, active: boolean): {
    report: SetupReadiness | null;
    error: string | null;
    retry: () => void;
} {
    const read = useServerState(
        active && setupId && revision !== undefined ? ["sim-readiness", projectId, setupId, revision, commit ?? null] : null,
        (signal) => api.readReadiness(projectId, setupId!, signal),
        { keepPrevious: true },
    );
    const report = read.data && read.data.setup_id === setupId ? read.data : null;
    return { report, error: read.error?.message ?? null, retry: () => void read.refresh() };
}
