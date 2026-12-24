import { lazy, Suspense, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ResizablePanel } from "@/components/ui/resizable-panel";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import * as api from "../api";
import { closestFirst, impedanceAt, loadCurve, piAnalyses, runTarget, loadTarget, type PiLoadSummary } from "../pi/pi-result";
import { MarginDb, railName, railVolts, runState } from "../pi/rail-list";
import { useChildRuns, usePiResults } from "../pi/use-pi-run";
import type { BoardMarker } from "../suite/board-markers";
import { SERIES } from "../suite/chart-parts";
import { Disclosure } from "../suite/disclosure";
import { FindingList, RunNotes } from "../suite/finding-list";
import { factsBehind, gapsFor, loadNodes, railNodes, subjectOf } from "../suite/gaps";
import type { ImpedanceSeries } from "../suite/impedance-chart";
import { ItemList } from "../suite/item-list";
import { ResultBoard } from "../suite/result-board";
import { NoRunYet, RunBar, RunFailure, type SuiteViewProps } from "../suite/run-view";
import type { SiteChange } from "../suite/summaries";
import { isBusy, useAnalysisRows, type AnalysisRow } from "../suite/use-analysis";
import { useRunSetup } from "../suite/use-run-setup";
import { MissingLinks, VerdictBadge } from "../suite/verdict";
import type { DecouplingAnalysis } from "../types";

import { CapacitorFacts, CapacitorList } from "./capacitor-list";
import { ChangeEditor, ScoreTable, StepList } from "./change-editor";
import { knownScore, leaf, rankCapacitors, settingsOf, whatIf, withSettings, type DecouplingResult } from "./decoupling-model";
import { OptimiserForm } from "./optimiser-form";

const ImpedanceChart = lazy(() => import("../suite/impedance-chart").then((module) => ({ default: module.ImpedanceChart })));
const FrontChart = lazy(() => import("./front-chart").then((module) => ({ default: module.FrontChart })));

type Row = AnalysisRow<DecouplingAnalysis, DecouplingResult>;
/** The load of a rail the tab is about. */
interface Picked { analysis: string; load: string | null }

/** Which of a rail's capacitors matter, what to change, and the smallest set that meets the loads' targets. */
export function DecouplingView(props: SuiteViewProps) {
    const { projectId, setupId, setup, runs, revision, canMutate, running, rail, onRail, onRun, onRefresh, report, onFact } = props;
    const impedance = piAnalyses(setup);
    const analyses = setup.analyses.filter((item): item is DecouplingAnalysis => item.kind === "decoupling");
    const rows = useAnalysisRows<DecouplingAnalysis, DecouplingResult>(projectId, setupId, analyses, runs);
    const [picked, setPicked] = useState<Picked | null>(null);
    const row = rows.find((item) => item.analysis.impedance === rail) ?? rows.find((item) => item.run) ?? rows[0] ?? null;
    if (!row) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <Button disabled={!canMutate} onClick={() => void onRefresh()}>Decoupling checks from the tree</Button>
            </div>
        );
    }
    const checkOf = (item: Row) => impedance.find((one) => one.id === item.analysis.impedance);
    const check = checkOf(row);
    const subject = check ? subjectOf(report, "decoupling", check.rails[0]) : null;
    const nodes = check ? railNodes(setup, check.rails[0]) : [];
    const title = check ? railName(setup, check) : row.analysis.id;
    const loads = row.result?.summary.loads ?? [];
    const load = loads.find((item) => picked?.analysis === row.analysis.id && item.id === picked.load) ?? loads.find((item) => item.id === row.result?.summary.score.worst_load) ?? loads[0] ?? null;
    const list = (
        <ItemList head={["Load", "Parts", "Margin"]} group={row.analysis.id} selected={load?.id}
            onSelect={(id, group) => {
                const impedance = rows.find((item) => item.analysis.id === group)?.analysis.impedance;
                if (impedance) onRail(impedance);
                setPicked({ analysis: group, load: id });
            }}
            groups={rows.map((item) => {
                const own = checkOf(item);
                return {
                    id: item.analysis.id, title: own ? railName(setup, own) : item.analysis.id, detail: own && railVolts(setup, own), state: runState(item.run),
                    rows: closestFirst(item.result?.summary.loads ?? [], item.result?.summary).map((entry) => ({ id: entry.id, name: entry.part, mono: true, cells: [item.result!.summary.score.count, <MarginDb db={entry.worst_margin_db} />] })),
                };
            })} />
    );
    if (row.result) return <RailResult key={`${row.analysis.id}:${row.shown!.run_id}`} {...props} row={row} title={title} load={load} list={list} />;
    return (
        <div className="flex min-h-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col">
                <RunBar title={title} shown={row.shown} revision={revision} busy={running || isBusy(row.run)} canRun={canMutate} onRun={() => void onRun(row.analysis.id)} />
                <NoRunYet run={row.run} facts={subject?.status === "blocked" ? gapsFor(report, "decoupling", nodes) : []}
                    reason={subject?.status === "off" ? subject.reason : null} onFact={onFact} />
            </div>
            <Side>{list}</Side>
        </div>
    );
}

