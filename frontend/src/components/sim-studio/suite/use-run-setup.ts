import { useServerState } from "@/lib/server-state";

import * as api from "../api";
import type { SimRun, SimSetup } from "../types";

/** The setup a run froze: what its limits and parts were, whatever the saved setup says now. */
export function useRunSetup(projectId: string, run: SimRun | null): SimSetup | null {
    const read = useServerState(run ? ["sim-run-setup", projectId, run.run_id] : null, () => api.readRunSetup(projectId, run!.run_id));
    return read.data ?? null;
}
