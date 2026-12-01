import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

import type { PiAcAnalysis, SimRun, SimSetup } from "../types";

import { formatDb, railVerdict, type PiResult } from "./pi-result";

export interface RailRow {
    analysis: PiAcAnalysis;
    run: SimRun | null;
    result: PiResult | null;
}

/** A pi-ac analysis's rail as the tree names it (its net), else its id. */
export function railName(setup: SimSetup, analysis: PiAcAnalysis): string {
    const rail = setup.rails.find((item) => item.id === analysis.rails[0]);
    return rail ? rail.net.split(":").slice(1).join(":") : analysis.rails[0];
}

/** The rails with an impedance analysis: name, voltage, loads, and the last run's worst margin or modes. */
export function RailList({ setup, rows, selected, onSelect, show }: {
    setup: SimSetup;
    rows: RailRow[];
    selected: string | null;
    onSelect: (analysisId: string) => void;
    show: "margin" | "modes";
}) {
    return (
        <nav aria-label="Rails" className="flex w-52 shrink-0 flex-col gap-1 overflow-y-auto border-r p-2">
            {rows.map(({ analysis, run, result }) => {
                const rail = setup.rails.find((item) => item.id === analysis.rails[0]);
                const verdict = result ? railVerdict(result.summary) : null;
                const modes = result?.summary.modes.length ?? 0;
                return (
                    <button key={analysis.id} type="button" onClick={() => onSelect(analysis.id)} aria-current={selected === analysis.id}
                        className={cn("rounded-md border px-2.5 py-2 text-left text-xs hover:border-primary/50",
                            selected === analysis.id ? "border-primary bg-primary/5" : "border-transparent")}>
                        <div className="flex items-center gap-2">
                            <span className="truncate font-semibold">{railName(setup, analysis)}</span>
                            <span className="ml-auto shrink-0 tabular-nums">
                                {run && (run.status === "queued" || run.status === "running")
                                    ? <Loader2 className="size-3 animate-spin text-muted-foreground" aria-label={run.status} />
                                    : show === "margin" && verdict
                                        ? <span className={verdict.fail ? "text-destructive" : "text-success"}>{formatDb(verdict.margin)}</span>
                                        : show === "modes" && result
                                            ? <span className={modes ? "text-warning" : "text-success"}>{modes ? `${modes} modes` : "ok"}</span>
                                            : run?.status === "failed" ? <span className="text-destructive">failed</span> : null}
                            </span>
                        </div>
                        <div className="text-muted-foreground">
                            {rail ? `${rail.voltage_v} V · ` : ""}{analysis.loads.length} load{analysis.loads.length === 1 ? "" : "s"}
                        </div>
                    </button>
                );
            })}
        </nav>
    );
}