const Side = ({ children }: { children: React.ReactNode }) => (
    <ResizablePanel side="left" storageKey="prism.sim.decoupling.side" defaultWidth={360} minWidth={300} maxWidth={600} aria-label="Loads and capacitors" className="border-l">
        <div className="h-full space-y-5 overflow-y-auto p-3 text-xs">{children}</div>
    </ResizablePanel>
);

function RailResult({ projectId, setup, revision, commit, canMutate, visible, report, running, onFact, onRun, onSetup, row, title, load, list }: SuiteViewProps & {
    row: Row; title: string; load: PiLoadSummary | null; list: React.ReactNode;
}) {
    const result = row.result!;
    const run = row.shown!;
    const { summary } = result;
    const frozen = useRunSetup(projectId, run) ?? setup;
    const { children, submit } = useChildRuns(projectId, run, "what_if", visible);
    const tried = children[0] ?? null;
    const triedResult = usePiResults<DecouplingResult>(projectId, [tried])[tried?.run_id ?? ""] ?? null;
    const [draft, setDraft] = useState<SiteChange[]>([]);
    const [side, setSide] = useState("result");
    const ranked = useMemo(() => rankCapacitors(summary.capacitors), [summary.capacitors]);
    const [selected, setSelected] = useState<string | null>(null);
    const [frequency, setFrequency] = useState<number | null>(null);
    const [viewer, setViewer] = useState<PrismSemanticViewerElement | null>(null);

    const use = (changes: SiteChange[]) => { setDraft(changes); setSide("what-if"); };
    const pick = (component: string) => {
        setSelected(component);
        viewer?.setSelection?.({ reference: component.split(":").pop()! });
    };
    const markers = useMemo<BoardMarker[]>(() => {
        // the few that matter most are named; the rest are in the list
        const named = new Set(ranked.filter((item) => !item.idle).slice(0, NAMED).map((item) => item.component));
        const changed = new Map(draft.map((item) => [item.site, item]));
        return summary.capacitors.map((item): BoardMarker => {
            const reference = leaf(item.component);
            const change = changed.get(item.site ?? reference) ?? changed.get(reference);
            const swapped = change && (change.part || change.like);
            return {
                id: item.component, reference, tone: item.idle ? "quiet" : "plain", sign: change ? (swapped ? "↻" : "−") : undefined,
                ...(named.has(item.component) || item.component === selected ? { name: reference, value: item.idle ? "idle" : `${item.effectiveness_db.toFixed(1)} dB` } : {}),
                title: `${reference}: removing it costs ${item.effectiveness_db.toFixed(1)} dB${item.idle ? ", idle" : ""}${change ? (swapped ? ", changed in the what-if" : ", removed in the what-if") : ""}`,
            };
        }).sort((a, b) => Number(!!a.sign) - Number(!!b.sign)); // changed ones on top
    }, [draft, ranked, selected, summary.capacitors]);
    const sites = useMemo(() => {
        const names = summary.capacitors.map((item) => item.site ?? item.component.split(":").pop()!);
        const proposed = [...summary.suggestions, ...(summary.optimisation?.front ?? [])].flatMap((step) => step.changes.map((item) => item.site));
        return [...new Set([...names, ...proposed])].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    }, [summary]);

    const curves: ImpedanceSeries[] = [];
    if (load) {
        const fitted = loadCurve(result, load.id);
        if (fitted) curves.push({ key: "fitted", name: "As fitted", color: SERIES.board, curve: fitted });
        const changed = triedResult && loadCurve(triedResult, load.id);
        if (changed) curves.push({ key: "changed", name: "What-if", color: SERIES.other, curve: changed });
        const proposed = loadCurve(result, load.id, "proposed");
        if (proposed) curves.push({ key: "proposed", name: "Proposed", color: SERIES.quiet, dash: "2 3", curve: proposed });
    }
    const check = piAnalyses(setup).find((item) => item.id === row.analysis.impedance);
    const target = load ? runTarget(load) ?? (check ? loadTarget(frozen, check, load.id) : null) : null;
    const optimisation = summary.optimisation;
    const picked = knownScore(summary, draft);
    const columns = [
        { name: "As fitted", score: summary.score },
        ...(picked ? [{ name: "Picked", score: picked }] : []),
        ...(triedResult ? [{ name: "What-if", score: triedResult.summary.score }] : []),
        ...(optimisation && !picked ? [{ name: "Proposed", score: optimisation.score }] : []),
    ];
    const busy = running || isBusy(row.run);
    const guard = settingsOf(frozen.analyses.find((item): item is DecouplingAnalysis => item.id === row.analysis.id && item.kind === "decoupling")).guard_db ?? 0;
    const capacitor = summary.capacitors.find((item) => item.component === selected) ?? null;
    const worst = load?.worst_f_hz !== undefined && curves[0] ? { hz: load.worst_f_hz, ohm: impedanceAt(curves[0].curve, load.worst_f_hz), bad: load.verdict === "fail" } : null;
    return (
        <div className="flex min-h-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col">
                <RunBar title={load ? <>{title} at <span className="font-mono">{load.part}</span></> : title} shown={run} revision={revision} busy={busy} canRun={canMutate} onRun={() => void onRun(row.analysis.id)}>
                    {load && <VerdictBadge verdict={load.verdict ?? "unjudged"} />}
                </RunBar>
                {row.run?.status === "failed" && <div className="p-2"><RunFailure run={row.run} /></div>}
                <div className="flex min-h-0 flex-1">
                    <div className="min-w-0 flex-[3]">
                        <Suspense fallback={null}><ImpedanceChart series={curves} target={target} frequency={frequency} onFrequency={setFrequency} pins={worst?.ohm ? [{ ...worst, ohm: worst.ohm }] : undefined} /></Suspense>
                    </div>
                    {optimisation && optimisation.front.length > 0 && (
                        <div className="min-w-0 flex-[2] border-l"><Suspense fallback={null}><FrontChart summary={summary} guard={guard} picked={draft} onPick={use} /></Suspense></div>
                    )}
                </div>
                <div className="min-h-0 flex-1 border-t">
                    <ResultBoard projectId={projectId} commit={run.commit ?? commit} canMutate={canMutate} visible={visible} viewer={viewer} attachViewer={setViewer}
                        markers={markers} selected={selected} onSelect={pick} />
                </div>
            </div>
            <Side>
                <Tabs value={side} onValueChange={setSide} className="gap-4">
                    <StudioTabsList>
                        <StudioTabsTrigger value="result">Result</StudioTabsTrigger>
                        <StudioTabsTrigger value="what-if">What-if{draft.length ? ` ${draft.length}` : ""}</StudioTabsTrigger>
                        <StudioTabsTrigger value="search">Search</StudioTabsTrigger>
                    </StudioTabsList>
                    <TabsContent value="result" className="space-y-5">
                        {list}
                        {load && load.verdict !== "pass" && load.verdict !== "fail" && <MissingLinks facts={gapsFor(report, "decoupling", loadNodes(setup, load))} onFact={onFact} />}
                        <CapacitorList capacitors={ranked} selected={selected} onSelect={pick} />
                        {capacitor && <CapacitorFacts capacitor={capacitor} load={load?.id ?? null} onTry={canMutate ? () => use([{ site: capacitor.site ?? leaf(capacitor.component) }]) : undefined} />}
                        {summary.suggestions.length > 0 && (
                            <section className="space-y-1">
                                <h3 className="font-semibold">Single changes</h3>
                                <StepList steps={summary.suggestions} setup={frozen} onUse={use} />
                            </section>
                        )}
                        {summary.findings.length > 0 && (
                            <section className="space-y-1">
                                <h3 className="font-semibold">Findings</h3>
                                <FindingList findings={summary.findings} onFrequency={setFrequency} onFact={onFact} factsOf={(finding) => factsBehind(report, "decoupling", finding)}
                                    onShow={(finding) => { const part = finding.objects[0]; if (part) pick(part); }} />
                            </section>
                        )}
                        <RunNotes warnings={result.warnings} />
                    </TabsContent>
                    <TabsContent value="what-if" className="space-y-5">
                        <ChangeEditor setup={frozen} sites={sites} changes={draft} canRun={canMutate} busy={isBusy(tried)} onChanges={setDraft}
                            onRun={() => void submit((runId) => api.submitWhatIf(projectId, runId, whatIf(frozen, row.analysis.id, draft)))} />
                        {tried?.status === "failed" && <RunFailure run={tried} />}
                        {isBusy(tried) && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Running" />}
                        <ScoreTable columns={columns} />
                    </TabsContent>
                    <TabsContent value="search" className="space-y-5">
                        <OptimiserForm setup={setup} initialSettings={settingsOf(row.analysis)} canEdit={canMutate} busy={busy}
                            libraryGaps={(report?.missing ?? []).filter((fact) => fact.key === "library")} onFact={onFact}
                            onRun={(settings) => { onSetup((current) => withSettings(current, row.analysis.id, settings)); void onRun(row.analysis.id); }} />
                        {optimisation && (
                            <section className="space-y-2">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-semibold">{optimisation.met ? "Set found" : "No set meets the target"}</h3>
                                    {optimisation.changes.length > 0 && <Button variant="outline" size="xs" className="ml-auto" onClick={() => use(optimisation.changes)}>Use</Button>}
                                </div>
                                <ScoreTable columns={[columns[0], { name: "Proposed", score: optimisation.score }]} />
                                {optimisation.steps.length > 0 && <Disclosure title="Steps" count={optimisation.steps.length}><StepList steps={optimisation.steps} setup={frozen} onUse={use} /></Disclosure>}
                            </section>
                        )}
                    </TabsContent>
                </Tabs>
            </Side>
        </div>
    );
}

/** Capacitors named on the board. */
const NAMED = 12;
