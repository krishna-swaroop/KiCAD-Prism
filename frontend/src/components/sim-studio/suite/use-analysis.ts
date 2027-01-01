import { latestRun } from "../pi/pi-result";
import { usePiResults } from "../pi/use-pi-run";
import type { SimRun } from "../types";

/** An analysis, its newest run, and the newest run that has a result with that result. */
export interface AnalysisRow<A, R> {
    analysis: A;
    run: SimRun | null;
    shown: SimRun | null;
    result: R | null;
}

const succeeded = (runs: SimRun[], setupId: string, analysisId: string) => runs.find((run) =>
    run.setup_id === setupId && run.analysis_id === analysisId && !run.parent_run_id && run.status === "succeeded") ?? null;

/** One row per analysis. A run in progress or failed keeps the last result on screen. */
export function useAnalysisRows<A extends { id: string }, R>(projectId: string, setupId: string, analyses: A[], runs: SimRun[]): AnalysisRow<A, R>[] {
    const shown = analyses.map((analysis) => succeeded(runs, setupId, analysis.id));
    const results = usePiResults<R>(projectId, shown);
    return analyses.map((analysis, k) => ({
        analysis,
        run: latestRun(runs, setupId, analysis.id),
        shown: shown[k],
        result: shown[k] ? results[shown[k].run_id] ?? null : null,
    }));
}

export const isBusy = (run: SimRun | null | undefined) => run?.status === "queued" || run?.status === "running";
