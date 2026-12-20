import { useMemo, useState } from "react";
import { Loader2, Play, RefreshCw } from "lucide-react";
import {
    CartesianGrid,
    Line,
    LineChart,
    ReferenceDot,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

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
    const { fields, field } = useFieldRuns(projectId, parent, visible);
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
    const chartData = useMemo(() => {
        const withParts = loadCurve(result, load);
        const nominal = loadCurve(result, load, "nominal");
        const bare = loadCurve(result, load, "bare");
        const primary = withParts ?? nominal ?? bare;
        if (!primary) return [];
        const limit = target && withParts ? targetCurve(target, withParts.f) : null;
        return primary.f.map((hz, idx) => ({
            hz,
            parts: withParts?.z[idx] ?? null,
            nominal: nominal?.z[idx] ?? null,
            bare: bare?.z[idx] ?? null,
            target: limit?.[idx] ?? null,
        }));
    }, [load, result, target]);
    const pins = useMemo(
        () => findings.filter((item) => item.at_hz && item.value_ohm),
        [findings],
    );
    return (
        <ResponsiveContainer width="100%" height="100%">
            <LineChart
                data={chartData}
                margin={{ top: 16, right: 24, bottom: 24, left: 16 }}
                onClick={(state) => {
                    const label = state?.activeLabel;
                    if (typeof label === "number" && Number.isFinite(label)) {
                        onFrequency(label);
                    }
                }}
            >
                <CartesianGrid stroke="hsl(var(--border))" strokeOpacity={0.5} />
                <XAxis
                    dataKey="hz"
                    type="number"
                    scale="log"
                    domain={["auto", "auto"]}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                    tickFormatter={(v: number) => formatHz(v)}
                />
                <YAxis
                    scale="log"
                    domain={["auto", "auto"]}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                    tickFormatter={(v: number) => formatOhm(v)}
                />
                <Tooltip
                    contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "6px",
                        color: "hsl(var(--foreground))",
                        fontSize: "12px",
                    }}
                    labelFormatter={(hz) => formatHz(Number(hz))}
                    formatter={(value) => (typeof value === "number" ? formatOhm(value) : "")}
                />
                {curves.bare ? (
                    <Line type="monotone" dataKey="bare" name="Bare board" stroke="hsl(var(--warning))" strokeWidth={2} strokeDasharray="4 4" dot={false} isAnimationActive={false} />
                ) : null}
                {curves.nominal ? (
                    <Line type="monotone" dataKey="nominal" name="Without derating" stroke="hsl(var(--success))" strokeWidth={2} dot={false} isAnimationActive={false} />
                ) : null}
                {curves.parts ? (
                    <Line type="monotone" dataKey="parts" name="With parts" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} isAnimationActive={false} />
                ) : null}
                {curves.target && target ? (
                    <Line type="monotone" dataKey="target" name="Target" stroke="hsl(var(--destructive))" strokeWidth={1.5} strokeDasharray="4 4" dot={false} isAnimationActive={false} />
                ) : null}
                {frequency !== null ? (
                    <ReferenceLine
                        x={frequency}
                        stroke="hsl(var(--muted-foreground))"
                        label={{ value: formatHz(frequency), position: "insideTopRight", fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                    />
                ) : null}
                {pins.map((item, k) => (
                    <ReferenceDot
                        key={`${item.kind}:${item.at_hz}:${k}`}
                        x={item.at_hz!}
                        y={item.value_ohm!}
                        r={5}
                        fill={item.severity === "fail" ? "hsl(var(--destructive))" : "hsl(var(--warning))"}
                        stroke="hsl(var(--background))"
                        onClick={() => item.at_hz && onFrequency(item.at_hz)}
                    />
                ))}
            </LineChart>
        </ResponsiveContainer>
    );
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
