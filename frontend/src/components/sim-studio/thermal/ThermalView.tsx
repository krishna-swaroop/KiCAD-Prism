import { useMemo, useState } from "react";
import { ChevronRight, Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { watts } from "../dc-drop/results/results-model";
import { gradientOf, useResultLook } from "../result-look";
import type { BoardMarker } from "../suite/board-markers";
import { FindingList } from "../suite/finding-list";
import { factsBehind, gapsFor } from "../suite/gaps";
import { celsius, type ShownFinding } from "../suite/quantities";
import { ResultBoard } from "../suite/result-board";
import { NoRunYet, RunBar, RunFailure, type SuiteViewProps } from "../suite/run-view";
import type { ThermalSummary } from "../suite/summaries";
import { isBusy, useAnalysisRows, type AnalysisRow } from "../suite/use-analysis";
import { useRunSetup } from "../suite/use-run-setup";
import { MissingLinks, VerdictBadge } from "../suite/verdict";
import type { MissingFact, SetupReadiness, ThermalAnalysis } from "../types";

import { boardVerdict, hotSpots, layerName, partRows, partsVerdict, type PartRow, type ThermalResult } from "./thermal-model";
import { useTemperatureMap } from "./use-temperature-map";

type Row = AnalysisRow<ThermalAnalysis, ThermalResult>;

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
    const parts = useMemo(() => partRows(summary, frozen), [frozen, summary]);
    const spots = useMemo(() => hotSpots(result), [result]);
    const [viewer, setViewer] = useState<PrismSemanticViewerElement | null>(null);
    const [layer, setLayer] = useState<string | null>(null);
    const [selected, setSelected] = useState<string | null>(null);
    const map = useTemperatureMap(viewer, projectId, run, result, layer);
    const look = useResultLook(viewer, map.phase === "ready");
    const board = boardVerdict(summary, frozen);
    const heated = partsVerdict(parts);
    const markers = useMemo<BoardMarker[]>(() => [
        ...parts.filter((part) => part.powerW || part.verdict === "fail").map((part): BoardMarker => ({
            id: part.component, reference: part.name, tone: part.verdict === "fail" ? "bad" : "plain", text: `${part.name} ${Math.round(part.junctionC ?? part.caseC ?? part.boardC ?? NaN) || ""}`.trim(),
            title: `${part.name}: ${celsius(part.junctionC ?? part.caseC ?? part.boardC)}`,
        })),
        ...spots.map((spot, k): BoardMarker => ({ id: `spot-${k}`, at: spot, tone: "quiet", text: String(k + 1), title: `Hot spot ${k + 1}: ${celsius(spot.value)} on ${layerName(spot.slice_key)}` })),
    ], [parts, spots]);
    const pick = (id: string) => {
        setSelected(id);
        const part = parts.find((item) => item.component === id);
        if (part) viewer?.setSelection?.({ reference: part.name });
        const spot = id.startsWith("spot-") ? spots[Number(id.slice(5))] : undefined;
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
                    <span className="tabular-nums">{heated.passing} of {parts.length} parts pass</span>
                    <VerdictBadge verdict={heated.verdict} />
                    <span className="tabular-nums">Board {celsius(summary.max_temperature_c)}{board.limitC !== undefined && `, limit ${celsius(board.limitC)}`}</span>
                    <VerdictBadge verdict={board.verdict} />
                    {board.verdict === "unjudged" && <MissingLinks facts={(report?.missing ?? []).filter((fact) => fact.key === "limits/board_c")} onFact={onFact} />}
                    <span className="tabular-nums text-muted-foreground">Ambient {celsius(summary.ambient_c)}</span>
                </RunBar>
                {row.run?.status === "failed" && <div className="p-2"><RunFailure run={row.run} /></div>}
                <div className="min-h-0 flex-[3]">
                    <ResultBoard projectId={projectId} commit={run.commit ?? commit} canMutate={canMutate} visible={visible} viewer={viewer} attachViewer={setViewer}
                        markers={markers} selected={selected} onSelect={pick}>
                        {map.phase === "loading" && <Badge variant="secondary" className="absolute left-3 top-3 z-20"><Loader2 className="animate-spin" aria-hidden /> Loading map</Badge>}
                        {map.phase === "failed" && <Badge variant="destructive" className="absolute left-3 top-3 z-20">{map.error}</Badge>}
                        {map.phase === "ready" && (
                            <>
                                {map.layers.length > 1 && (
                                    <div className="absolute right-3 top-3 z-20">
                                        <Select value={layer ?? "all"} onValueChange={(value) => setLayer(value === "all" ? null : value)}>
                                            <SelectTrigger size="sm" aria-label="Layer" className="h-7 bg-background/95 text-xs dark:bg-background/95"><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all" className="text-xs">All layers</SelectItem>
                                                {map.layers.map((item) => <SelectItem key={item} value={item} className="text-xs">{item}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                )}
                                <div className="absolute bottom-3 right-3 z-20 rounded-md border bg-background/95 px-3 py-2 text-xs shadow-sm backdrop-blur">
                                    <div className="mb-1 font-medium">Temperature (°C)</div>
                                    <div className="h-2 w-48 rounded-sm" style={{ background: gradientOf(look.fieldStops) }} />
                                    <div className="mt-1 flex justify-between tabular-nums text-muted-foreground"><span>{map.range[0].toFixed(1)}</span><span>{map.range[1].toFixed(1)}</span></div>
                                </div>
                            </>
                        )}
                    </ResultBoard>
                </div>
                <div className="min-h-0 flex-[2] overflow-auto border-t">
                    <PartTable parts={parts} report={report} selected={selected} onSelect={pick} onFact={onFact} />
                </div>
            </div>
            <aside className="flex w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l p-3 text-xs">
                <section className="space-y-1.5">
                    <h3 className="font-semibold">Findings</h3>
                    <FindingList findings={summary.findings ?? []} onShow={show} onFact={onFact} factsOf={(finding) => factsBehind(report, "thermal", finding)} />
                </section>
                {spots.length > 0 && (
                    <section className="space-y-1">
                        <h3 className="font-semibold">Hot spots</h3>
                        <ol>
                            {spots.map((spot, k) => (
                                <li key={`${spot.x_m}:${spot.y_m}:${spot.slice_key}`}>
                                    <button type="button" aria-pressed={selected === `spot-${k}`} onClick={() => pick(`spot-${k}`)}
                                        className={cn("flex w-full gap-2 rounded px-2 py-1 text-left tabular-nums hover:bg-muted", selected === `spot-${k}` && "bg-primary/5")}>
                                        <span className="text-muted-foreground">{k + 1}</span><span>{layerName(spot.slice_key)}</span>
                                        <span className="truncate font-mono text-muted-foreground">{spot.refs?.map((ref) => ref.split(":").pop()).join(", ")}</span>
                                        <span className="ml-auto">{celsius(spot.value)}</span>
                                    </button>
                                </li>
                            ))}
                        </ol>
                    </section>
                )}
                <Details summary={summary} />
            </aside>
        </div>
    );
}

/** What a part's verdict lacks: facts on its own references, not the board's. */
const partGaps = (report: SetupReadiness | null, part: PartRow) => gapsFor(report, "thermal", [], [part.component]);

function PartTable({ parts, report, selected, onSelect, onFact }: {
    parts: PartRow[];
    report: SetupReadiness | null;
    selected: string | null;
    onSelect: (component: string) => void;
    onFact: (fact: MissingFact) => void;
}) {
    const cell = (value?: number, limit?: number) => (value === undefined ? "–" : (
        <span className={cn(limit !== undefined && value > limit && "text-destructive")}>{celsius(value)}{limit !== undefined && <span className="text-muted-foreground"> / {limit}</span>}</span>
    ));
    return (
        <table className="w-full text-xs tabular-nums">
            <thead className="sticky top-0 z-10 bg-background text-muted-foreground">
                <tr>
                    {["Part", "Verdict"].map((name) => <th key={name} className="px-3 py-1.5 text-left font-medium">{name}</th>)}
                    {["Margin", "Junction / limit", "Case / limit", "Board under it", "Power"].map((name) => <th key={name} className="px-3 text-right font-medium">{name}</th>)}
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
                        <td className="px-3 text-right">{part.powerW === undefined ? "–" : watts(part.powerW)}</td>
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
                    {[["Heat in", watts(energy.sources_w)], ["Heat out", watts(energy.losses_w)], ["Balance error", energy.relative_error.toExponential(1)],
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
