import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { SEGMENT_GROUP, segmentItem } from "@/components/ui/studio-tabs";
import { cn } from "@/lib/utils";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { formatSpan } from "../dc-drop/phases-model";
import { watts } from "../dc-drop/results/results-model";
import { useResultLook } from "../result-look";
import { quantityArtifact } from "../run-overlay";
import type { BoardMarker } from "../suite/board-markers";
import { FindingList, RunNotes } from "../suite/finding-list";
import { factsBehind, gapsFor } from "../suite/gaps";
import { MapLegend, MapSelect } from "../suite/map-controls";
import { celsius, layerName, type ShownFinding } from "../suite/quantities";
import { ResultBoard } from "../suite/result-board";
import { NoRunYet, RunBar, RunFailure, type SuiteViewProps } from "../suite/run-view";
import type { ThermalSummary } from "../suite/summaries";
import { isBusy, useAnalysisRows, type AnalysisRow } from "../suite/use-analysis";
import { useBoardMap } from "../suite/use-board-map";
import { useRunSetup } from "../suite/use-run-setup";
import { MissingLinks, VerdictBadge } from "../suite/verdict";
import type { MissingFact, SetupReadiness, ThermalAnalysis } from "../types";

import { HeatedBy, HeatOut } from "./heat-panel";
import { findingsOf, hotSpots, partRows, partsVerdict, phaseSpans, timeline, type PartRow, type ThermalResult } from "./thermal-model";
import { TimeChart } from "./time-chart";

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
    const spots = useMemo(() => (timed ? [] : hotSpots(result)), [result, timed]);
    const [viewer, setViewer] = useState<PrismSemanticViewerElement | null>(null);
    const [layer, setLayer] = useState<string | null>(null);
    const [selected, setSelected] = useState<string | null>(null);
    const [moment, setMoment] = useState<number | null>(null);
    const plane = moment ?? 0;
    const map = useBoardMap(viewer, projectId, run.run_id, quantityArtifact(result.artifacts ?? [], timed ? "temperature_over_time_c" : "temperature_c")?.path ?? null, layer, { plane });
    const look = useResultLook(viewer, map.phase === "ready");
    const board = timed?.board ?? summary;
    const boardLimit = frozen?.limits?.board_c;
    const boardVerdict = board.verdict ?? "unjudged";
    // The part the panels are about: the picked one, else the one the table leads with.
    const focus = parts.find((part) => part.component === selected) ?? parts[0];
    const heated = partsVerdict(parts);
    const analysis = frozen?.analyses.find((item): item is ThermalAnalysis => item.kind === "thermal");
    const spans = useMemo(() => phaseSpans(analysis?.over_time), [analysis]);
    const markers = useMemo<BoardMarker[]>(() => [
        ...parts.filter((part) => part.powerW || part.verdict === "fail").map((part): BoardMarker => ({
            id: part.component, reference: part.name, tone: part.verdict === "fail" ? "bad" : "plain", text: `${part.name} ${Math.round(part.junctionC ?? part.caseC ?? part.boardC ?? NaN) || ""}`.trim(),
            title: `${part.name}: ${celsius(part.junctionC ?? part.caseC ?? part.boardC)}`,
        })),
        // A spot under a part is already named by it.
        ...spots.flatMap((spot, k): BoardMarker[] => (spot.refs?.some((ref) => parts.some((part) => part.component === ref)) ? [] : [
            { id: `spot-${k}`, at: spot, tone: "quiet", text: String(k + 1), title: `Hot spot ${k + 1}: ${celsius(spot.value)} on ${layerName(spot.slice_key)}` },
        ])),
    ], [parts, spots]);
    const pick = (id: string) => {
        setSelected(id);
        const part = parts.find((item) => item.component === id);
        if (part) viewer?.setSelection?.({ reference: part.name });
        const spot = id.startsWith("spot-") ? spots[Number(id.slice(5))] : undefined;
        const under = spot?.refs?.find((ref) => parts.some((item) => item.component === ref));
        if (under) viewer?.setSelection?.({ reference: under.split(":").pop()! });
        if (spot && map.phase === "ready" && map.layers.includes(layerName(spot.slice_key))) setLayer(layerName(spot.slice_key));
    };
    const show = (finding: ShownFinding) => {
        const spot = finding.at ? spots.findIndex((item) => item.x_m === finding.at!.x_m && item.y_m === finding.at!.y_m) : -1;
        const id = finding.objects.find((item) => parts.some((part) => part.component === item)) ?? (spot >= 0 ? `spot-${spot}` : null);
        if (id) pick(id);
    };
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
                    <span className="tabular-nums">{heated.passing} of {parts.length} parts pass</span>
                    <VerdictBadge verdict={heated.verdict} />
                    <span className="tabular-nums">Board {celsius(board.max_temperature_c)}{boardLimit !== undefined && `, limit ${celsius(boardLimit)}`}</span>
                    <VerdictBadge verdict={boardVerdict} />
                    {boardVerdict === "unjudged" && <MissingLinks facts={(report?.missing ?? []).filter((fact) => fact.key === "limits/board_c")} onFact={onFact} />}
                    <span className="tabular-nums text-muted-foreground">Ambient {celsius(summary.ambient_c)}</span>
                </RunBar>
                {row.run?.status === "failed" && <div className="p-2"><RunFailure run={row.run} /></div>}
                <div className="flex min-h-0 flex-[3]">
                    <div className="min-w-0 flex-1">
                    <ResultBoard projectId={projectId} commit={run.commit ?? commit} canMutate={canMutate} visible={visible} viewer={viewer} attachViewer={setViewer}
                        markers={markers} selected={selected} onSelect={pick}>
                        {map.phase === "ready" && (map.layers.length > 1 || map.axis.length > 1) && (
                            <div className="absolute right-3 top-3 z-20 flex gap-2">
                                {map.axis.length > 1 && (
                                    <MapSelect label="Time" value={String(plane)} options={map.axis.map((time, k) => ({ value: String(k), label: `At ${formatSpan(time)}` }))} onChange={(next) => setMoment(Number(next))} />
                                )}
                                <MapSelect label="Layer" value={layer} all="All layers" options={map.layers.map((item) => ({ value: item, label: item }))} onChange={setLayer} />
                            </div>
                        )}
                        <MapLegend map={map} title="Temperature (°C)" stops={look.fieldStops} format={(value) => value.toFixed(1)} />
                    </ResultBoard>
                    </div>
                    {timed && focus && <Curves result={result} part={focus} spans={spans} at={map.phase === "ready" ? map.axis[plane] ?? null : null} />}
                </div>
                <div className="min-h-0 flex-[2] overflow-auto border-t">
                    <PartTable parts={parts} report={report} selected={selected} onSelect={pick} onFact={onFact} />
                </div>
            </div>
            <aside className="flex w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l p-3 text-xs">
                <section className="space-y-1.5">
                    <h3 className="font-semibold">Findings</h3>
                    <FindingList findings={findingsOf(summary, timed !== null)} onShow={show} onFact={onFact} factsOf={(finding) => factsBehind(report, "thermal", finding)} />
                </section>
                {!timed && focus && <HeatedBy summary={summary} component={focus.component} onSelect={pick} />}
                {timed ? <Phases over={timed} /> : <HeatOut summary={summary} setup={frozen} />}
                {spots.length > 0 && (
                    <section className="space-y-1">
                        <h3 className="font-semibold">Hot spots</h3>
                        <ol className="-mx-2">
                            {spots.map((spot, k) => (
                                <li key={`${spot.x_m}:${spot.y_m}:${spot.slice_key}`}>
                                    <button type="button" aria-pressed={selected === `spot-${k}`} onClick={() => pick(`spot-${k}`)}
                                        className={cn("flex w-full gap-2 rounded px-2 py-1 text-left tabular-nums hover:bg-muted", selected === `spot-${k}` && "bg-primary/5")}>
                                        <span className="w-3.5 text-muted-foreground">{k + 1}</span><span>{layerName(spot.slice_key)}</span>
                                        <span className="truncate font-mono text-muted-foreground">{spot.refs?.map((ref) => ref.split(":").pop()).join(", ")}</span>
                                        <span className="ml-auto">{celsius(spot.value)}</span>
                                    </button>
                                </li>
                            ))}
                        </ol>
                    </section>
                )}
                <RunNotes warnings={result.warnings} />
                <Details summary={summary} />
            </aside>
        </div>
    );
}

