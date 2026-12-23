import { Loader2 } from "lucide-react";

import { NavList } from "../suite/nav-list";
import type { AnalysisRow } from "../suite/use-analysis";
import type { PiAcAnalysis, SimRun, SimSetup } from "../types";

import { formatDb, railVerdict, type PiResult } from "./pi-result";

export type RailRow = AnalysisRow<PiAcAnalysis, PiResult>;

/** A pi-ac analysis's rail as the tree names it (its net), else its id. */
export function railName(setup: SimSetup, analysis: PiAcAnalysis): string {
    const rail = setup.rails.find((item) => item.id === analysis.rails[0]);
    return rail ? rail.net.split(":").slice(1).join(":") : analysis.rails[0];
}

/** "3.3 V · 2 loads" under a rail's name. */
export function railDetail(setup: SimSetup, analysis: PiAcAnalysis): string {
    const rail = setup.rails.find((item) => item.id === analysis.rails[0]);
    return `${rail ? `${rail.voltage_v} V · ` : ""}${analysis.loads.length} load${analysis.loads.length === 1 ? "" : "s"}`;
}

/** The state of a rail whose run has no result to show, or null. */
export function runState(run: SimRun | null) {
    if (run?.status === "queued" || run?.status === "running") return <Loader2 className="size-3 animate-spin text-muted-foreground" aria-label={run.status} />;
    return run?.status === "failed" ? <span className="text-destructive">failed</span> : null;
}

/** The rails with an impedance analysis: name, voltage, loads, and the last run's worst margin or modes. */
export function RailList({ setup, rows, selected, onSelect, show }: {
    setup: SimSetup;
    rows: RailRow[];
    selected: string | null;
    onSelect: (analysisId: string) => void;
    show: "margin" | "modes";
}) {
    const answer = (result: PiResult | null) => {
        if (!result) return null;
        if (show === "modes") {
            const modes = result.summary.modes.length;
            return <span className={modes ? "text-warning" : "text-success"}>{modes ? `${modes} modes` : "ok"}</span>;
        }
        const verdict = railVerdict(result.summary);
        return verdict && <span className={verdict.fail ? "text-destructive" : "text-success"}>{formatDb(verdict.margin)}</span>;
    };
    return (
        <NavList label="Rails" selected={selected} onSelect={onSelect} items={rows.map(({ analysis, run, result }) => ({
            id: analysis.id,
            title: railName(setup, analysis),
            detail: railDetail(setup, analysis),
            state: runState(run) ?? answer(result),
        }))} />
    );
}
