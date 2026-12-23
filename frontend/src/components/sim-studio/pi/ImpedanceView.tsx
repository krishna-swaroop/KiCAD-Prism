import { useState } from "react";
import { Loader2, Play, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs, TabsContent } from "@/components/ui/tabs";

import { SERIES } from "../suite/chart-parts";
import { FindingList, RunNotes } from "../suite/finding-list";
import { factsBehind, gapsFor, loadNodes } from "../suite/gaps";
import { ImpedanceChart, type ImpedanceSeries } from "../suite/impedance-chart";
import { describePi } from "../suite/quantities";
import { useAnalysisRows } from "../suite/use-analysis";
import { MissingLinks, VerdictBadge } from "../suite/verdict";
import type { ImpedanceTarget, MissingFact, PiAcAnalysis, SetupReadiness, SimRun, SimSetup } from "../types";

import { FieldBoard } from "./field-board";
import { PartsPanel } from "./parts-panel";
import {
    formatHz, formatOhm, loadCurve, loadTarget, piAnalyses, runTarget, type PiResult,
} from "./pi-result";
import { RailList, railName, type RailRow } from "./rail-list";
import { useFieldRuns } from "./use-pi-run";

export type PiViewProps = {
    projectId: string;
    setupId: string;
    setup: SimSetup;
    runs: SimRun[];
    commit: string | undefined;
    canMutate: boolean;
    visible: boolean;
    /** Rebuild the impedance analyses from the power tree. */
    onRefresh: () => Promise<void>;
    onRun: (analysisId: string) => Promise<void>;
    running: boolean;
    /** Open an element of the power tree (`rail:3v3`), where every fact is set. */
    onElement: (node: string) => void;
    /** The rail (its pi-ac analysis id) both views show; null is the first. */
    rail: string | null;
    onRail: (analysisId: string) => void;
    /** The frequency picked on the chart; other views open this one at theirs. */
    frequency: number | null;
    onFrequency: (hz: number | null) => void;
    report: SetupReadiness | null;
    onFact: (fact: MissingFact) => void;
};

type Curves = { parts: boolean; nominal: boolean; bare: boolean; target: boolean };

/** Rows of the rail list: each pi-ac analysis, its newest run and that run's result. */
export function useRailRows(projectId: string, setupId: string, setup: SimSetup, runs: SimRun[]): RailRow[] {
    return useAnalysisRows<PiAcAnalysis, PiResult>(projectId, setupId, piAnalyses(setup), runs);
}

