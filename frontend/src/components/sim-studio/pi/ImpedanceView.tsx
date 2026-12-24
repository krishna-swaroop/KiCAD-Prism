import { lazy, Suspense, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ResizablePanel } from "@/components/ui/resizable-panel";
import { cn } from "@/lib/utils";

import { SERIES } from "../suite/chart-parts";
import { Disclosure } from "../suite/disclosure";
import { FindingList, RunNotes } from "../suite/finding-list";
import { factsBehind, gapsFor, loadNodes } from "../suite/gaps";
import type { ImpedanceSeries } from "../suite/impedance-chart";
import { Facts, ItemList } from "../suite/item-list";
import { describePi } from "../suite/quantities";
import { NoRunYet, RunBar, RunFailure } from "../suite/run-view";
import { isBusy, useAnalysisRows } from "../suite/use-analysis";
import { MissingLinks, VerdictBadge } from "../suite/verdict";
import type { ImpedanceTarget, MissingFact, PiAcAnalysis, SetupReadiness, SimRun, SimSetup } from "../types";

import { FieldBoard } from "./field-board";
import { PartsPanel } from "./parts-panel";
import { closestFirst, formatHz, formatOhm, hasMargin, impedanceAt, judgedFrom, loadCurve, loadTarget, peaksOf, piAnalyses, runTarget, targetAt, type PiAcSummary, type PiResult } from "./pi-result";
import { MarginDb, railName, railVolts, runState } from "./rail-list";
import { useFieldRuns } from "./use-pi-run";

const ImpedanceChart = lazy(() => import("../suite/impedance-chart").then((module) => ({ default: module.ImpedanceChart })));

