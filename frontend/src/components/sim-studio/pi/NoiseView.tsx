import { useState } from "react";
import { Loader2, Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { SimRun } from "../types";

import { FieldBoard } from "./field-board";
import { formatHz, formatOhm, type PiMode } from "./pi-result";
import { railName, RailList } from "./rail-list";
import { useRailRows, type PiViewProps } from "./ImpedanceView";
import { useFieldRuns } from "./use-pi-run";

/** Each rail's plane modes (resonances of the bare board) and the transfer impedance between its loads. */
export function NoiseView(props: PiViewProps) {
    const { projectId, setupId, setup, runs, commit, canMutate, visible, onRun, running } = props;
    const rows = useRailRows(projectId, setupId, setup, runs);
    const [picked, setPicked] = useState<string | null>(null);
    const row = rows.find((item) => item.analysis.id === picked) ?? rows[0] ?? null;
    const parent: SimRun | null = row?.run?.status === "succeeded"
        ? row.run
        : runs.find((run) => run.analysis_id === row?.analysis.id && !run.parent_run_id && run.status === "succeeded") ?? null;
    const { fields, field } = useFieldRuns(projectId, parent);
    const result = row?.result ?? null;
    const shown = fields[0] ?? null;
    const shownField = shown?.variant && "field" in shown.variant ? shown.variant.field : null;

    if (!rows.length) return <div className="flex-1" />;
    return (
        <div className="flex min-h-0 flex-1">
            <RailList setup={setup} rows={rows} selected={row?.analysis.id ?? null} onSelect={setPicked} show="modes" />
            <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex h-10 shrink-0 items-center gap-3 border-b px-3 text-xs">
                    <span className="font-semibold">{row ? railName(setup, row.analysis) : ""}</span>
                    <span className="ml-auto" />
                    <Button size="xs" disabled={!canMutate || running || !row} onClick={() => row && void onRun(row.analysis.id)}>
                        {running || (row?.run && (row.run.status === "queued" || row.run.status === "running"))
                            ? <Loader2 className="size-3 animate-spin" aria-hidden /> : <Play className="size-3" aria-hidden />}
                        Run
                    </Button>
                </div>
                <div className="flex shrink-0 gap-2 overflow-x-auto border-b p-2">
                    {result?.summary.modes.map((mode) => (
                        <ModeCard key={`${mode.f_hz}:${mode.port}`} mode={mode}
                            active={!!shownField && Math.abs(shownField.f_hz - mode.f_hz) < 1e-6 * mode.f_hz && shownField.drive === mode.port}
                            onOpen={() => void field(mode.f_hz, mode.port)} />
                    ))}
                    {result && !result.summary.modes.length && <span className="px-2 py-3 text-xs text-muted-foreground">No modes</span>}
                </div>
                <div className="min-h-0 flex-1">
                    <FieldBoard projectId={projectId} commit={parent?.commit ?? commit} run={shown} canMutate={canMutate} visible={visible} />
                </div>
            </div>
            <aside className="w-80 shrink-0 overflow-y-auto border-l p-2">
                <table className="w-full text-xs">
                    <thead className="text-muted-foreground">
                        <tr><th className="py-1 text-left font-normal">Between</th><th className="text-left font-normal">and</th>
                            <th className="text-right font-normal">Peak</th><th className="text-right font-normal">At</th></tr>
                    </thead>
                    <tbody>
                        {result?.summary.couplings.map((item) => (
                            <tr key={`${item.a}:${item.b}`} className="border-t">
                                <td className="py-1 font-mono">{item.a}</td>
                                <td className="font-mono">{item.b}</td>
                                <td className="text-right tabular-nums">{formatOhm(item.z_ohm)}</td>
                                <td className="text-right tabular-nums text-muted-foreground">{formatHz(item.f_hz)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </aside>
        </div>
    );
}

function ModeCard({ mode, active, onOpen }: { mode: PiMode; active: boolean; onOpen: () => void }) {
    return (
        <button type="button" onClick={onOpen} title={`Plane voltage at ${formatHz(mode.f_hz)}, 1 A into ${mode.port}`}
            className={cn("min-w-36 shrink-0 rounded-md border px-3 py-2 text-left text-xs hover:border-primary/50", active && "border-primary bg-primary/5")}>
            <div className="font-semibold tabular-nums">{formatHz(mode.f_hz)} {mode.q !== undefined && <span className="font-normal text-muted-foreground">Q {mode.q.toFixed(0)}</span>}</div>
            <div className="text-muted-foreground">{formatOhm(mode.z_ohm)} at <span className="font-mono">{mode.port}</span></div>
            {mode.antinodes.length ? <div className="truncate font-mono text-muted-foreground">{mode.antinodes.join(", ")}</div> : null}
        </button>
    );
}
