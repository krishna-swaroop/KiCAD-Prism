import { lazy, Suspense, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { ResizablePanel } from "@/components/ui/resizable-panel";
import { SEGMENT_GROUP, segmentItem } from "@/components/ui/studio-tabs";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { formatSpan } from "../dc-drop/phases-model";
import { watts } from "../dc-drop/results/format";
import { useResultLook } from "../result-look";
import { quantityArtifact } from "../run-overlay";
import { gridField } from "../suite/board-cursors";
import type { BoardMarker } from "../suite/board-markers";
import { Disclosure } from "../suite/disclosure";
import { FindingList, RunNotes } from "../suite/finding-list";
import { factNames, factsBehind, gapsFor } from "../suite/gaps";
import { MapBar, MapLegend, MapSelect } from "../suite/map-controls";
import { celsius, kelvin, layerName, type ShownFinding } from "../suite/quantities";
import { ResultBoard } from "../suite/result-board";
import { NoRunYet, RunBar, RunFailure, type SuiteViewProps } from "../suite/run-view";
import type { ThermalSummary } from "../suite/summaries";
import { isBusy, useAnalysisRows, type AnalysisRow } from "../suite/use-analysis";
import { useBoardMap } from "../suite/use-board-map";
import { useRunSetup } from "../suite/use-run-setup";
import { VerdictBadge } from "../suite/verdict";
import type { ThermalAnalysis } from "../types";

import { HeatedBy, HeatOut } from "./heat-panel";
import { PartFacts, PartList } from "./part-list";
import { curvesOf, decisive, findingsOf, hotSpots, partRows, phaseSpans, verdictOf, type ThermalResult } from "./thermal-model";

const TimeChart = lazy(() => import("./time-chart").then((module) => ({ default: module.TimeChart })));

type Row = AnalysisRow<ThermalAnalysis, ThermalResult>;
type Mode = "settled" | "time";

/** How hot the parts and the board get, against what each may take, and where on the board. */
export function ThermalView(props: SuiteViewProps) {
    const { projectId, setupId, setup, runs, revision, canMutate, running, onRun, onRefresh, report, onFact } = props;
    const rows = useAnalysisRows<ThermalAnalysis, ThermalResult>(projectId, setupId, setup.analyses.filter((item): item is ThermalAnalysis => item.kind === "thermal"), runs);
    const row = rows[0] ?? null;
    if (!row) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <Button disabled={!canMutate} onClick={() => void onRefresh()}>Thermal check from the tree</Button>
            </div>
        );
    }
    if (row.result) return <BoardResult key={row.shown!.run_id} {...props} row={row} />;
    const question = report?.questions.find((item) => item.question === "thermal");
    const blockers = question?.status === "blocked" ? gapsFor(report, "thermal", (report?.missing ?? []).map((fact) => fact.node))
        .filter((fact) => fact.needed_for.some((item) => item.question === "thermal" && item.need === "answer")) : [];
    return (
        <div className="flex min-w-0 flex-1 flex-col">
            <RunBar title="Thermal" shown={null} revision={revision} busy={running || isBusy(row.run)} canRun={canMutate} onRun={() => void onRun(row.analysis.id)} />
            <NoRunYet run={row.run} facts={blockers} onFact={onFact} />
        </div>
    );
}

