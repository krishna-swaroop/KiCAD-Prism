import { useMemo, useState } from "react";
import { ChevronRight, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { SEGMENT_GROUP, segmentItem } from "@/components/ui/studio-tabs";
import { cn } from "@/lib/utils";

import { amps, percent, volts, watts } from "../dc-drop/results/results-model";
import { formatHz, piAnalyses } from "../pi/pi-result";
import { railDetail, railName, runState } from "../pi/rail-list";
import { SERIES } from "../suite/chart-parts";
import { FindingList, RunNotes } from "../suite/finding-list";
import { factsBehind, gapsFor, loadNodes, subjectOf } from "../suite/gaps";
import { NavList } from "../suite/nav-list";
import { NoRunYet, RunBar, RunFailure, type SuiteViewProps } from "../suite/run-view";
import type { DroopExtreme, DroopLoad, DroopSummary } from "../suite/summaries";
import { isBusy, useAnalysisRows } from "../suite/use-analysis";
import { useRunSetup } from "../suite/use-run-setup";
import { MissingLinks, VerdictBadge } from "../suite/verdict";
import type { PdnTransientAnalysis } from "../types";

import { limitsOf, waveform, windowOf, type DroopResult, type TimeWindow, type View } from "./droop-model";
import { WaveChart } from "./wave-chart";

type Case = "step" | "worst";

const cells = (extreme: DroopExtreme | undefined) => [volts(extreme?.droop_v), volts(extreme?.overshoot_v), volts(extreme?.margin_v).replace("-", "\u2212")];
const fine = (value: number) => `${value.toFixed(3)} V`;

/** What a rail's voltage does when its loads step: the dip at each load against its limit, the waveforms, and the resonances behind it. */
export function DroopView(props: SuiteViewProps) {
    const { projectId, setupId, setup, runs, revision, canMutate, running, rail, onRail, onRun, onRefresh, report, onFact, onImpedance } = props;
    const impedance = piAnalyses(setup);
    const analyses = setup.analyses.filter((item): item is PdnTransientAnalysis => item.kind === "pdn-transient");
    const rows = useAnalysisRows<PdnTransientAnalysis, DroopResult>(projectId, setupId, analyses, runs);
    const row = rows.find((item) => item.analysis.impedance === rail) ?? rows[0] ?? null;
    const [picked, setPicked] = useState<string | null>(null);
    const railCheck = impedance.find((item) => item.id === row?.analysis.impedance);
    const subject = railCheck ? subjectOf(report, "droop", railCheck.rails[0]) : null;
    const blockers = railCheck ? gapsFor(report, "droop", [`rail:${railCheck.rails[0]}`, ...setup.loads.filter((l) => l.rail === railCheck.rails[0]).map((l) => `load:${l.id}`)]) : [];

    if (!rows.length || !row) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <Button disabled={!canMutate} onClick={() => void onRefresh()}>Droop checks from the tree</Button>
            </div>
        );
    }
    const summary = row.result?.summary ?? null;
    const load = summary?.loads.find((item) => item.id === picked) ?? summary?.loads[0] ?? null;
    return (
        <div className="flex min-h-0 flex-1">
            <NavList label="Rails" selected={row.analysis.impedance} onSelect={(id) => { onRail(id); setPicked(null); }} items={rows.map((item) => {
                const check = impedance.find((entry) => entry.id === item.analysis.impedance);
                return {
                    id: item.analysis.impedance,
                    title: check ? railName(setup, check) : item.analysis.id,
                    detail: check ? railDetail(setup, check) : "",
                    state: runState(item.run) ?? (item.result ? <RailState summary={item.result.summary} /> : null),
                };
            })} />
            <div className="flex min-w-0 flex-1 flex-col">
                <RunBar title={railCheck ? railName(setup, railCheck) : row.analysis.id} shown={row.shown} revision={revision}
                    busy={running || isBusy(row.run)} canRun={canMutate} onRun={() => void onRun(row.analysis.id)} />
                {row.run?.status === "failed" && row.result && <div className="p-2"><RunFailure run={row.run} /></div>}
                {row.result && summary && load ? (
                    <>
                        <LoadTable loads={summary.loads} selected={load.id} onSelect={setPicked}
                            missing={(item) => (item.verdict === "unjudged" ? <MissingLinks facts={gapsFor(report, "droop", loadNodes(setup, item))} onFact={onFact} /> : null)} />
                        <Waveforms key={`${row.shown?.run_id}:${load.id}`} {...props} result={row.result} load={load} run={row.shown!} />
                    </>
                ) : <NoRunYet run={row.run} facts={subject?.status === "blocked" ? blockers : []} reason={subject?.status === "off" ? subject.reason : null} onFact={onFact} />}
            </div>
            {summary && load && (
                <aside className="flex w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l p-3 text-xs">
                    <section className="space-y-1.5">
                        <h3 className="font-semibold">Findings</h3>
                        <FindingList findings={summary.findings} onFact={onFact} factsOf={(finding) => factsBehind(report, "droop", finding)} />
                    </section>
                    <Resonances load={load} onOpen={(hz) => onImpedance(row.analysis.impedance, hz)} />
                    <Ripple summary={summary} />
                    <Fit summary={summary} />
                    <RunNotes warnings={row.result?.warnings} />
                </aside>
            )}
        </div>
    );
}