/** Each rail's impedance at its loads against their targets, the parts behind it, and the board at one frequency. */
export function ImpedanceView(props: PiViewProps) {
    const { projectId, setupId, setup, runs, commit, canMutate, visible, onRefresh, onRun, running, onElement, rail, onRail, frequency, onFrequency: setFrequency, report, onFact } = props;
    const rows = useRailRows(projectId, setupId, setup, runs);
    const row = rows.find((item) => item.analysis.id === rail) ?? rows[0] ?? null;
    const [loadId, setLoadId] = useState<string | null>(null);
    const load = row?.analysis.loads.find((item) => item.id === loadId) ?? row?.analysis.loads[0] ?? null;
    const [curves, setCurves] = useState<Curves>({ parts: true, nominal: true, bare: false, target: true });
    const parent = row?.result ? row.shown : null;
    const { fields, field } = useFieldRuns(projectId, parent, visible);
    const judged = row?.result?.summary.loads.find((item) => item.id === load?.id);
    // what the run was judged against, else what the tree gives now
    const target = row && load ? runTarget(judged) ?? loadTarget(setup, row.analysis, load.id) : null;

    if (!rows.length) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <Button disabled={!canMutate} onClick={() => void onRefresh()}><RefreshCw className="mr-1.5 size-4" aria-hidden /> Impedance checks from the tree</Button>
            </div>
        );
    }
    const result = row?.result ?? null;
    // the board's frequency before any field: the one picked, else the load's worst finding
    const worst = result && load ? result.summary.findings
        .filter((item) => item.load === load.id && item.at_hz !== undefined)
        .sort((a, b) => (a.margin_db ?? 0) - (b.margin_db ?? 0))[0] ?? null : null;
    const boardHz = frequency ?? worst?.at_hz ?? null;
    return (
        <div className="flex min-h-0 flex-1">
            <RailList setup={setup} rows={rows} selected={row?.analysis.id ?? null} onSelect={(id) => { onRail(id); setLoadId(null); }} show="margin" />
            <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex min-h-10 shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b px-3 py-1 text-xs">
                    <span className="font-semibold">{row ? railName(setup, row.analysis) : ""}</span>
                    {row && row.analysis.loads.length > 1 && (
                        <Select value={load?.id ?? ""} onValueChange={setLoadId}>
                            <SelectTrigger size="sm" aria-label="Load" className="h-7 min-w-20 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {row.analysis.loads.map((item) => <SelectItem key={item.id} value={item.id} className="text-xs">{item.part}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    )}
                    {row?.analysis.loads.length === 1 && <span className="font-mono">{load?.part}</span>}
                    {([["parts", "With parts"], ["nominal", "Without derating"], ["bare", "Bare board"], ["target", "Target"]] as const).map(([key, label]) => (
                        <Label key={key} className="flex items-center gap-1.5 text-xs font-normal">
                            <Checkbox checked={curves[key]} onCheckedChange={(value) => setCurves((current) => ({ ...current, [key]: value === true }))} />
                            {label}
                        </Label>
                    ))}
                    {judged && <VerdictBadge verdict={judged.verdict ?? "unjudged"} />}
                    {judged && row && !judged.verdict?.match(/pass|fail/) && <MissingLinks onFact={onFact} facts={gapsFor(report, "impedance", loadNodes(setup, judged))} />}
                    <span className="ml-auto" />
                    <Button variant="ghost" size="icon" className="size-7" disabled={!canMutate} onClick={() => void onRefresh()}
                        title="Impedance checks from the tree" aria-label="Impedance checks from the tree">
                        <RefreshCw className="size-3.5" aria-hidden />
                    </Button>
                    {frequency !== null && load && parent && (
                        <Button variant="outline" size="xs" onClick={() => void field(frequency, load.part)} title="Plane voltage at this frequency, 1 A into the load">
                            Board at {formatHz(frequency)}
                        </Button>
                    )}
                    <Button size="xs" disabled={!canMutate || running || !row} onClick={() => row && void onRun(row.analysis.id)}>
                        {running || (row?.run && (row.run.status === "queued" || row.run.status === "running"))
                            ? <Loader2 className="size-3 animate-spin" aria-hidden /> : <Play className="size-3" aria-hidden />}
                        Run
                    </Button>
                </div>
                <div className="min-h-0 flex-[3]">
                    {result && load ? (
                        <ImpedanceChart series={curvesOf(result, load.id, curves)} target={curves.target ? target : null} frequency={frequency}
                            pins={result.summary.findings.flatMap((item) => (item.load === load.id && item.at_hz && item.value_ohm
                                ? [{ hz: item.at_hz, ohm: item.value_ohm, tone: item.severity === "fail" ? "fail" as const : "warn" as const, label: describePi(item).text }] : []))}
                            onFrequency={setFrequency} />
                    ) : (
                        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                            {row?.run?.status === "failed" ? row.run.message ?? "Failed" : row?.run && row.run.status !== "cancelled" ? <Loader2 className="size-5 animate-spin" /> : "Not run"}
                        </div>
                    )}
                </div>
                <div className="min-h-0 flex-[2] border-t">
                    <FieldBoard projectId={projectId} commit={parent?.commit ?? commit} run={fields[0] ?? null} net={row ? railName(setup, row.analysis) : undefined} canMutate={canMutate} visible={visible}
                        empty={boardHz !== null && load && parent && (
                            <Button variant="outline" size="sm" onClick={() => void field(boardHz, load.part)} title="Plane voltage at this frequency, 1 A into the load">
                                Board at {formatHz(boardHz)}
                            </Button>
                        )} />
                </div>
            </div>
            <aside className="flex w-80 shrink-0 flex-col border-l">
                <Tabs defaultValue="findings" className="flex min-h-0 flex-1 flex-col">
                    <StudioTabsList className="m-2">
                        <StudioTabsTrigger value="findings">Findings{result ? ` ${result.summary.findings.length}` : ""}</StudioTabsTrigger>
                        <StudioTabsTrigger value="parts">Parts</StudioTabsTrigger>
                        <StudioTabsTrigger value="target">Target</StudioTabsTrigger>
                    </StudioTabsList>
                    <TabsContent value="parts" className="min-h-0 flex-1 overflow-y-auto px-2">
                        {row && <PartsPanel projectId={projectId} setupId={setupId} setup={setup} analysisId={row.analysis.id}
                            load={load?.id ?? null} result={result} onEdit={() => onElement(`rail:${row.analysis.rails[0]}`)} />}
                    </TabsContent>
                    <TabsContent value="findings" className="min-h-0 flex-1 space-y-4 overflow-y-auto px-2 pb-2">
                        {result ? (
                            <FindingList findings={result.summary.findings.map(describePi)} onFrequency={setFrequency} onFact={onFact}
                                factsOf={(finding) => factsBehind(report, "impedance", finding)} />
                        ) : null}
                        <RunNotes warnings={result?.warnings} />
                    </TabsContent>
                    <TabsContent value="target" className="px-3">
                        {load && <TargetSummary target={target} own={!!load.target} onEdit={() => onElement(`load:${load.id}`)}
                            canEdit={setup.loads.some((item) => item.id === load.id)} />}
                    </TabsContent>
                </Tabs>
            </aside>
        </div>
    );
}

/** The load's curves that are switched on and that the run wrote. */
function curvesOf(result: PiResult, load: string, shown: Curves): ImpedanceSeries[] {
    const all: [keyof Curves, "" | "nominal" | "bare", Omit<ImpedanceSeries, "curve">][] = [
        ["parts", "", { key: "parts", name: "With parts", color: SERIES.board }],
        ["nominal", "nominal", { key: "nominal", name: "Without derating", color: SERIES.other }],
        ["bare", "bare", { key: "bare", name: "Bare board", color: SERIES.quiet, dash: "2 3" }],
    ];
    return all.flatMap(([key, kind, look]) => {
        const curve = shown[key] ? loadCurve(result, load, kind) : null;
        return curve ? [{ ...look, curve }] : [];
    });
}

/** The limit a load is judged against, and where it is set. */
function TargetSummary({ target, own, canEdit, onEdit }: {
    target: ImpedanceTarget | null;
    /** The load has a target of its own; otherwise it follows from the tree. */
    own: boolean;
    canEdit: boolean;
    onEdit: () => void;
}) {
    const flat = target?.kind === "flat" ? target : null;
    const rows = flat ? [["Impedance", formatOhm(flat.z_ohm)], ...(flat.band ? [["Up to", formatHz(flat.band.f_max_hz)]] : [])] : [];
    return (
        <div className="space-y-2 text-xs">
            {target ? (
                <dl className="space-y-1">
                    {rows.map(([label, value]) => (
                        <div key={label} className="flex justify-between"><dt className="text-muted-foreground">{label}</dt><dd className="tabular-nums">{value}</dd></div>
                    ))}
                    <div className="flex justify-between"><dt className="text-muted-foreground">From</dt>
                        <dd>{own ? (flat ? "The load's own target" : "The load's own mask") : "Ripple limit and current step"}</dd></div>
                </dl>
            ) : <p className="text-muted-foreground">No target yet</p>}
            {canEdit && <Button variant="outline" size="xs" onClick={onEdit}>Edit on the tree</Button>}
        </div>
    );
}