export type PiViewProps = {
    projectId: string;
    setupId: string;
    setup: SimSetup;
    /** By run, what changed since; only runs whose answer that puts in doubt. */
    outdated: ReadonlyMap<string, string[]>;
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

/** The other curves a run wrote that the board's own can be compared with. */
const COMPARED = [["nominal", "Without derating", SERIES.other, undefined], ["bare", "Bare board", SERIES.quiet, "2 3"]] as const;
type Compared = (typeof COMPARED)[number][0];

/** Each rail's impedance at its loads against their targets, the peaks in it, and the board at one frequency. */
export function ImpedanceView(props: PiViewProps) {
    const { projectId, setupId, setup, outdated, runs, commit, canMutate, visible, onRefresh, onRun, running, onElement, rail, onRail, frequency, onFrequency, report, onFact } = props;
    const rows = useAnalysisRows<PiAcAnalysis, PiResult>(projectId, setupId, piAnalyses(setup), runs);
    const row = rows.find((item) => item.analysis.id === rail) ?? rows.find((item) => item.result?.summary.loads.some(hasMargin)) ?? rows[0] ?? null;
    const [loadId, setLoadId] = useState<string | null>(null);
    const load = row?.analysis.loads.find((item) => item.id === loadId) ?? (row && closestFirst(row.analysis.loads, row.result?.summary)[0]) ?? null;
    const [compared, setCompared] = useState<ReadonlySet<Compared>>(new Set());
    const result = row?.result ?? null;
    const parent = result ? row.shown : null;
    const { fields, field } = useFieldRuns(projectId, parent, visible);
    const judged = result?.summary.loads.find((item) => item.id === load?.id);
    // what the run was judged against, else what the tree gives now
    const target = row && load ? runTarget(judged) ?? loadTarget(setup, row.analysis, load.id) : null;
    const curve = useMemo(() => (result && load ? loadCurve(result, load.id) : null), [load, result]);
    const others = useMemo(() => COMPARED.flatMap(([kind, name, color, dash]): ImpedanceSeries[] => {
        const own = result && load ? loadCurve(result, load.id, kind) : null;
        return own ? [{ key: kind, name, color, dash, curve: own }] : [];
    }), [load, result]);
    const compare = (kind: Compared) => setCompared((current) => {
        const next = new Set(current);
        if (!next.delete(kind)) next.add(kind);
        return next;
    });

    if (!row || !load) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <Button disabled={!canMutate} onClick={() => void onRefresh()}>Impedance checks from the tree</Button>
            </div>
        );
    }
    const peaks = result ? peaksOf(result.summary, load.id) : [];
    const worst = judged?.worst_f_hz !== undefined && curve ? { hz: judged.worst_f_hz, ohm: impedanceAt(curve, judged.worst_f_hz), limit: target && targetAt(target, judged.worst_f_hz) } : null;
    const boardHz = frequency ?? peaks[peaks.length - 1]?.hz ?? worst?.hz ?? null;
    const findings = (result?.summary.findings ?? []).flatMap((item) => (LISTED.has(item.kind) || (item.load && item.load !== load.id) ? [] : [describePi(item)]));
    return (
        <div className="flex min-h-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col">
                <RunBar title={<>{railName(setup, row.analysis)} at <span className="font-mono">{load.part}</span></>} shown={row.shown} outdated={outdated}
                    busy={running || isBusy(row.run)} canRun={canMutate} onRun={() => void onRun(row.analysis.id)}>
                    {result && <VerdictBadge verdict={judged?.verdict ?? "unjudged"} />}
                    {others.map(({ key, name }) => {
                        const on = compared.has(key as Compared);
                        return <Button key={key} variant="outline" size="xs" aria-pressed={on} title={`Compare with ${name.toLowerCase()}`} className={cn(on ? "bg-accent text-accent-foreground" : "text-muted-foreground")}
                            onClick={() => compare(key as Compared)}>{name}</Button>;
                    })}
                    {boardHz !== null && parent && (
                        <Button variant="outline" size="xs" onClick={() => void field(boardHz, load.part)} title="Voltage between the planes at this frequency, 1 A into the load">Board at {formatHz(boardHz)}</Button>
                    )}
                </RunBar>
                {row.run?.status === "failed" && result && <div className="p-2"><RunFailure run={row.run} /></div>}
                {curve ? (
                    <div className="min-h-0 flex-[3]">
                        <Suspense fallback={null}><ImpedanceChart series={[{ key: "own", name: load.part, color: SERIES.board, curve }, ...others.filter((item) => compared.has(item.key as Compared))]}
                            target={target} judgedFrom={judgedFrom(result!.summary)} frequency={frequency} onFrequency={onFrequency}
                            pins={[...(worst?.ohm && worst.limit && worst.ohm > worst.limit ? [{ hz: worst.hz, ohm: worst.ohm, bad: true }] : []), ...peaks.flatMap(({ hz, ohm, over }) => (hz === worst?.hz ? [] : [{ hz, ohm, bad: over }]))]} /></Suspense>
                    </div>
                ) : <NoRunYet run={row.run} facts={[]} onFact={onFact} />}
                {fields[0] && (
                    <div className="min-h-0 flex-[2] border-t">
                        <FieldBoard projectId={projectId} commit={parent?.commit ?? commit} run={fields[0]} net={railName(setup, row.analysis)} canMutate={canMutate} visible={visible} />
                    </div>
                )}
            </div>
            <ResizablePanel side="left" storageKey="prism.sim.impedance.side" defaultWidth={340} minWidth={280} maxWidth={560} aria-label="Loads" className="border-l">
                <div className="h-full space-y-5 overflow-y-auto p-3 text-xs">
                    <ItemList head={["Load", "Closest at", "Margin"]} group={row.analysis.id} selected={load.id} onSelect={(id, group) => { onRail(group); setLoadId(id); }}
                        groups={rows.map((item) => ({
                            id: item.analysis.id, title: railName(setup, item.analysis), detail: railVolts(setup, item.analysis), state: runState(item.run),
                            rows: closestFirst(item.analysis.loads, item.result?.summary).map(({ id, part }) => {
                                const own = item.result?.summary.loads.find((entry) => entry.id === id);
                                return {
                                    id, name: part, mono: true, cells: own ? [own.worst_f_hz === undefined ? "–" : formatHz(own.worst_f_hz), <MarginDb db={own.worst_margin_db} aimed={!!(own.tree_target ?? own.target)} />] : ["–", "–"],
                                };
                            }),
                        }))} />
                    <section className="space-y-2">
                        <h3 className="font-mono text-sm font-semibold">{load.part}</h3>
                        <Facts items={[
                            ["Impedance there", !!worst?.ohm && `${formatOhm(worst.ohm)}${worst.limit ? ` of ${formatOhm(worst.limit)}` : ""}`],
                            ["Target", targetText(target)],
                            ["Target from", !!target && (load.target ? "Its own" : "Ripple limit and current step")],
                        ]} />
                        {judged && !judged.verdict?.match(/pass|fail/) && <MissingLinks onFact={onFact} facts={gapsFor(report, "impedance", loadNodes(setup, judged))} />}
                        {setup.loads.some((item) => item.id === load.id) && <button type="button" onClick={() => onElement(`load:${load.id}`)} className="text-primary underline-offset-2 hover:underline">Edit target</button>}
                    </section>
                    {peaks.length > 0 && <Peaks peaks={peaks} picked={frequency} onPick={onFrequency} />}
                    {findings.length > 0 && (
                        <section className="space-y-1">
                            <h3 className="font-semibold">Findings</h3>
                            <FindingList findings={findings} onFrequency={onFrequency} onFact={onFact} factsOf={(finding) => factsBehind(report, "impedance", finding)} />
                        </section>
                    )}
                    <div className="space-y-2">
                        {result && (result.summary.modes.length > 0 || result.summary.couplings.length > 0) && <Planes summary={result.summary} onMode={(hz, port) => { onFrequency(hz); void field(hz, port); }} />}
                        <Disclosure title="Capacitors and regulator">
                            <PartsPanel projectId={projectId} setupId={setupId} setup={setup} analysisId={row.analysis.id} load={load.id} result={result} onEdit={() => onElement(`rail:${row.analysis.rails[0]}`)} />
                        </Disclosure>
                        <RunNotes warnings={result?.warnings} />
                    </div>
                    <Button variant="outline" size="xs" disabled={!canMutate} onClick={() => void onRefresh()}><RefreshCw className="size-3" aria-hidden /> Update from the tree</Button>
                </div>
            </ResizablePanel>
        </div>
    );
}

