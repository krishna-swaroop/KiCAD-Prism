import { lazy, Suspense, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ResizablePanel } from "@/components/ui/resizable-panel";
import { SEGMENT_GROUP, segmentItem } from "@/components/ui/studio-tabs";

import { amps, percent, volts, watts } from "../dc-drop/results/format";
import { formatHz, piAnalyses } from "../pi/pi-result";
import { railName, railVolts, runState } from "../pi/rail-list";
import { Bar } from "../suite/bar";
import { SERIES } from "../suite/chart-parts";
import { CursorReadout, signed, useCursors, type Cursors, type ReadLine } from "../suite/cursors";
import { Disclosure } from "../suite/disclosure";
import { FindingList, RunNotes } from "../suite/finding-list";
import { factsBehind, gapsFor, loadNodes, railNodes, subjectOf } from "../suite/gaps";
import { Facts, ItemList } from "../suite/item-list";
import { formatTime } from "../suite/quantities";
import { NoRunYet, RunBar, RunFailure, type SuiteViewProps } from "../suite/run-view";
import type { DroopConverter, DroopExtreme, DroopLoad, DroopSummary } from "../suite/summaries";
import { isBusy, useAnalysisRows } from "../suite/use-analysis";
import { useRunSetup } from "../suite/use-run-setup";
import { MissingLinks, VerdictBadge } from "../suite/verdict";
import type { PdnTransientAnalysis, SimRun } from "../types";

import { limitsOf, marginOf, originOf, pulseOf, turnsOf, valueAt, windowOf, worstOf, type DroopResult, type Played, type TimeWindow, type View, type Waveform } from "./droop-model";

const WaveChart = lazy(() => import("./wave-chart").then((module) => ({ default: module.WaveChart })));

/** What a rail's voltage does when its loads step and fall back: the swing at each load against its limit, the waveforms, and the resonances behind it. */
export function DroopView(props: SuiteViewProps) {
    const { projectId, setupId, setup, runs, revision, canMutate, running, rail, onRail, onRun, onRefresh, report, onFact, onImpedance } = props;
    const impedance = piAnalyses(setup);
    const analyses = setup.analyses.filter((item): item is PdnTransientAnalysis => item.kind === "pdn-transient");
    const rows = useAnalysisRows<PdnTransientAnalysis, DroopResult>(projectId, setupId, analyses, runs);
    const row = rows.find((item) => item.analysis.impedance === rail) ?? rows.find((item) => item.run) ?? rows[0] ?? null;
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
    const blockers = check ? gapsFor(report, "droop", railNodes(setup, check.rails[0])) : [];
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
                        onSelect={(id, group) => {
                            const impedance = rows.find((item) => item.analysis.id === group)?.analysis.impedance;
                            if (impedance) onRail(impedance);
                            setPicked(id);
                        }}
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
                                {summary.converters.flatMap((item) => (item.rail === load.rail ? [<Converter key={item.converter} converter={item} />] : []))}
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
        ...(cases.some(([, item]) => item.converter_limited_s) ? [["Inductor at its limit", (item) => (item.converter_limited_s ? formatTime(item.converter_limited_s) : "–")] as [string, (item: DroopExtreme) => string]] : []),
        ["Lowest", (item) => `${item.min_v.toFixed(3)} V`], ["Highest", (item) => `${item.max_v.toFixed(3)} V`],
    ];
    return (
        <table className="w-full tabular-nums">
            <thead className="text-muted-foreground"><tr><th className="sr-only">Quantity</th>{cases.map(([name]) => <th key={name} className="pb-0.5 text-right font-normal">{name}</th>)}</tr></thead>
            <tbody>{rows.map(([name, text]) => <tr key={name}><td className="py-px text-muted-foreground">{name}</td>{cases.map(([key, item]) => <td key={key} className="text-right">{text(item)}</td>)}</tr>)}</tbody>
        </table>
    );
}

/** The control loop that holds the rail. */
function Converter({ converter }: { converter: DroopConverter }) {
    return (
        <Facts items={[
            ["Converter", <span className="font-mono">{converter.component.split(":").pop()}</span>],
            ["Control bandwidth", <>{converter.bandwidth_assumed && <span className="text-warning">Assumed </span>}{formatHz(converter.crossover_hz ?? converter.bandwidth_hz)}</>],
            ["Phase margin", converter.phase_margin_deg !== undefined && `${converter.phase_margin_deg.toFixed(0)}°`],
        ]} />
    );
}

const VIEWS: Record<View, string> = { all: "Whole", step: "Step", release: "Release", worst: "Worst point" };

const signedVolts = (value: number) => signed(value, volts);