function RailState({ summary }: { summary: DroopSummary }) {
    const worst = summary.loads.reduce((a, item) => Math.max(a, item.step?.droop_v ?? item.worst_case?.droop_v ?? 0), 0);
    const failed = summary.loads.some((item) => item.verdict === "fail");
    const judged = summary.loads.some((item) => item.verdict !== "unjudged");
    return <span className={failed ? "text-destructive" : judged ? "text-success" : "text-muted-foreground"}>{volts(worst)}</span>;
}

function LoadTable({ loads, selected, onSelect, missing }: {
    loads: DroopLoad[];
    selected: string;
    onSelect: (id: string) => void;
    missing: (load: DroopLoad) => React.ReactNode;
}) {
    return (
        <div className="max-h-44 shrink-0 overflow-auto border-b">
            <table className="w-full text-xs tabular-nums">
                <thead className="sticky top-0 bg-background text-muted-foreground">
                    <tr>
                        <th rowSpan={2} className="px-3 text-left font-medium">Load</th>
                        <th rowSpan={2} className="px-2 text-left font-medium">Verdict</th>
                        <th colSpan={3} className="border-l px-3 pt-1 text-center font-medium">Load step</th>
                        <th colSpan={3} className="border-l px-3 pt-1 text-center font-medium">Worst case</th>
                    </tr>
                    <tr>{["step", "worst"].flatMap((group) => ["Droop", "Overshoot", "Margin"].map((name) => (
                        <th key={`${group}:${name}`} className={cn("px-3 pb-1 text-right font-normal", name === "Droop" && "border-l")}>{name}</th>
                    )))}</tr>
                </thead>
                <tbody>
                    {loads.map((load) => (
                        <tr key={load.id} className={cn("border-t", selected === load.id && "bg-primary/5")}>
                            <td className="px-3 py-1">
                                <button type="button" aria-pressed={selected === load.id} onClick={() => onSelect(load.id)} className="font-mono text-primary underline-offset-2 hover:underline">{load.part}</button>
                            </td>
                            <td className="px-2 py-1"><VerdictBadge verdict={load.verdict} />{missing(load)}</td>
                            {[...cells(load.step), ...cells(load.worst_case)].map((text, k) => (
                                // react-doctor-disable-next-line no-array-index-as-key - fixed columns: a column's position is its identity
                                <td key={k} className={cn("px-3 py-1 text-right", k % 3 === 0 && "border-l")}>{text}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

const VIEWS: { id: View; label: string; title: string }[] = [
    { id: "edge", label: "Edge", title: "The fast change and the first dip" },
    { id: "settle", label: "Settle", title: "Until the voltage settles" },
    { id: "all", label: "All", title: "Every sample" },
];

function Waveforms({ projectId, result, load, run }: SuiteViewProps & { result: DroopResult; load: DroopLoad; run: import("../types").SimRun }) {
    const frozen = useRunSetup(projectId, run);
    const [mode, setMode] = useState<Case>(load.step ? "step" : "worst");
    const [view, setView] = useState<View>("settle");
    const [zoom, setZoom] = useState<TimeWindow | null>(null);
    const suffix = mode === "worst" ? "-worst" : "";
    const voltage = useMemo(() => waveform(result, `v-${load.id}${suffix}`), [load.id, result, suffix]);
    const current = useMemo(() => waveform(result, `i-${load.id}${suffix}`), [load.id, result, suffix]);
    const window = useMemo(() => zoom ?? (voltage ? windowOf(view, voltage, current) : { from: 0, to: 1 }), [current, view, voltage, zoom]);
    const limits = useMemo(() => limitsOf(frozen, load), [frozen, load]);
    const color = mode === "worst" ? SERIES.other : SERIES.board;
    return (
        <>
            <div className="flex shrink-0 flex-wrap items-center gap-2 px-3 pt-2 text-xs">
                <div className={SEGMENT_GROUP} role="group" aria-label="Load pattern">
                    {([["step", "Load step"], ["worst", "Worst case"]] as const).map(([id, label]) => (
                        <button key={id} type="button" aria-pressed={mode === id} disabled={!(id === "step" ? load.step : load.worst_case)}
                            onClick={() => { setMode(id); setZoom(null); }} className={segmentItem(mode === id)}>{label}</button>
                    ))}
                </div>
                <div className={SEGMENT_GROUP} role="group" aria-label="Time window">
                    {VIEWS.map((item) => {
                        const label = item.id === "edge" && mode === "worst" ? "Deepest dip" : item.label;
                        return (
                            <button key={item.id} type="button" title={item.title} aria-pressed={!zoom && view === item.id}
                                onClick={() => { setView(item.id); setZoom(null); }} className={segmentItem(!zoom && view === item.id)}>{label}</button>
                        );
                    })}
                </div>
                {zoom && <Button variant="ghost" size="xs" onClick={() => setZoom(null)}><RotateCcw className="size-3" aria-hidden /> Reset zoom</Button>}
            </div>
            {voltage ? (
                <div className="flex min-h-0 flex-1 flex-col pb-1">
                    <div className="min-h-0 flex-[3]"><WaveChart wave={voltage} name={`Voltage at ${load.part}`} color={color} window={window} format={fine} limits={limits} onWindow={setZoom} showTime={!current} /></div>
                    {current && <div className="min-h-0 flex-[2]"><WaveChart wave={current} name={`Current of ${load.part}`} color={color} window={window} format={amps} onWindow={setZoom} showTime /></div>}
                </div>
            ) : <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">No waveform</div>}
        </>
    );
}

function Resonances({ load, onOpen }: { load: DroopLoad; onOpen: (hz: number) => void }) {
    if (!load.contributions.length) return null;
    return (
        <section className="space-y-1.5">
            <h3 className="font-semibold">Resonances behind it</h3>
            <table className="w-full tabular-nums">
                <thead className="text-muted-foreground"><tr><th className="py-1 text-left font-normal">Frequency</th><th className="text-right font-normal">Q</th><th className="w-1/2 pl-3 text-left font-normal">Share</th></tr></thead>
                <tbody>
                    {load.contributions.map((item) => (
                        <tr key={item.frequency_hz} className="border-t">
                            <td className="py-1">
                                <button type="button" title="Open in Impedance" onClick={() => onOpen(item.frequency_hz)} className="text-primary underline-offset-2 hover:underline">{formatHz(item.frequency_hz)}</button>
                            </td>
                            <td className="text-right">{item.q > 0 ? item.q.toFixed(1) : <span title="It does not ring">–</span>}</td>
                            <td className="pl-3">
                                <span className="flex items-center gap-2">
                                    <span className="h-1.5 flex-1 overflow-hidden rounded-sm bg-muted"><span className="block h-full rounded-sm bg-primary" style={{ width: `${Math.min(100, 100 * item.share)}%` }} /></span>
                                    <span className="w-11 text-right">{percent(item.share)}</span>
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </section>
    );
}

function Ripple({ summary }: { summary: DroopSummary }) {
    return (
        <section className="space-y-1.5">
            <h3 className="font-semibold">Capacitor ripple current</h3>
            {summary.capacitors.length ? (
                <table className="w-full tabular-nums">
                    <thead className="text-muted-foreground"><tr><th className="py-1 text-left font-normal">Part</th><th className="text-right font-normal">RMS</th><th className="text-right font-normal">Rating</th><th className="text-right font-normal">Heat</th><th className="text-right font-normal">Verdict</th></tr></thead>
                    <tbody>
                        {summary.capacitors.map((item) => (
                            <tr key={item.component} className="border-t">
                                <td className="py-1 font-mono">{item.component.split(":").pop()}</td>
                                <td className="text-right">{amps(item.rms_current_a)}</td>
                                <td className="text-right">{amps(item.limit_a)}</td>
                                <td className="text-right">{watts(item.dissipation_w)}</td>
                                <td className="text-right"><VerdictBadge verdict={item.verdict} /></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : <p className="text-muted-foreground">None calculated</p>}
        </section>
    );
}

function Fit({ summary: { fit, extraction } }: { summary: DroopSummary }) {
    const rows = [
        ["RMS error", percent(fit.rms_relative_error, 2)], ["Order", String(fit.order)], ["Up to", formatHz(fit.f_max_hz)],
        ["Passive", fit.passive ? "Yes" : "No"], ["Below the sweep", fit.low_frequency], ["Extraction", extraction.cached ? "Stored" : "Solved in this run"],
    ];
    return (
        <Collapsible>
            <CollapsibleTrigger className="group flex items-center gap-1 text-muted-foreground hover:text-foreground">
                <ChevronRight className="size-3.5 transition-transform group-data-[state=open]:rotate-90" aria-hidden /> Fit quality
            </CollapsibleTrigger>
            <CollapsibleContent>
                <dl className="mt-1.5 space-y-1">
                    {rows.map(([label, value]) => (
                        <div key={label} className="flex justify-between gap-3"><dt className="shrink-0 text-muted-foreground">{label}</dt><dd className="text-right tabular-nums">{value}</dd></div>
                    ))}
                </dl>
            </CollapsibleContent>
        </Collapsible>
    );
}