function Curves({ result, part, spans, at }: { result: ThermalResult; part: PartRow; spans: ReturnType<typeof phaseSpans>; at: number | null }) {
    const lines = useMemo(() => timeline(result, part.component), [part.component, result]);
    const limits = useMemo(() => [["Junction", part.junctionLimitC], ["Case", part.caseLimitC]]
        .flatMap(([name, value]) => (typeof value === "number" ? [{ name: name as string, value }] : [])), [part.caseLimitC, part.junctionLimitC]);
    return (
        <div className="flex min-w-0 flex-1 flex-col border-l">
            <h3 className="px-3 pt-2 font-mono text-xs font-semibold">{part.name}</h3>
            <div className="min-h-0 flex-1">{lines && <TimeChart timeline={lines} limits={limits} spans={spans} at={at} />}</div>
        </div>
    );
}

function Phases({ over }: { over: NonNullable<ThermalSummary["over_time"]> }) {
    return (
        <section className="space-y-1.5">
            <h3 className="font-semibold">Phases</h3>
            <table className="w-full tabular-nums">
                <thead className="text-muted-foreground"><tr><th className="py-1 text-left font-normal">Phase</th><th className="text-right font-normal">Ends</th><th className="text-right font-normal">Heat</th><th className="text-right font-normal">Board</th></tr></thead>
                <tbody>{over.phases.map((phase) => (
                    <tr key={phase.phase} className="border-t"><td className="py-1">{phase.phase}</td><td className="text-right">{formatSpan(phase.end_s)}</td><td className="text-right">{watts(phase.heat_w)}</td><td className="text-right">{celsius(phase.board_c)}</td></tr>
                ))}</tbody>
            </table>
            {over.cycle_drift_k !== undefined && over.cycle_drift_k >= 0.05 && <p className="text-muted-foreground">Last cycle changed by {over.cycle_drift_k.toFixed(1)} K</p>}
        </section>
    );
}