function BoardResult({ projectId, revision, commit, canMutate, visible, report, running, onFact, onRun, row }: SuiteViewProps & { row: Row }) {
    const result = row.result!;
    const run = row.shown!;
    const { summary } = result;
    const frozen = useRunSetup(projectId, run);
    const over = summary.over_time;
    const [mode, setMode] = useState<Mode>("settled");
    const timed = mode === "time" && over ? over : null;
    const parts = useMemo(() => partRows(summary, frozen, timed?.components), [frozen, summary, timed]);
    const spots = useMemo(() => hotSpots(result), [result]);
    const curves = useMemo(() => curvesOf(result), [result]);
    const [viewer, setViewer] = useState<PrismSemanticViewerElement | null>(null);
    const [layer, setLayer] = useState<string | null>(null);
    // The part in focus: the one nearest its limit until another is picked; null is the board.
    const [picked, setPicked] = useState<string | null | undefined>(undefined);
    const [moment, setMoment] = useState<number | null>(null);
    const plane = moment ?? 0;
    const map = useBoardMap(viewer, projectId, run.run_id, quantityArtifact(result.artifacts ?? [], timed ? "temperature_over_time_c" : "temperature_c")?.path ?? null, layer, { plane });
    const field = useMemo(() => (viewer && map.phase === "ready" && map.grid ? gridField(viewer, map.grid, { name: "Temperature", format: celsius, change: kelvin }) : null), [map, viewer]);
    const look = useResultLook(viewer, map.phase === "ready");
    const board = timed?.board ?? summary;
    const boardLimit = frozen?.limits?.board_c;
    const focus = picked === null ? null : parts.find((part) => part.component === picked) ?? parts[0] ?? null;
    const whole = verdictOf(parts, board.verdict ?? "unjudged");
    const analysis = frozen?.analyses.find((item): item is ThermalAnalysis => item.kind === "thermal" && item.id === run.analysis_id);
    const spans = useMemo(() => phaseSpans(analysis?.over_time), [analysis]);
    const heated = useMemo(() => new Set(summary.components.flatMap((part) => (part.power_w ? [part.component] : []))), [summary]);
    const markers = useMemo<BoardMarker[]>(() => parts.flatMap((part): BoardMarker[] => {
        if (!heated.has(part.component) && part.verdict !== "fail") return [];
        const { valueC } = decisive(part);
        return [{ id: part.component, reference: part.name, tone: part.verdict === "fail" ? "bad" : "plain", name: part.name, value: celsius(valueC), title: `${part.name}: ${celsius(valueC)}` }];
    }), [heated, parts]);
    const pick = (component: string | null) => {
        setPicked(component);
        if (component) viewer?.setSelection?.({ reference: component.split(":").pop()! });
        // The board's own hottest place, on the layer it is on.
        const slice = component ? undefined : layerName(spots[0]?.slice_key);
        if (slice && !timed && map.phase === "ready" && map.layers.includes(slice)) setLayer(slice);
    };
    const show = (finding: ShownFinding) => {
        const component = finding.objects.find((item) => parts.some((part) => part.component === item));
        if (component) pick(component);
    };
    const findings = findingsOf(summary, timed !== null);
    return (
        <div className="flex min-h-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col">
                <RunBar title="Thermal" shown={run} revision={revision} busy={running || isBusy(row.run)} canRun={canMutate} onRun={() => void onRun(row.analysis.id)}>
                    {over && (
                        <div className={SEGMENT_GROUP} role="group" aria-label="Temperatures">
                            {([["settled", "Settled"], ["time", "Over time"]] as const).map(([id, label]) => (
                                <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)} className={segmentItem(mode === id)}>{label}</button>
                            ))}
                        </div>
                    )}
                    <VerdictBadge verdict={whole.verdict} />
                    {whole.over > 0 && <span className="tabular-nums">{whole.over} over limit</span>}
                    <span className="tabular-nums text-muted-foreground">Ambient {celsius(summary.ambient_c)}</span>
                </RunBar>
                {row.run?.status === "failed" && <div className="p-2"><RunFailure run={row.run} /></div>}
                <div className="min-h-0 flex-[3]">
                    <ResultBoard projectId={projectId} commit={run.commit ?? commit} canMutate={canMutate} visible={visible} viewer={viewer} attachViewer={setViewer}
                        markers={markers} field={field} selected={focus?.component ?? null} onSelect={pick}>
                        {map.phase === "ready" && (
                            <MapBar look={look}>
                                {map.axis.length > 1 && (
                                    <MapSelect label="Time" value={String(plane)} options={map.axis.map((time, k) => ({ value: String(k), label: `At ${formatSpan(time)}` }))} onChange={(next) => setMoment(Number(next))} />
                                )}
                                {map.layers.length > 1 && <MapSelect label="Layer" value={layer} all="All layers" options={map.layers.map((item) => ({ value: item, label: item }))} onChange={setLayer} />}
                            </MapBar>
                        )}
                        <MapLegend map={map} title="Temperature" look={look} format={celsius} />
                    </ResultBoard>
                </div>
                {timed && curves && (
                    <div className="min-h-0 flex-[2] border-t">
                        <Suspense fallback={null}><TimeChart curves={curves} parts={parts} focus={focus} boardLimitC={boardLimit} spans={spans} times={map.phase === "ready" ? map.axis : []}
                            at={map.phase === "ready" ? map.axis[plane] ?? null : null} onSelect={pick} onAt={setMoment} /></Suspense>
                    </div>
                )}
            </div>
            <ResizablePanel side="left" storageKey="prism.sim.thermal.side" defaultWidth={340} minWidth={280} maxWidth={560} aria-label="Temperatures" className="border-l">
                <div className="h-full space-y-5 overflow-y-auto p-3 text-xs">
                    <PartList parts={parts} board={{ valueC: board.max_temperature_c, limitC: boardLimit, verdict: board.verdict ?? "unjudged" }} report={report}
                        selected={focus?.component ?? null} onSelect={pick} onFact={onFact} />
                    {focus && (
                        <section className="space-y-2">
                            <h3 className="font-mono text-sm font-semibold">{focus.name}</h3>
                            <PartFacts part={focus} />
                            {!timed && <HeatedBy summary={summary} component={focus.component} onSelect={pick} />}
                        </section>
                    )}
                    {findings.length > 0 && (
                        <section className="space-y-1">
                            <h3 className="font-semibold">Findings</h3>
                            <FindingList findings={findings} onShow={show} onFact={onFact} factsOf={(finding) => factsBehind(report, "thermal", finding)} factNames={(keys) => factNames(frozen, keys)} />
                        </section>
                    )}
                    {timed ? <Phases over={timed} /> : <HeatOut summary={summary} setup={frozen} />}
                    <div className="space-y-2">
                        <RunNotes warnings={result.warnings} />
                        <Details summary={summary} />
                    </div>
                </div>
            </ResizablePanel>
        </div>
    );
}

