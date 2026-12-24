import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ResizablePanel } from "@/components/ui/resizable-panel";
import { SEGMENT_GROUP, segmentItem } from "@/components/ui/studio-tabs";

import { amps, percent, volts, watts } from "../dc-drop/results/format";
import { formatHz, piAnalyses } from "../pi/pi-result";
import { railName, railVolts, runState } from "../pi/rail-list";
import { Bar } from "../suite/bar";
import { SERIES } from "../suite/chart-parts";
import { CursorReadout, signed, useCursors, type ReadLine } from "../suite/cursors";
import { Disclosure } from "../suite/disclosure";
import { FindingList, RunNotes } from "../suite/finding-list";
import { factsBehind, gapsFor, loadNodes, subjectOf } from "../suite/gaps";
import { Facts, ItemList } from "../suite/item-list";
import { formatTime } from "../suite/quantities";
import { NoRunYet, RunBar, RunFailure, type SuiteViewProps } from "../suite/run-view";
import type { DroopExtreme, DroopLoad, DroopSummary } from "../suite/summaries";
import { isBusy, useAnalysisRows } from "../suite/use-analysis";
import { useRunSetup } from "../suite/use-run-setup";
import { MissingLinks, VerdictBadge } from "../suite/verdict";
import type { PdnTransientAnalysis, SimRun } from "../types";

import { about, endOf, extremesOf, limitsOf, marginOf, valueAt, waveform, windowOf, withLead, type DroopResult, type TimeWindow, type View } from "./droop-model";
import { WaveChart } from "./wave-chart";

type Case = "step" | "release" | "worst";

/** What a rail's voltage does when its loads step and fall back: the swing at each load against its limit, the waveforms, and the resonances behind it. */
export function DroopView(props: SuiteViewProps) {
    const { projectId, setupId, setup, runs, revision, canMutate, running, rail, onRail, onRun, onRefresh, report, onFact, onImpedance } = props;
    const impedance = piAnalyses(setup);
    const analyses = setup.analyses.filter((item): item is PdnTransientAnalysis => item.kind === "pdn-transient");
    const rows = useAnalysisRows<PdnTransientAnalysis, DroopResult>(projectId, setupId, analyses, runs);
    const row = rows.find((item) => item.analysis.impedance === rail) ?? rows[0] ?? null;
    const [picked, setPicked] = useState<string | null>(null);
    const checkOf = (id: string) => impedance.find((item) => item.id === id);
    if (!row) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <Button disabled={!canMutate} onClick={() => void onRefresh()}>Droop checks from the tree</Button>
            </div>
        );
    }
    const check = checkOf(row.analysis.impedance);
    const subject = check ? subjectOf(report, "droop", check.rails[0]) : null;
    const blockers = check ? gapsFor(report, "droop", [`rail:${check.rails[0]}`, ...setup.loads.filter((l) => l.rail === check.rails[0]).map((l) => `load:${l.id}`)]) : [];
    const summary = row.result?.summary ?? null;
    const loads = nearestFirst(summary?.loads ?? []);
    const load = loads.find((item) => item.id === picked) ?? loads[0] ?? null;
    const title = check ? railName(setup, check) : row.analysis.id;
    return (
        <div className="flex min-h-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col">
                <RunBar title={load ? <>{title} at <span className="font-mono">{load.part}</span></> : title} shown={row.shown} revision={revision}
                    busy={running || isBusy(row.run)} canRun={canMutate} onRun={() => void onRun(row.analysis.id)}>
                    {load && <VerdictBadge verdict={load.verdict} />}
                </RunBar>
                {row.run?.status === "failed" && row.result && <div className="p-2"><RunFailure run={row.run} /></div>}
                {row.result && load
                    ? <Waveforms key={`${row.shown?.run_id}:${load.id}`} projectId={projectId} result={row.result} load={load} run={row.shown!} />
                    : <NoRunYet run={row.run} facts={subject?.status === "blocked" ? blockers : []} reason={subject?.status === "off" ? subject.reason : null} onFact={onFact} />}
            </div>
            <ResizablePanel side="left" storageKey="prism.sim.droop.side" defaultWidth={400} minWidth={300} maxWidth={600} aria-label="Loads" className="border-l">
                <div className="h-full space-y-5 overflow-y-auto p-3 text-xs">
                    <ItemList head={["Load", "Step", "Release", "Worst", "Margin"]} group={row.analysis.id} selected={load?.id}
                        onSelect={(id, group) => { onRail(rows.find((item) => item.analysis.id === group)!.analysis.impedance); setPicked(id); }}
                        groups={rows.map((item) => {
                            const own = checkOf(item.analysis.impedance);
                            return {
                                id: item.analysis.id, title: own ? railName(setup, own) : item.analysis.id, detail: own && railVolts(setup, own), state: runState(item.run),
                                rows: nearestFirst(item.result?.summary.loads ?? []).map((entry) => ({
                                    id: entry.id, name: entry.part, mono: true, cells: [swing(entry.step), swing(entry.release), swing(entry.worst_case), <Margin volt={marginOf(entry)} />],
                                })),
                            };
                        })} />
                    {summary && load && (
                        <>
                            <section className="space-y-2">
                                <h3 className="font-mono text-sm font-semibold">{load.part}</h3>
                                <Extremes load={load} />
                                {load.verdict === "unjudged" && <MissingLinks facts={gapsFor(report, "droop", loadNodes(setup, load))} onFact={onFact} />}
                            </section>
                            {load.contributions.length > 0 && <Resonances load={load} onOpen={(hz) => onImpedance(row.analysis.impedance, hz)} />}
                            {summary.findings.length > 0 && (
                                <section className="space-y-1">
                                    <h3 className="font-semibold">Findings</h3>
                                    <FindingList findings={summary.findings} onFact={onFact} factsOf={(finding) => factsBehind(report, "droop", finding)} />
                                </section>
                            )}
                            <div className="space-y-2">
                                {summary.capacitors.length > 0 && <Ripple summary={summary} />}
                                <RunNotes warnings={row.result?.warnings} />
                                <Fit summary={summary} />
                            </div>
                        </>
                    )}
                </div>
            </ResizablePanel>
        </div>
    );
}