/** What a part's verdict lacks: facts on its own references, not the board's. */
const partGaps = (report: SetupReadiness | null, part: PartRow) => gapsFor(report, "thermal", [], [part.component]);

const cell = (value?: number, limit?: number) => (value === undefined ? "–" : (
    <span className={cn(limit !== undefined && value > limit && "text-destructive")}>{celsius(value)}{limit !== undefined && <span className="text-muted-foreground"> / {limit}</span>}</span>
));

function PartTable({ parts, report, selected, onSelect, onFact }: {
    parts: PartRow[];
    report: SetupReadiness | null;
    selected: string | null;
    onSelect: (component: string) => void;
    onFact: (fact: MissingFact) => void;
}) {
    const timed = parts.some((part) => part.atS !== undefined);
    return (
        <table className="w-full whitespace-nowrap text-xs tabular-nums">
            <thead className="sticky top-0 z-10 bg-background text-muted-foreground">
                <tr>
                    {["Part", "Verdict"].map((name) => <th key={name} className="px-3 py-1.5 text-left font-medium">{name}</th>)}
                    {["Margin", "Junction / limit", "Case / limit", "Board under it", ...(timed ? ["Hottest at", "Over limit from"] : ["Power"])].map((name) => <th key={name} className="px-3 text-right font-medium">{name}</th>)}
                    {/* Takes the room that is left, so the numbers stay beside their part. */}
                    <th className="w-full" aria-hidden />
                </tr>
            </thead>
            <tbody>
                {parts.map((part) => (
                    <tr key={part.component} className={cn("border-t", selected === part.component && "bg-primary/5")}>
                        <td className="px-3 py-1"><button type="button" aria-pressed={selected === part.component} title="Show on the board" onClick={() => onSelect(part.component)} className="font-mono text-primary underline-offset-2 hover:underline">{part.name}</button></td>
                        <td className="px-3 py-1"><VerdictBadge verdict={part.verdict} />{part.verdict === "unjudged" && <MissingLinks facts={partGaps(report, part)} onFact={onFact} />}</td>
                        <td className="px-3 text-right">{part.marginK === undefined ? "–" : `${part.marginK.toFixed(1).replace("-", "\u2212")} K`}</td>
                        <td className="px-3 text-right">{cell(part.junctionC, part.junctionLimitC)}</td>
                        <td className="px-3 text-right">{cell(part.caseC, part.caseLimitC)}</td>
                        <td className="px-3 text-right">{cell(part.boardC)}</td>
                        {timed ? (
                            <>
                                <td className="px-3 text-right">{part.atS === undefined ? "–" : formatSpan(part.atS)}</td>
                                <td className="px-3 text-right">{part.overFromS === undefined ? "–" : <span className="text-destructive">{formatSpan(part.overFromS)}</span>}</td>
                            </>
                        ) : <td className="px-3 text-right">{part.powerW === undefined ? "–" : watts(part.powerW)}</td>}
                        <td aria-hidden />
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

const FACES = { top: "Top", bottom: "Bottom", edges: "Edges" } as const;

function Details({ summary }: { summary: ThermalSummary }) {
    const { energy_balance: energy, coupling, nets } = summary;
    return (
        <Collapsible>
            <CollapsibleTrigger className="group flex items-center gap-1 text-muted-foreground hover:text-foreground">
                <ChevronRight className="size-3.5 transition-transform group-data-[state=open]:rotate-90" aria-hidden /> Details
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-3 pt-2 tabular-nums">
                <table className="w-full">
                    <thead className="text-muted-foreground"><tr><th className="py-1 text-left font-normal">Face, W/(m²K)</th><th className="text-right font-normal">Convection</th><th className="text-right font-normal">Radiation</th></tr></thead>
                    <tbody>{summary.faces.map((face) => (
                        <tr key={face.face} className="border-t"><td className="py-1">{FACES[face.face]}</td><td className="text-right">{face.convection_w_per_m2k.toFixed(1)}</td><td className="text-right">{face.radiation_w_per_m2k.toFixed(1)}</td></tr>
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
                        <thead className="text-muted-foreground"><tr><th className="py-1 text-left font-normal">Net</th><th className="text-right font-normal">Hottest</th></tr></thead>
                        <tbody>{[...nets].sort((a, b) => b.max_temperature_c - a.max_temperature_c).slice(0, 20).map((net) => (
                            <tr key={net.net} className="border-t"><td className="py-1 font-mono">{net.net}</td><td className="text-right">{celsius(net.max_temperature_c)}</td></tr>
                        ))}</tbody>
                    </table>
                )}
            </CollapsibleContent>
        </Collapsible>
    );
}
