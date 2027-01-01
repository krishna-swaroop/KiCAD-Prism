import type { ReactNode } from "react";
import { CircleAlert, Loader2, Play } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { MissingFact, SetupReadiness, SimRun, SimSetup } from "../types";

import { isBusy } from "./use-analysis";
import { MissingLinks } from "./verdict";

/** What every view of the suite is given by the studio. */
export interface SuiteViewProps {
    projectId: string;
    setupId: string;
    setup: SimSetup;
    /** By run, what changed since; only runs whose answer that puts in doubt. */
    outdated: ReadonlyMap<string, string[]>;
    runs: SimRun[];
    commit: string | undefined;
    canMutate: boolean;
    visible: boolean;
    report: SetupReadiness | null;
    onFact: (fact: MissingFact) => void;
    onSetup: (change: (setup: SimSetup) => SimSetup) => void;
    /** Rebuild the analyses from the power tree. */
    onRefresh: () => Promise<void>;
    onRun: (analysisId: string) => Promise<void>;
    running: boolean;
    /** The rail (its pi-ac analysis id) the rail views share; null is the first. */
    rail: string | null;
    onRail: (analysisId: string) => void;
    /** Open the Impedance tab at a frequency of a rail. */
    onImpedance: (analysisId: string, hz: number) => void;
}

/** A view's bar: what is shown, its controls, what has changed since when that matters, and Run. */
export function RunBar({ title, children, shown, outdated, busy, canRun, onRun }: {
    title: ReactNode;
    children?: ReactNode;
    shown: SimRun | null;
    outdated: SuiteViewProps["outdated"];
    busy: boolean;
    canRun: boolean;
    onRun: () => void;
}) {
    const changed = shown && outdated.get(shown.run_id);
    return (
        <div className="flex min-h-10 shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b px-3 py-1 text-xs">
            <span className="font-semibold">{title}</span>
            {children}
            <span className="ml-auto" />
            {changed && <span className="text-warning" title={changed.length ? `Changed since: ${changed.join(", ")}` : undefined}>Out of date</span>}
            <Button size="xs" disabled={!canRun || busy} onClick={onRun}>
                {busy ? <Loader2 className="size-3 animate-spin" aria-hidden /> : <Play className="size-3" aria-hidden />} Run
            </Button>
        </div>
    );
}

/** In place of a result: the run under way, why it failed, or what the tree lacks to run it. */
export function NoRunYet({ run, facts, reason, onFact }: {
    run: SimRun | null;
    facts: MissingFact[];
    reason?: string | null;
    onFact: (fact: MissingFact) => void;
}) {
    return (
        <div className="flex h-full min-h-0 flex-1 items-center justify-center p-6">
            {isBusy(run) ? <Loader2 className="size-5 animate-spin text-muted-foreground" aria-label={run!.status} /> : (
                <div className="flex w-full max-w-md flex-col gap-3 text-sm">
                    {run?.status === "failed" && <RunFailure run={run} />}
                    {facts.length > 0 ? (
                        <div className="space-y-2 rounded-lg border p-3 text-xs">
                            <p className="font-medium">Missing on the power tree</p>
                            <MissingLinks facts={facts} onFact={onFact} />
                        </div>
                    ) : run?.status !== "failed" && <p className="text-center text-muted-foreground">{reason ?? (run?.status === "succeeded" ? <Loader2 className="mx-auto size-5 animate-spin" /> : "Not run")}</p>}
                </div>
            )}
        </div>
    );
}

export function RunFailure({ run }: { run: SimRun }) {
    return (
        <Alert variant="destructive">
            <CircleAlert aria-hidden />
            <AlertTitle>Run failed (rev {run.setup_revision})</AlertTitle>
            <AlertDescription className="break-words">{run.message ?? "No reason recorded"}</AlertDescription>
        </Alert>
    );
}