/** The load nearest its limit first; those nothing judged by how far they dip. */
const nearestFirst = (loads: DroopLoad[]) => [...loads].sort((a, b) =>
    (marginOf(a) ?? Infinity) - (marginOf(b) ?? Infinity) || (b.worst_case ?? b.step)!.droop_v - (a.worst_case ?? a.step)!.droop_v);

/** The larger way a voltage moves. */
const swing = (item: DroopExtreme | undefined) => (!item ? "–" : item.droop_v >= item.overshoot_v ? `−${brief(item.droop_v)}` : `+${brief(item.overshoot_v)}`);
/** To a tenth of a millivolt: a list is compared, not read off. */
const brief = (value: number) => (value >= 0.0995 && value < 1 ? `${Math.round(value * 1e3)} mV` : value >= 1e-3 && value < 1 ? `${(value * 1e3).toFixed(1)} mV` : volts(value));

function Margin({ volt }: { volt: number | undefined }) {
    if (volt === undefined) return <span className="text-muted-foreground">No limit</span>;
    return volt < 0 ? <span className="font-medium text-destructive">{brief(-volt)} over</span> : <span>{brief(volt)}</span>;
}

/** How far each pattern pulls the voltage down and lets it swing up. */
function Extremes({ load }: { load: DroopLoad }) {
    const cases = [["Step", load.step], ["Release", load.release], ["Worst case", load.worst_case]].filter((item): item is [string, DroopExtreme] => !!item[1]);
    const rows: [string, (item: DroopExtreme) => string][] = [
        ["Dips by", (item) => volts(item.droop_v)], ["Rises by", (item) => volts(item.overshoot_v)],
        ["Lowest", (item) => `${item.min_v.toFixed(3)} V`], ["Highest", (item) => `${item.max_v.toFixed(3)} V`],
    ];
    return (
        <table className="w-full tabular-nums">
            <thead className="text-muted-foreground"><tr><th className="sr-only">Quantity</th>{cases.map(([name]) => <th key={name} className="pb-0.5 text-right font-normal">{name}</th>)}</tr></thead>
            <tbody>{rows.map(([name, text]) => <tr key={name}><td className="py-px text-muted-foreground">{name}</td>{cases.map(([key, item]) => <td key={key} className="text-right">{text(item)}</td>)}</tr>)}</tbody>
        </table>
    );
}