/** What the plot, the peaks and the planes already show. */
const LISTED = new Set(["over_target", "anti_resonance", "vrm_peak", "mode_at_load", "coupling"]);

function targetText(target: ImpedanceTarget | null) {
    if (!target) return "None yet";
    if (target.kind !== "flat") return "A mask";
    return `${formatOhm(target.z_ohm)}${target.band ? ` up to ${formatHz(target.band.f_max_hz)}` : ""}`;
}

/** The peaks of the load's impedance; picking one marks it on the plot. */
function Peaks({ peaks, picked, onPick }: { peaks: ReturnType<typeof peaksOf>; picked: number | null; onPick: (hz: number) => void }) {
    return (
        <section className="space-y-1">
            <h3 className="font-semibold">Peaks</h3>
            <ItemList head={["Frequency", "Impedance", "Of target"]} selected={String(picked)} onSelect={(id) => onPick(Number(id))} groups={[{
                id: "peaks",
                rows: peaks.map(({ hz, ohm, limit, over }) => ({
                    id: String(hz), name: formatHz(hz),
                    cells: [formatOhm(ohm), limit ? <span className={over ? "font-medium text-destructive" : undefined}>{Math.round((100 * ohm) / limit)} %</span> : <span className="text-muted-foreground">Above it</span>],
                })),
            }]} />
        </section>
    );
}

/** The bare board's own resonances, and what one load's current does at another. */
function Planes({ summary, onMode }: { summary: PiAcSummary; onMode: (hz: number, port: string) => void }) {
    const part = (id: string) => summary.loads.find((item) => item.id === id)?.part ?? id;
    return (
        <Disclosure title="Resonances of the planes" count={summary.modes.length}>
            {summary.modes.length > 0 && (
                <ItemList head={["Frequency", "Q", "Strongest at"]} selected={undefined} onSelect={(id) => { const mode = summary.modes.find((item) => String(item.f_hz) === id); if (mode) onMode(mode.f_hz, part(mode.port)); }}
                    groups={[{ id: "modes", rows: summary.modes.map((mode) => ({ id: String(mode.f_hz), name: formatHz(mode.f_hz), cells: [mode.q === undefined ? "–" : Math.round(mode.q), <span className="font-mono">{part(mode.port)}</span>] })) }]} />
            )}
            {summary.couplings.length > 0 && <Facts items={summary.couplings.map((item) => [`${part(item.a)} to ${part(item.b)}`, `${formatOhm(item.z_ohm)} at ${formatHz(item.f_hz)}`])} />}
        </Disclosure>
    );
}