const HEAD = "pb-1 text-right font-normal";

function Phases({ over }: { over: NonNullable<ThermalSummary["over_time"]> }) {
    return (
        <section className="space-y-1">
            <h3 className="font-semibold">Phases</h3>
            <table className="w-full tabular-nums">
                <thead className="text-muted-foreground"><tr><th className="pb-1 text-left font-normal">Last time round</th><th className={HEAD}>Heat</th><th className={HEAD}>Until</th><th className={HEAD}>Board then</th></tr></thead>
                <tbody>{over.phases.map((phase) => (
                    <tr key={phase.phase} className="border-t border-border/60"><td className="py-1">{phase.phase}</td><td className="text-right">{watts(phase.heat_w)}</td><td className="text-right">{formatSpan(phase.end_s)}</td><td className="text-right">{celsius(phase.board_c)}</td></tr>
                ))}</tbody>
            </table>
        </section>
    );
}

const FACES = { top: "Top", bottom: "Bottom", edges: "Edges" } as const;

function Details({ summary }: { summary: ThermalSummary }) {
    const { energy_balance: energy, coupling, nets } = summary;
    return (
        <Disclosure title="Details">
            <table className="w-full">
                <thead className="text-muted-foreground"><tr><th className="pb-1 text-left font-normal">Face, W/(m²K)</th><th className={HEAD}>Convection</th><th className={HEAD}>Radiation</th></tr></thead>
                <tbody>{summary.faces.map((face) => (
                    <tr key={face.face} className="border-t border-border/60"><td className="py-1">{FACES[face.face]}</td><td className="text-right">{face.convection_w_per_m2k.toFixed(1)}</td><td className="text-right">{face.radiation_w_per_m2k.toFixed(1)}</td></tr>
                ))}</tbody>
            </table>
            <dl className="space-y-1">
                {[["Heat in", watts(energy.sources_w)], ["Balance error", energy.relative_error.toExponential(1)],
                    ...(coupling ? [["Solved with DC drop", `${coupling.iterations} rounds${coupling.converged ? "" : ", not settled"}`]] : [])].map(([label, value]) => (
                    <div key={label} className="flex justify-between"><dt className="text-muted-foreground">{label}</dt><dd>{value}</dd></div>
                ))}
            </dl>
            {!!nets?.length && (
                <table className="w-full">
                    <thead className="text-muted-foreground"><tr><th className="pb-1 text-left font-normal">Net</th><th className={HEAD}>Hottest</th></tr></thead>
                    <tbody>{[...nets].sort((a, b) => b.max_temperature_c - a.max_temperature_c).slice(0, 20).map((net) => (
                        <tr key={net.net} className="border-t border-border/60"><td className="py-1 font-mono">{net.net}</td><td className="text-right">{celsius(net.max_temperature_c)}</td></tr>
                    ))}</tbody>
                </table>
            )}
        </Disclosure>
    );
}
