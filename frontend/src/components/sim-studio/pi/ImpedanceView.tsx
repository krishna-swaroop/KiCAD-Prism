import { useCallback, useState } from "react";
import { Loader2, Play, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

import { EChart, baseOption, type ChartTheme } from "../dc-drop/results/echart";
import type { ImpedanceTarget, PiAcAnalysis, SimRun, SimSetup } from "../types";

import { FieldBoard } from "./field-board";
import { PartsPanel } from "./parts-panel";
import {
    formatDb, formatHz, formatOhm, latestRun, loadCurve, piAnalyses, targetCurve, type PiFinding, type PiResult,
} from "./pi-result";
import { RailList, railName, type RailRow } from "./rail-list";
import { useFieldRuns, usePiResults } from "./use-pi-run";

export type PiViewProps = {
    projectId: string;
    setupId: string;
    setup: SimSetup;
    runs: SimRun[];
    commit: string | undefined;
    canMutate: boolean;
    visible: boolean;
    /** Change the saved setup through the studio's save queue. */
    onSetup: (change: (setup: SimSetup) => SimSetup) => Promise<void>;
    /** Rebuild the impedance analyses from the power tree. */
    onRefresh: () => Promise<void>;
    onRun: (analysisId: string) => Promise<void>;
    running: boolean;
    /** The rail (its pi-ac analysis id) both views show; null is the first. */
    rail: string | null;
    onRail: (analysisId: string) => void;
};

type Curves = { parts: boolean; nominal: boolean; bare: boolean; target: boolean };

/** Rows of the rail list: each pi-ac analysis, its newest run and that run's result. */
export function useRailRows(projectId: string, setupId: string, setup: SimSetup, runs: SimRun[]): RailRow[] {
    const analyses = piAnalyses(setup);
    const latest = analyses.map((analysis) => latestRun(runs, setupId, analysis.id));
    const shown = latest.map((run) => (run?.status === "succeeded" ? run : runs.find((item) =>
        item.setup_id === setupId && item.analysis_id === run?.analysis_id && !item.parent_run_id && item.status === "succeeded") ?? null));
    const results = usePiResults(projectId, shown);
    return analyses.map((analysis, k) => ({ analysis, run: latest[k], result: shown[k] ? results[shown[k]!.run_id] ?? null : null }));
}

/** Each rail's impedance at its loads against their targets, the parts behind it, and the board at one frequency. */
export function ImpedanceView(props: PiViewProps) {
    const { projectId, setupId, setup, runs, commit, canMutate, visible, onRefresh, onRun, running, rail, onRail } = props;
    const rows = useRailRows(projectId, setupId, setup, runs);
    const row = rows.find((item) => item.analysis.id === rail) ?? rows[0] ?? null;
    const [loadId, setLoadId] = useState<string | null>(null);
    const load = row?.analysis.loads.find((item) => item.id === loadId) ?? row?.analysis.loads[0] ?? null;
    const [curves, setCurves] = useState<Curves>({ parts: true, nominal: true, bare: false, target: true });
    const [frequency, setFrequency] = useState<number | null>(null);
    const parent = row?.result ? runs.find((run) => run.run_id === shownRunId(row, runs)) ?? null : null;
    const { fields, field } = useFieldRuns(projectId, parent);
    const target = setup.targets?.find((item) => item.id === load?.target) ?? null;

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
            <RailList setup={setup} rows={rows} selected={row?.analysis.id ?? null} onSelect={(id) => { onRail(id); setLoadId(null); setFrequency(null); }} show="margin" />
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
                        <ImpedanceChart result={result} load={load.id} target={target} curves={curves} frequency={frequency}
                            findings={result.summary.findings.filter((item) => item.load === load.id)} onFrequency={setFrequency} />
                    ) : (
                        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                            {row?.run?.status === "failed" ? row.run.message ?? "Failed" : row?.run ? <Loader2 className="size-5 animate-spin" /> : "Not run"}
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
                <Tabs defaultValue="parts" className="flex min-h-0 flex-1 flex-col">
                    <StudioTabsList className="m-2">
                        <StudioTabsTrigger value="parts">Parts</StudioTabsTrigger>
                        <StudioTabsTrigger value="findings">Findings{result ? ` ${result.summary.findings.length}` : ""}</StudioTabsTrigger>
                        <StudioTabsTrigger value="target">Target</StudioTabsTrigger>
                    </StudioTabsList>
                    <TabsContent value="parts" className="min-h-0 flex-1 overflow-y-auto px-2">
                        {row && <PartsPanel projectId={projectId} setupId={setupId} setup={setup} analysisId={row.analysis.id}
                            load={load?.id ?? null} result={result} canEdit={canMutate} onSetup={props.onSetup} />}
                    </TabsContent>
                    <TabsContent value="findings" className="min-h-0 flex-1 overflow-y-auto px-2">
                        {result ? <FindingList findings={result.summary.findings} onFrequency={setFrequency} /> : null}
                    </TabsContent>
                    <TabsContent value="target" className="px-3">
                        {row && load && <TargetEditor key={`${row.analysis.id}:${load.id}`} analysis={row.analysis} loadId={load.id} target={target}
                            canEdit={canMutate} onSetup={props.onSetup} />}
                    </TabsContent>
                </Tabs>
            </aside>
        </div>
    );
}