const VIEWS: { id: View; label: string; title: string }[] = [
    { id: "edge", label: "Edge", title: "The fast change and the first swing" },
    { id: "settle", label: "Settle", title: "Until the voltage settles" },
    { id: "all", label: "All", title: "Every sample" },
];

const SUFFIX: Record<Case, string> = { step: "", release: "-release", worst: "-worst" };

const signedVolts = (value: number) => signed(value, volts);

function Waveforms({ projectId, result, load, run }: { projectId: string; result: DroopResult; load: DroopLoad; run: SimRun }) {
    const frozen = useRunSetup(projectId, run);
    const cursors = useCursors();
    const [mode, setMode] = useState<Case>(load.step ? "step" : "worst");
    const [view, setView] = useState<View>("settle");
    const [zoom, setZoom] = useState<TimeWindow | null>(null);
    const id = `${load.id}${SUFFIX[mode]}`;
    // The voltage as its change from where it starts: millivolts on a rail of volts.
    const raw = useMemo(() => waveform(result, `v-${id}`), [id, result]);
    const start = raw?.v[0] ?? load.start_v;
    const drawn = useMemo(() => waveform(result, `i-${id}`), [id, result]);
    const [voltage, current] = useMemo(() => [withLead(about(raw, start), endOf(raw, drawn)), withLead(drawn, endOf(raw, drawn))], [drawn, raw, start]);
    const window = useMemo(() => zoom ?? (raw ? windowOf(view, about(raw, start)!, drawn) : { from: 0, to: 1 }), [drawn, raw, start, view, zoom]);
    const limits = useMemo(() => { const own = limitsOf(frozen, { rail: load.rail, start_v: start }); return own && { low: own.low - start, high: own.high - start }; }, [frozen, load.rail, start]);
    const marks = useMemo(() => (voltage ? extremesOf(voltage).map(({ t, v }) => ({
        key: `${t}`, x: t, y: v, name: signedVolts(v), value: `at ${formatTime(t)}`, below: v < 0, tone: limits && (v < limits.low || v > limits.high) ? "bad" as const : "plain" as const,
    })) : []), [limits, voltage]);
    const rise = mode === "release" ? load.inductor_rise_v : undefined;
    const floor = useMemo(() => (rise ? { value: rise, name: `At least ${signedVolts(rise)}: the output inductor` } : null), [rise]);
    const lines = useMemo(() => [
        ...(voltage ? [{ key: "v", name: "Voltage", color: SERIES.board, wave: voltage, format: signedVolts, change: (a: number, b: number) => signedVolts(b - a) }] : []),
        ...(current ? [{ key: "i", name: "Current", color: SERIES.other, wave: current, format: amps }] : []),
    ].map(({ wave, ...line }): ReadLine => ({ ...line, at: (t) => valueAt(wave, t) })), [current, voltage]);
    const small = !!voltage && Math.max(...voltage.v.map(Math.abs)) < 1e-3;
    const [scale, unit] = small ? [1e6, "µV"] : [1e3, "mV"];
    return (
        <>
            <div className="flex shrink-0 flex-wrap items-center gap-2 px-3 py-2 text-xs">
                <div className={SEGMENT_GROUP} role="group" aria-label="Load pattern">
                    {([["step", "Load step", load.step], ["release", "Load release", load.release], ["worst", "Worst case", load.worst_case]] as const).map(([id, label, found]) => (
                        <button key={id} type="button" aria-pressed={mode === id} disabled={!found}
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
                <div className="flex min-h-0 flex-1 flex-col">
                    <div className="min-h-0 flex-[4]">
                        <WaveChart wave={voltage} line={lines[0]} lines={lines} name="Voltage" window={window} zero limits={limits} limitText={signedVolts} marks={marks} floor={floor} cursors={cursors}
                            tick={(value) => (Math.abs(value) < 1e-12 ? `${+start.toPrecision(4)} V` : `${value < 0 ? "−" : "+"}${+(Math.abs(value) * scale).toPrecision(3)} ${unit}`)} onWindow={setZoom} showTime={!current} />
                    </div>
                    {current && (
                        <div className="min-h-0 flex-1 basis-0">
                            <WaveChart wave={current} line={lines[1]} lines={lines} name="Current" window={window} cursors={cursors} tick={(value) => amps(value)} onWindow={setZoom} strip showTime />
                        </div>
                    )}
                    <CursorReadout cursors={cursors} name="Time" format={formatTime} apart={(a, b) => `${formatTime(Math.abs(b - a))}${a === b ? "" : `, ${formatHz(1 / Math.abs(b - a))}`}`} lines={lines} range={{ low: window.from, high: window.to }} />
                </div>
            ) : <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">No waveform</div>}
        </>
    );
}

/** What rings after the step, the largest part of the dip first. */
function Resonances({ load, onOpen }: { load: DroopLoad; onOpen: (hz: number) => void }) {
    const top = Math.max(...load.contributions.map((item) => item.share));
    return (
        <section className="space-y-1">
            <h3 className="font-semibold">Resonances behind it</h3>
            <ItemList head={["Frequency", "Q", "", "Share"]} selected={undefined} onSelect={(id) => onOpen(Number(id))} groups={[{
                id: "resonances",
                rows: load.contributions.map((item) => ({
                    id: String(item.frequency_hz), name: formatHz(item.frequency_hz), title: "Open in Impedance",
                    cells: [item.q > 0 ? item.q.toFixed(1) : <span title="It does not ring">–</span>, <Bar share={item.share / top} className="w-20" />, percent(item.share, 0)],
                })),
            }]} />
        </section>
    );
}

function Ripple({ summary }: { summary: DroopSummary }) {
    const rated = summary.capacitors.some((item) => item.limit_a !== undefined);
    return (
        <Disclosure title="Ripple current of the capacitors" count={summary.capacitors.length}>
            <table className="w-full">
                <thead className="text-muted-foreground"><tr><th className="pb-1 text-left font-normal">Part</th><th className="text-right font-normal">RMS</th>{rated && <th className="text-right font-normal">Rating</th>}<th className="text-right font-normal">Heat</th></tr></thead>
                <tbody>
                    {summary.capacitors.map((item) => (
                        <tr key={item.component} className="border-t border-border/60">
                            <td className="py-1 font-mono">{item.component.split(":").pop()}</td>
                            <td className={item.verdict === "fail" ? "text-right font-medium text-destructive" : "text-right"}>{amps(item.rms_current_a)}</td>
                            {rated && <td className="text-right text-muted-foreground">{item.limit_a === undefined ? "–" : amps(item.limit_a)}</td>}
                            <td className="text-right">{watts(item.dissipation_w)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Disclosure>
    );
}

function Fit({ summary: { fit, extraction } }: { summary: DroopSummary }) {
    return (
        <Disclosure title="Fit quality">
            <Facts items={[
                ["RMS error", percent(fit.rms_relative_error, 2)], ["Order", fit.order], ["Up to", formatHz(fit.f_max_hz)],
                ["Passive", fit.passive ? "Yes" : "No"], ["Below the sweep", fit.low_frequency], ["Extraction", extraction.cached ? "Stored" : "Solved in this run"],
            ]} />
        </Disclosure>
    );
}