function Waveforms({ projectId, result, load, run }: { projectId: string; result: DroopResult; load: DroopLoad; run: SimRun }) {
    const frozen = useRunSetup(projectId, run);
    const cursors = useCursors();
    const [pulse, worst] = useMemo(() => [pulseOf(result, load.id), worstOf(result, load)], [load, result]);
    const [atWorst, setAtWorst] = useState(!pulse);
    const [view, setView] = useState<View>("all");
    const [zoom, setZoom] = useState<TimeWindow | null>(null);
    const shown = atWorst ? worst : pulse;
    if (!shown) return <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">No waveform</div>;
    const views: View[] = atWorst ? ["all", "worst"] : shown.edges.length > 1 ? ["all", "step", "release"] : ["all", "step"];
    const pick = (next: { worst?: boolean; view?: View }) => {
        setAtWorst(next.worst ?? atWorst);
        setView(next.view ?? "all");
        setZoom(null);
    };
    return (
        <>
            <div className="flex shrink-0 flex-wrap items-center gap-2 px-3 py-2 text-xs">
                <div className={SEGMENT_GROUP} role="group" aria-label="Load pattern">
                    {([[false, "Load pulse", pulse], [true, "Worst case", worst]] as const).map(([id, label, found]) => (
                        <button key={label} type="button" aria-pressed={atWorst === id} disabled={!found} onClick={() => pick({ worst: id })} className={segmentItem(atWorst === id)}>{label}</button>
                    ))}
                </div>
                <div className={SEGMENT_GROUP} role="group" aria-label="Time window">
                    {views.map((id) => <button key={id} type="button" aria-pressed={!zoom && view === id} onClick={() => pick({ view: id })} className={segmentItem(!zoom && view === id)}>{VIEWS[id]}</button>)}
                </div>
                {zoom && <Button variant="ghost" size="xs" onClick={() => setZoom(null)}><RotateCcw className="size-3" aria-hidden /> Reset zoom</Button>}
            </div>
            <Waves part={load.part} shown={shown} window={zoom ?? windowOf(view, shown)} limits={limitsOf(frozen, { rail: load.rail, start_v: shown.start })} cursors={cursors} onWindow={setZoom} />
        </>
    );
}

/** A case's voltage over its current, on one time axis. */
function Waves({ part, shown, window: { from, to }, limits: bounds, cursors, onWindow }: {
    part: string; shown: Played; window: TimeWindow; limits: { low: number; high: number } | null; cursors: Cursors; onWindow: (window: TimeWindow) => void;
}) {
    const { voltage, current, inductor, start, edges } = shown;
    const window = useMemo(() => ({ from, to }), [from, to]);
    const [low, high] = [bounds && bounds.low - start, bounds && bounds.high - start];
    const limits = useMemo(() => (low === null || high === null ? null : { low, high }), [high, low]);
    const marks = useMemo(() => turnsOf(shown).map(({ t, v, edge }) => ({
        key: `${t}`, x: t, y: v, name: signedVolts(v), value: `after ${formatTime(t - edge)}`, below: v < 0, tone: limits && (v < limits.low || v > limits.high) ? "bad" as const : "plain" as const,
    })), [limits, shown]);
    const [volt, amp] = useMemo(() => {
        const read = (wave: Waveform | null, line: Omit<ReadLine, "at">) => (wave ? [{ wave, line: { ...line, at: (t: number) => valueAt(wave, t) } }] : []);
        return [
            read(voltage, { key: "v", name: "Voltage", color: SERIES.board, format: signedVolts, change: (a, b) => signedVolts(b - a) }),
            [
                ...read(current, { key: "i", name: inductor ? part : "Current", color: SERIES.other, format: amps }),
                ...read(inductor, { key: "l", name: "Inductor", color: SERIES.quiet, format: amps }),
            ],
        ];
    }, [current, inductor, part, voltage]);
    const right = amp.length > 1 ? 70 : undefined;
    const origin = originOf(window, edges);
    const time = (t: number) => formatTime(t - origin, (to - from) / 500);
    const [scale, unit] = Math.max(...voltage.v.map(Math.abs)) < 1e-3 ? [1e6, "µV"] : [1e3, "mV"];
    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-[4]">
                <Suspense fallback={null}><WaveChart waves={volt} right={right} name="Voltage" window={window} edges={edges} origin={origin} zero limits={limits} limitText={signedVolts} marks={marks} cursors={cursors}
                    tick={(value) => (Math.abs(value) < 1e-12 ? `${+start.toPrecision(4)} V` : `${value < 0 ? "−" : "+"}${+(Math.abs(value) * scale).toPrecision(3)} ${unit}`)} onWindow={onWindow} showTime={!current} /></Suspense>
            </div>
            {current && (
                <div className="min-h-0 flex-1 basis-0">
                    <Suspense fallback={null}><WaveChart waves={amp} right={right} name="Current" window={window} edges={edges} origin={origin} cursors={cursors} tick={(value) => amps(value)} onWindow={onWindow} strip showTime /></Suspense>
                </div>
            )}
            <CursorReadout cursors={cursors} name={origin ? "After the release" : "Time"} format={time} apart={(a, b) => `${formatTime(Math.abs(b - a))}${a === b ? "" : `, ${formatHz(1 / Math.abs(b - a))}`}`} lines={[...volt, ...amp].map(({ line }) => line)} range={{ low: from, high: to }} />
        </div>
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