/** The run whose result a rail row shows. */
function shownRunId(row: RailRow, runs: SimRun[]): string | null {
    if (row.run?.status === "succeeded") return row.run.run_id;
    return runs.find((run) => run.analysis_id === row.analysis.id && !run.parent_run_id && run.status === "succeeded")?.run_id ?? null;
}

function ImpedanceChart({ result, load, target, curves, frequency, findings, onFrequency }: {
    result: PiResult;
    load: string;
    target: ImpedanceTarget | null;
    curves: Curves;
    frequency: number | null;
    findings: PiFinding[];
    onFrequency: (hz: number) => void;
}) {
    const option = useCallback((theme: ChartTheme) => {
        const base = baseOption(theme);
        const series: object[] = [];
        const line = (name: string, kind: "" | "bare" | "nominal", color: string, dashed = false) => {
            const curve = loadCurve(result, load, kind);
            if (!curve) return;
            series.push({ name, type: "line", showSymbol: false, symbolSize: 6, lineStyle: { width: 2, color, type: dashed ? "dashed" : "solid" },
                itemStyle: { color }, data: curve.f.map((f, k) => [f, curve.z[k]]) });
        };
        if (curves.bare) line("Bare board", "bare", theme.warning, true);
        if (curves.nominal) line("Without derating", "nominal", theme.success);
        if (curves.parts) line("With parts", "", theme.primary);
        const withParts = loadCurve(result, load);
        if (curves.target && target && withParts) {
            const limit = targetCurve(target, withParts.f);
            series.push({ name: "Target", type: "line", showSymbol: false, lineStyle: { width: 1.5, color: theme.destructive, type: "dashed" },
                itemStyle: { color: theme.destructive }, data: withParts.f.map((f, k) => [f, limit[k] ?? "-"]) });
        }
        const pins = findings.filter((item) => item.at_hz && item.value_ohm);
        if (pins.length && series.length) {
            (series[series.length - 1] as { markPoint?: object }).markPoint = {
                symbol: "pin", symbolSize: 26,
                data: pins.map((item, k) => ({ name: item.kind, coord: [item.at_hz, item.value_ohm], value: k + 1,
                    itemStyle: { color: item.severity === "fail" ? theme.destructive : theme.warning } })),
            };
        }
        if (frequency !== null && series.length) {
            (series[0] as { markLine?: object }).markLine = { symbol: "none", silent: true,
                label: { formatter: formatHz(frequency), position: "insideEndTop", color: theme.muted },
                lineStyle: { color: theme.muted }, data: [{ xAxis: frequency }] };
        }
        return {
            ...base,
            grid: { left: 64, right: 24, top: 16, bottom: 40 },
            legend: { show: false },
            tooltip: { ...(base.tooltip as object), trigger: "axis",
                valueFormatter: (value: unknown) => (typeof value === "number" ? formatOhm(value) : "") },
            xAxis: { ...(base.xAxis as object), type: "log", name: "Hz", axisLabel: { color: theme.muted, fontSize: 11, formatter: (v: number) => formatHz(v) } },
            yAxis: { ...(base.yAxis as object), type: "log", axisLabel: { color: theme.muted, fontSize: 11, formatter: (v: number) => formatOhm(v) } },
            series,
        };
    }, [curves, findings, frequency, load, result, target]);
    return <EChart option={option} onPlotClick={([hz]) => onFrequency(hz)} onClick={(params) => {
        const point = params.data as [number, number] | { coord?: [number, number] } | undefined;
        const hz = Array.isArray(point) ? point[0] : point?.coord?.[0];
        if (typeof hz === "number") onFrequency(hz);
    }} />;
}

