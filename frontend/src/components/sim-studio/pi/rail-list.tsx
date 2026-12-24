import { Loader2 } from "lucide-react";

import type { PiAcAnalysis, SimRun, SimSetup } from "../types";

/** A pi-ac analysis's rail as the tree names it (its net), else its id. */
export function railName(setup: SimSetup, analysis: PiAcAnalysis): string {
    const rail = setup.rails.find((item) => item.id === analysis.rails[0]);
    return rail ? rail.net.split(":").slice(1).join(":") : analysis.rails[0];
}

/** "3.3 V", after a rail's name. */
export function railVolts(setup: SimSetup, analysis: PiAcAnalysis): string {
    const rail = setup.rails.find((item) => item.id === analysis.rails[0]);
    return rail ? `${rail.voltage_v} V` : "";
}

/** The state of a rail whose run has no result to show, or null. */
export function runState(run: SimRun | null) {
    if (run?.status === "queued" || run?.status === "running") return <Loader2 className="size-3 animate-spin text-muted-foreground" aria-label={run.status} />;
    return run?.status === "failed" ? <span className="text-destructive">failed</span> : null;
}

/** A margin against a target, dB: how far below it, or in red how far over. */
export function MarginDb({ db, aimed }: { db: number | undefined; /** The load has a target, only not one that can be judged. */ aimed?: boolean }) {
    if (db === undefined) return <span className="text-muted-foreground">{aimed ? "Not judged" : "No target"}</span>;
    const size = `${Math.abs(db).toFixed(1)} dB`;
    return db < 0 ? <span className="font-medium text-destructive">{size} over</span> : <span>{size}</span>;
}
