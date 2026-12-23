import { useMemo, useState } from "react";
import { ChevronRight, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import * as api from "../api";
import { formatDb, loadCurve, piAnalyses, runTarget, loadTarget, type PiLoadSummary } from "../pi/pi-result";
import { railDetail, railName, runState } from "../pi/rail-list";
import { useChildRuns, usePiResults } from "../pi/use-pi-run";
import type { BoardMarker } from "../suite/board-markers";
import { SERIES } from "../suite/chart-parts";
import { FindingList, RunNotes } from "../suite/finding-list";
import { factsBehind, gapsFor, loadNodes, subjectOf } from "../suite/gaps";
import { ImpedanceChart, type ImpedanceSeries } from "../suite/impedance-chart";
import { NavList } from "../suite/nav-list";
import { ResultBoard } from "../suite/result-board";
import { NoRunYet, RunBar, RunFailure, type SuiteViewProps } from "../suite/run-view";
import type { DecouplingScore, SiteChange } from "../suite/summaries";
import { isBusy, useAnalysisRows, type AnalysisRow } from "../suite/use-analysis";
import { useRunSetup } from "../suite/use-run-setup";
import { MissingLinks, VerdictBadge } from "../suite/verdict";
import type { DecouplingAnalysis } from "../types";

import { CapacitorTable } from "./capacitor-table";
import { ChangeEditor, ScoreTable, StepList } from "./change-editor";
import { knownScore, settingsOf, whatIf, withSettings, type DecouplingResult } from "./decoupling-model";
import { FrontChart } from "./front-chart";
import { OptimiserForm } from "./optimiser-form";

type Row = AnalysisRow<DecouplingAnalysis, DecouplingResult>;

/** Which of a rail's capacitors matter, what to change, and the smallest set that meets the loads' targets. */
export function DecouplingView(props: SuiteViewProps) {
    const { projectId, setupId, setup, runs, revision, canMutate, running, rail, onRail, onRun, onRefresh, report, onFact } = props;
    const impedance = piAnalyses(setup);
    const analyses = setup.analyses.filter((item): item is DecouplingAnalysis => item.kind === "decoupling");
    const rows = useAnalysisRows<DecouplingAnalysis, DecouplingResult>(projectId, setupId, analyses, runs);
    const row = rows.find((item) => item.analysis.impedance === rail) ?? rows[0] ?? null;
    if (!row) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <Button disabled={!canMutate} onClick={() => void onRefresh()}>Decoupling checks from the tree</Button>
            </div>
        );
    }
    const check = impedance.find((item) => item.id === row.analysis.impedance);
    const subject = check ? subjectOf(report, "decoupling", check.rails[0]) : null;
    const nodes = check ? [`rail:${check.rails[0]}`, ...setup.loads.filter((item) => item.rail === check.rails[0]).map((item) => `load:${item.id}`)] : [];
    const title = check ? railName(setup, check) : row.analysis.id;
    return (
        <div className="flex min-h-0 flex-1">
            <NavList label="Rails" selected={row.analysis.impedance} onSelect={onRail} items={rows.map((item) => {
                const entry = impedance.find((one) => one.id === item.analysis.impedance);
                return {
                    id: item.analysis.impedance,
                    title: entry ? railName(setup, entry) : item.analysis.id,
                    detail: entry ? railDetail(setup, entry) : "",
                    state: runState(item.run) ?? (item.result ? <Margin score={item.result.summary.score} /> : null),
                };
            })} />
            {row.result ? <RailResult key={`${row.analysis.id}:${row.shown!.run_id}`} {...props} row={row} title={title} /> : (
                <div className="flex min-w-0 flex-1 flex-col">
                    <RunBar title={title} shown={row.shown} revision={revision} busy={running || isBusy(row.run)} canRun={canMutate} onRun={() => void onRun(row.analysis.id)} />
                    <NoRunYet run={row.run} facts={subject?.status === "blocked" ? gapsFor(report, "decoupling", nodes) : []}
                        reason={subject?.status === "off" ? subject.reason : null} onFact={onFact} />
                </div>
            )}
        </div>
    );
}

function Margin({ score }: { score: DecouplingScore }) {
    if (score.worst_margin_db === undefined) return null;
    return <span className={score.met ? "text-success" : "text-destructive"}>{formatDb(score.worst_margin_db)}</span>;
}