function FindingList({ findings, onFrequency }: { findings: PiFinding[]; onFrequency: (hz: number) => void }) {
    return (
        <ol className="space-y-1 text-xs">
            {findings.map((item, k) => (
                <li key={`${item.kind}:${item.at_hz}:${item.objects.join(",")}`}>
                    <button type="button" className="flex w-full gap-2 rounded px-2 py-1.5 text-left hover:bg-muted" disabled={!item.at_hz}
                        onClick={() => item.at_hz && onFrequency(item.at_hz)}>
                        <span className={cn("tabular-nums", item.severity === "fail" ? "text-destructive" : "text-warning")}>{k + 1}</span>
                        <span className="min-w-0 flex-1">
                            <span className="font-medium">{item.kind.replace(/_/g, " ")}</span>{" "}
                            <span className="font-mono text-muted-foreground">{item.objects.join(", ")}</span>
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                            {item.at_hz ? formatHz(item.at_hz) : ""}{item.margin_db !== undefined ? ` · ${formatDb(item.margin_db)}` : ""}
                        </span>
                    </button>
                </li>
            ))}
        </ol>
    );
}

/** A flat target for one load: impedance and, optionally, the band's top. */
function TargetEditor({ analysis, loadId, target, canEdit, onSetup }: {
    analysis: PiAcAnalysis;
    loadId: string;
    target: ImpedanceTarget | null;
    canEdit: boolean;
    onSetup: PiViewProps["onSetup"];
}) {
    const flat = target?.kind === "flat" ? target : null;
    const [milliohm, setMilliohm] = useState(flat ? String(flat.z_ohm * 1e3) : "");
    const [topMhz, setTopMhz] = useState(flat?.band ? String(flat.band.f_max_hz / 1e6) : "");
    const [fromMhz, setFromMhz] = useState(flat?.band ? String(flat.band.f_min_hz / 1e6) : "");
    const save = () => onSetup((setup) => {
        const z = Number(milliohm) / 1e3;
        const sweep = analysis.settings ?? {};
        const top = topMhz ? Number(topMhz) * 1e6 : ((sweep.f_max_hz as number | undefined) ?? 2e9);
        const from = fromMhz ? Number(fromMhz) * 1e6 : ((sweep.f_min_hz as number | undefined) ?? 3e4);
        const id = target?.id ?? `${loadId}-z`.slice(0, 80);
        const next: ImpedanceTarget = { id, port: loadId, kind: "flat", z_ohm: z,
            ...(topMhz || fromMhz ? { band: { f_min_hz: from, f_max_hz: top } } : {}) };
        return {
            ...setup,
            targets: [...(setup.targets ?? []).filter((item) => item.id !== id), next],
            analyses: setup.analyses.map((item) => item.kind !== "pi-ac" || item.id !== analysis.id ? item : {
                ...item, loads: item.loads.map((entry) => (entry.id === loadId ? { ...entry, target: id } : entry)),
            }),
        };
    });
    const valid = Number(milliohm) > 0 && (!topMhz || Number(topMhz) > 0) && (!fromMhz || Number(fromMhz) > 0)
        && (!topMhz || !fromMhz || Number(fromMhz) < Number(topMhz));
    return (
        <form className="space-y-3 text-xs" onSubmit={(event) => { event.preventDefault(); if (valid) void save(); }}>
            <Label className="flex items-center justify-between gap-2 font-normal">
                Impedance, mΩ
                <Input className="h-7 w-24 text-right text-xs" inputMode="decimal" value={milliohm} disabled={!canEdit}
                    onChange={(event) => setMilliohm(event.target.value)} />
            </Label>
            <Label className="flex items-center justify-between gap-2 font-normal">
                From, MHz
                <Input className="h-7 w-24 text-right text-xs" inputMode="decimal" value={fromMhz} disabled={!canEdit}
                    placeholder="all" onChange={(event) => setFromMhz(event.target.value)} />
            </Label>
            <Label className="flex items-center justify-between gap-2 font-normal">
                Up to, MHz
                <Input className="h-7 w-24 text-right text-xs" inputMode="decimal" value={topMhz} disabled={!canEdit}
                    placeholder="all" onChange={(event) => setTopMhz(event.target.value)} />
            </Label>
            <Button type="submit" size="xs" disabled={!canEdit || !valid}>Save</Button>
        </form>
    );
}