function RailResult({ projectId, setup, revision, commit, canMutate, visible, report, running, onFact, onRun, onSetup, row, title }: SuiteViewProps & { row: Row; title: string }) {
    const result = row.result!;
    const run = row.shown!;
    const { summary } = result;
    const frozen = useRunSetup(projectId, run) ?? setup;
    const { children, submit } = useChildRuns(projectId, run, "what_if", visible);
    const tried = children[0] ?? null;
    const triedResult = usePiResults<DecouplingResult>(projectId, [tried])[tried?.run_id ?? ""] ?? null;
    const [draft, setDraft] = useState<SiteChange[]>([]);
    const [side, setSide] = useState("findings");
    const [loadId, setLoadId] = useState<string | null>(null);
    const [selected, setSelected] = useState<string | null>(null);
    const [frequency, setFrequency] = useState<number | null>(null);
    const [viewer, setViewer] = useState<PrismSemanticViewerElement | null>(null);
    const load = summary.loads.find((item) => item.id === loadId) ?? summary.loads.find((item) => item.id === summary.score.worst_load) ?? summary.loads[0] ?? null;

    const use = (changes: SiteChange[]) => { setDraft(changes); setSide("what-if"); };
    const pick = (component: string) => {
        setSelected(component);
        viewer?.setSelection?.({ reference: component.split(":").pop()! });
    };
    const markers = useMemo<BoardMarker[]>(() => {
        const changed = new Map(draft.map((item) => [item.site, item]));
        return summary.capacitors.map((item): BoardMarker => {
            const reference = item.component.split(":").pop()!;
            const change = changed.get(item.site ?? reference) ?? changed.get(reference);
            return {
                id: item.component, reference, tone: item.idle ? "quiet" : "plain", text: change ? (change.part || change.like ? "↻" : "−") : undefined,
                title: `${reference}: removing it costs ${item.effectiveness_db.toFixed(1)} dB${item.idle ? ", idle" : ""}${change ? (change.part || change.like ? ", changed in the what-if" : ", removed in the what-if") : ""}`,
            };
        }).sort((a, b) => Number(!!a.text) - Number(!!b.text)); // changed ones on top
    }, [draft, summary.capacitors]);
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
    return (
        <>
            <div className="flex min-w-0 flex-1 flex-col">
                <RunBar title={title} shown={run} revision={revision} busy={busy} canRun={canMutate} onRun={() => void onRun(row.analysis.id)}>
                    {summary.loads.map((item) => (
                        <LoadChip key={item.id} load={item} selected={item.id === load?.id} onSelect={() => setLoadId(item.id)}>
                            {item.verdict !== "pass" && item.verdict !== "fail" && <MissingLinks facts={gapsFor(report, "decoupling", loadNodes(setup, item))} onFact={onFact} />}
                        </LoadChip>
                    ))}
                </RunBar>
                {row.run?.status === "failed" && <div className="p-2"><RunFailure run={row.run} /></div>}
                <div className="flex min-h-0 flex-1 border-b">
                    <div className="min-w-0 flex-1">
                        <ImpedanceChart series={curves} target={target} frequency={frequency} onFrequency={setFrequency}
                            pins={load?.worst_f_hz && curves[0] ? [pinOf(load, curves[0])].flatMap((pin) => (pin ? [pin] : [])) : []} />
                    </div>
                    {optimisation && optimisation.front.length > 0 && (
                        <div className="min-w-0 flex-1 border-l"><FrontChart summary={summary} guard={guard} picked={draft} onPick={use} /></div>
                    )}
                </div>
                <div className="flex min-h-0 flex-1">
                    <div className="min-w-0 flex-[2] overflow-auto">
                        <CapacitorTable capacitors={summary.capacitors} load={load?.id ?? null} selected={selected} onSelect={pick} />
                    </div>
                    <div className="min-w-0 flex-1 border-l">
                        <ResultBoard projectId={projectId} commit={run.commit ?? commit} canMutate={canMutate} visible={visible} viewer={viewer} attachViewer={setViewer}
                            markers={markers} selected={selected} onSelect={pick} />
                    </div>
                </div>
            </div>
            <aside className="flex w-80 shrink-0 flex-col border-l text-xs">
                <Tabs value={side} onValueChange={setSide} className="flex min-h-0 flex-1 flex-col">
                    <StudioTabsList className="m-2">
                        <StudioTabsTrigger value="findings">Findings {summary.findings.length}</StudioTabsTrigger>
                        <StudioTabsTrigger value="what-if">What-if{draft.length ? ` ${draft.length}` : ""}</StudioTabsTrigger>
                        <StudioTabsTrigger value="search">Search</StudioTabsTrigger>
                    </StudioTabsList>
                    <TabsContent value="findings" className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 pb-3">
                        <FindingList findings={summary.findings} onFrequency={setFrequency} onFact={onFact} factsOf={(finding) => factsBehind(report, "decoupling", finding)}
                            onShow={(finding) => { const part = finding.objects[0]; if (part) pick(part); }} />
                        {summary.suggestions.length > 0 && (
                            <section className="space-y-1.5">
                                <h3 className="font-semibold">Single changes</h3>
                                <StepList steps={summary.suggestions} setup={frozen} onUse={use} />
                            </section>
                        )}
                        <RunNotes warnings={result.warnings} />
                    </TabsContent>
                    <TabsContent value="what-if" className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 pb-3">
                        <ChangeEditor setup={frozen} sites={sites} changes={draft} canRun={canMutate} busy={isBusy(tried)} onChanges={setDraft}
                            onRun={() => void submit((runId) => api.submitWhatIf(projectId, runId, whatIf(frozen, row.analysis.id, draft)))} />
                        {tried?.status === "failed" && <RunFailure run={tried} />}
                        {isBusy(tried) && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Running" />}
                        <ScoreTable columns={columns} />
                    </TabsContent>
                    <TabsContent value="search" className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 pb-3">
                        <OptimiserForm setup={setup} settings={settingsOf(row.analysis)} canEdit={canMutate} busy={busy}
                            libraryGaps={(report?.missing ?? []).filter((fact) => fact.key === "library")} onFact={onFact}
                            onRun={(settings) => { onSetup((current) => withSettings(current, row.analysis.id, settings)); void onRun(row.analysis.id); }} />
                        {optimisation && (
                            <section className="space-y-2 border-t pt-3">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-semibold">{optimisation.met ? "Set found" : "No set meets the target"}</h3>
                                    {optimisation.changes.length > 0 && <Button variant="outline" size="xs" className="ml-auto h-6" onClick={() => use(optimisation.changes)}>Use</Button>}
                                </div>
                                <ScoreTable columns={[columns[0], { name: "Proposed", score: optimisation.score }]} />
                                {optimisation.steps.length > 0 && (
                                    <Collapsible>
                                        <CollapsibleTrigger className="group flex items-center gap-1 text-muted-foreground hover:text-foreground">
                                            <ChevronRight className="size-3.5 transition-transform group-data-[state=open]:rotate-90" aria-hidden /> {optimisation.steps.length} step{optimisation.steps.length === 1 ? "" : "s"}
                                        </CollapsibleTrigger>
                                        <CollapsibleContent className="pt-1.5"><StepList steps={optimisation.steps} setup={frozen} onUse={use} /></CollapsibleContent>
                                    </Collapsible>
                                )}
                            </section>
                        )}
                    </TabsContent>
                </Tabs>
            </aside>
        </>
    );
}

function LoadChip({ load, selected, onSelect, children }: { load: PiLoadSummary; selected: boolean; onSelect: () => void; children?: React.ReactNode }) {
    return (
        <span className="flex items-center gap-1.5">
            <button type="button" aria-pressed={selected} onClick={onSelect}
                className={cn("rounded-md border px-1.5 py-0.5 hover:border-primary/50", selected && "border-primary bg-primary/5")}>
                <span className="font-mono">{load.part}</span>{load.worst_margin_db !== undefined && <span className="ml-1.5 tabular-nums text-muted-foreground">{formatDb(load.worst_margin_db)}</span>}
            </button>
            <VerdictBadge verdict={load.verdict ?? "unjudged"} />
            {children}
        </span>
    );
}

/** A pin on the load's curve where its margin is smallest. */
function pinOf(load: PiLoadSummary, { curve }: ImpedanceSeries) {
    const hz = load.worst_f_hz!;
    const k = curve.f.reduce((best, f, i) => (Math.abs(f - hz) < Math.abs(curve.f[best] - hz) ? i : best), 0);
    const ohm = curve.z[k];
    return ohm ? { hz: curve.f[k], ohm, tone: load.verdict === "fail" ? "fail" as const : "plain" as const, label: `Smallest margin of ${load.part}` } : null;
}
