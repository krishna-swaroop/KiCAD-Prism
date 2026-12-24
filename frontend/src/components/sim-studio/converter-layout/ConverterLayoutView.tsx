import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { ResizablePanel } from "@/components/ui/resizable-panel";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { density } from "../dc-drop/results/format";
import { needOf } from "../dc-drop/readiness";
import { formatHz, formatOhm } from "../pi/pi-result";
import { useResultLook } from "../result-look";
import { gridField } from "../suite/board-cursors";
import type { BoardMarker, BoardPath } from "../suite/board-markers";
import { FindingList, RunNotes } from "../suite/finding-list";
import { gapsFor } from "../suite/gaps";
import { MapBar, MapLegend, MapSelect } from "../suite/map-controls";
import { Disclosure } from "../suite/disclosure";
import { Facts, ItemList } from "../suite/item-list";
import { formatHenry, layerName, type ShownFinding } from "../suite/quantities";
import { ResultBoard } from "../suite/result-board";
import { NoRunYet, RunBar, RunFailure, type SuiteViewProps } from "../suite/run-view";
import type { ConverterLoop, FieldPoint } from "../suite/summaries";
import { useBoardMap } from "../suite/use-board-map";
import { isBusy, useAnalysisRows, type AnalysisRow } from "../suite/use-analysis";
import { useRunSetup } from "../suite/use-run-setup";
import { MissingLinks, VerdictBadge } from "../suite/verdict";
import type { LoopInductanceAnalysis, MissingFact, SetupReadiness, SimSetup } from "../types";

import { LoopCapacitorFacts, LoopCapacitorList } from "./loop-capacitors";
import { densityPath, directionPaths, findingsOf, leaf, limitFact, loopRows, mainCapacitor, mainLayer, pathOf, shareAt, viasOf, type LoopResult, type LoopRow } from "./loop-model";

const ShareChart = lazy(() => import("./share-chart").then((module) => ({ default: module.ShareChart })));

type Row = AnalysisRow<LoopInductanceAnalysis, LoopResult>;

const QUESTION = "converter-layout";
const TITLE = "Converter layout";

/** How tight each switching converter's hot loop is, which capacitor carries it, and what change helps most. */
export function ConverterLayoutView(props: SuiteViewProps) {
    const { projectId, setupId, setup, runs, outdated, canMutate, running, onRun, onRefresh, report, onFact } = props;
    const rows = useAnalysisRows<LoopInductanceAnalysis, LoopResult>(projectId, setupId, setup.analyses.filter((item): item is LoopInductanceAnalysis => item.kind === "loop-inductance"), runs);
    const row = rows[0] ?? null;
    const question = report?.questions.find((item) => item.question === QUESTION);
    if (row?.result) return <LoopsResult key={row.shown!.run_id} {...props} row={row} />;
    const blockers = (report?.missing ?? []).filter((fact) => needOf(fact, QUESTION) === "answer");
    if (!row && question && question.status !== "off" && !blockers.length) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <Button disabled={!canMutate} onClick={() => void onRefresh()}>Converter check from the tree</Button>
            </div>
        );
    }
    return (
        <div className="flex min-w-0 flex-1 flex-col">
            <RunBar title={TITLE} shown={null} outdated={outdated} busy={running || isBusy(row?.run)} canRun={canMutate && !!row} onRun={() => { if (row) void onRun(row.analysis.id); }} />
            <NoRunYet run={row?.run ?? null} facts={blockers} reason={question?.subjects.find((item) => item.status === "off")?.reason} onFact={onFact} />
        </div>
    );
}

function LoopsResult(props: SuiteViewProps & { row: Row }) {
    const { projectId, setup, outdated, canMutate, report, running, onFact, onRun, row } = props;
    const result = row.result!;
    const run = row.shown!;
    const ran = useRunSetup(projectId, run) ?? setup;
    const loops = useMemo(() => loopRows(result.summary, ran), [ran, result]);
    const [picked, setPicked] = useState<string | null>(null);
    const shown = loops.find((item) => item.id === picked) ?? loops[0] ?? null;
    const list = (
        <ItemList head={["Converter", "Hot loop", "Limit"]} selected={shown?.id} onSelect={setPicked} groups={[{
            id: "converters",
            rows: loops.map((item) => {
                const limit = item.loop?.limit_h;
                const over = item.loop?.verdict === "fail";
                return {
                    id: item.id, name: item.name, mono: true,
                    cells: [
                        <span className={over ? "font-medium text-destructive" : undefined}>{item.inductanceH === undefined ? "Not solved" : formatHenry(item.inductanceH)}</span>,
                        <span className="text-muted-foreground">{limit === undefined ? "–" : formatHenry(limit)}</span>,
                    ],
                };
            }),
        }]} />
    );
    if (shown?.loop) return <LoopPane key={shown.id} {...props} result={result} ran={ran} shown={shown} loop={shown.loop} list={list} />;
    return (
        <div className="flex min-h-0 min-w-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col">
                <RunBar title={shown?.name ?? TITLE} shown={run} outdated={outdated} busy={running || isBusy(row.run)} canRun={canMutate} onRun={() => void onRun(row.analysis.id)} />
                {row.run?.status === "failed" && <div className="p-2"><RunFailure run={row.run} /></div>}
                {shown && (
                    <div className="w-full max-w-xl space-y-3 p-4 text-xs">
                        <FindingList findings={findingsOf(result.summary, shown)} />
                        <MissingLinks facts={gapsOf(report, shown, ran)} onFact={onFact} />
                    </div>
                )}
            </div>
            <Side>{list}</Side>
        </div>
    );
}

const Side = ({ children }: { children: ReactNode }) => (
    <ResizablePanel side="left" storageKey="prism.sim.loops.side" defaultWidth={340} minWidth={280} maxWidth={560} aria-label="Converters" className="border-l">
        <div className="h-full space-y-5 overflow-y-auto p-3 text-xs">{children}</div>
    </ResizablePanel>
);

const TOPOLOGY = { buck: "Buck", boost: "Boost" } as const;
const ROLE: Record<ConverterLoop["parts"][number]["role"], string> = { "high-side": "High-side switch", "low-side": "Low-side switch", "switch-pair": "Switches", inductor: "Inductor" };

/** The facts whose absence leaves a converter's loop unsolved or short of an answer. */
const gapsOf = (report: SetupReadiness | null, row: LoopRow, setup: SimSetup) =>
    gapsFor(report, QUESTION, [`converter:${row.converter}`], setup.converters.flatMap((item) => (item.id === row.converter ? [item.component] : [])));

/** The smallest view of a loop, metres: a loop of a few millimetres still shows the parts around it. */
const NEAREST_M = 0.012;

/** Bring a loop's route into view from above, once per loop. */
function useFrame(viewer: PrismSemanticViewerElement | null, ready: boolean, route: FieldPoint[]) {
    useEffect(() => {
        const camera = ready ? viewer?.cameraState?.() : null;
        if (!viewer || !camera || !route.length) return;
        const [xs, ys] = [route.map((point) => point.x_m), route.map((point) => point.y_m)];
        const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        const size = Math.max(NEAREST_M, 2.5 * Math.max(right - left, bottom - top));
        // The viewer keeps its field of view between the two scales.
        const perDistance = camera.orthoScale ? camera.orthoScale / camera.distance : 1;
        // react-doctor-disable-next-line no-pass-live-state-to-parent - `viewer` is the element adapter, not a parent callback
        viewer.setCameraState?.({ focus: [(left + right) / 2, -(top + bottom) / 2, 0], azimuth: 0, polar: 0, distance: size / perDistance, orthoScale: size });
    }, [ready, route, viewer]);
}

function LoopPane({ projectId, commit, outdated, running, canMutate, visible, report, onFact, onRun, row, result, ran, shown, loop, list }: SuiteViewProps & {
    list: ReactNode; row: Row; result: LoopResult; ran: SimSetup; shown: LoopRow; loop: ConverterLoop;
}) {
    const run = row.shown!;
    const route = useMemo(() => pathOf(result, loop.loop), [loop, result]);
    const vias = useMemo(() => viasOf(result, loop.loop), [loop, result]);
    const findings = useMemo(() => findingsOf(result.summary, shown), [result, shown]);
    const main = mainCapacitor(shown)?.component ?? null;
    const idle = useMemo(() => new Set(findings.flatMap((item) => (item.kind === "idle-capacitor" ? item.objects : []))), [findings]);
    const [viewer, setViewer] = useState<PrismSemanticViewerElement | null>(null);
    const [layer, setLayer] = useState<string | null>(() => { const key = mainLayer(route); return key ? layerName(key) : null; });
    const [net, setNet] = useState<string | null>(() => leaf(loop.hot_net));
    const [selected, setSelected] = useState<string | null>(null);
    const [arrows, setArrows] = useState(false);
    const directions = directionPaths(result, loop);
    const map = useBoardMap(viewer, projectId, run.run_id, densityPath(result, loop), layer, { net, arrows: arrows ? directions : null });
    const field = useMemo(() => (viewer && map.phase === "ready" && map.grid ? gridField(viewer, map.grid, { name: "Current density", format: (value) => `${density(value)}` }) : null), [map, viewer]);
    const look = useResultLook(viewer, map.phase === "ready");
    useFrame(viewer, map.phase === "ready", route);

    const markers = useMemo<BoardMarker[]>(() => {
        const capacitors = loop.capacitors.map((item): BoardMarker => {
            const share = shareAt(item, loop.field_f_hz);
            const text = share === undefined ? leaf(item.component) : `${leaf(item.component)} ${Math.round(share)} %`;
            return { id: item.component, reference: leaf(item.component), tone: item.component === main ? "plain" : "quiet", name: leaf(item.component), value: share === undefined ? undefined : `${Math.round(share)} %`, title: text };
        });
        const parts = loop.parts.map((item): BoardMarker => ({
            id: item.component, reference: leaf(item.component), tone: "quiet", name: leaf(item.component), title: `${ROLE[item.role]} ${leaf(item.component)}`,
        }));
        const known = new Set([...capacitors, ...parts].map((item) => item.id));
        // A free footprint a finding proposes is not a part of the loop yet.
        const proposed = new Set(findings.flatMap((item) => (item.kind === "far-capacitor" ? item.objects : [])));
        const free = [...proposed].flatMap((ref): BoardMarker[] => (known.has(ref) ? []
            : [{ id: ref, reference: leaf(ref), tone: "quiet", name: leaf(ref), value: "free", title: `Free place ${leaf(ref)}` }]));
        return [...parts, ...capacitors, ...free, ...vias.map((at, k): BoardMarker => ({ id: `via-${k}`, at, tone: "plain", sign: "+", title: `Add a via, ${k + 1} of ${vias.length}` }))];
    }, [findings, loop, main, vias]);
    const paths = useMemo<BoardPath[]>(() => (route.length ? [{ id: "loop", points: route }] : []), [route]);
    const pick = (id: string) => {
        setSelected(id);
        const marker = markers.find((item) => item.id === id);
        if (marker?.reference) viewer?.setSelection?.({ reference: marker.reference });
    };
    const show = (finding: ShownFinding) => {
        const id = finding.kind === "few-return-vias" && vias.length ? "via-0" : finding.objects.find((ref) => markers.some((item) => item.id === ref));
        if (id) pick(id);
    };
    const ready = map.phase === "ready" ? map : null;
    const capacitor = loop.capacitors.find((item) => item.component === (selected ?? main)) ?? loop.capacitors.find((item) => item.component === main) ?? null;
    const gaps = gapsOf(report, shown, ran);
    const top = loop.impedance.at(-1)?.f_hz;
    return (
        <div className="flex min-h-0 min-w-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col">
                <RunBar title={<>Hot loop of <span className="font-mono">{shown.name}</span></>} shown={run} outdated={outdated} busy={running || isBusy(row.run)} canRun={canMutate} onRun={() => void onRun(row.analysis.id)}>
                    {loop.verdict && loop.verdict !== "unjudged" && <VerdictBadge verdict={loop.verdict} />}
                </RunBar>
                {row.run?.status === "failed" && <div className="p-2"><RunFailure run={row.run} /></div>}
                <div className="min-h-0 flex-[3]">
                    <ResultBoard projectId={projectId} commit={run.commit ?? commit} canMutate={canMutate} visible={visible} viewer={viewer} attachViewer={setViewer}
                        markers={markers} paths={paths} field={field} selected={selected} onSelect={pick}>
                        {ready && (
                            <MapBar look={look} arrows={directions ? { on: arrows, onChange: setArrows } : undefined}>
                                {ready.nets.length > 1 && <MapSelect label="Net" value={net} options={ready.nets.map((item) => ({ value: item, label: item }))} onChange={setNet} />}
                                {ready.layers.length > 1 && <MapSelect label="Layer" value={layer} all="All layers" options={ready.layers.map((item) => ({ value: item, label: item }))} onChange={setLayer} />}
                            </MapBar>
                        )}
                        <MapLegend map={map} title={`Current density for 1 A${loop.field_f_hz ? ` at ${formatHz(loop.field_f_hz)}` : ""} (A/mm²)`} look={look} format={(value) => String(Number((value * 1e-6).toPrecision(3)))} />
                    </ResultBoard>
                </div>
                <div className="min-h-0 flex-[2] border-t"><Suspense fallback={null}><ShareChart loop={loop} selected={capacitor?.component ?? null} onSelect={pick} /></Suspense></div>
            </div>
            <Side>
                {list}
                <section className="space-y-2">
                    <h3 className="font-mono text-sm font-semibold">{shown.name}</h3>
                    <LoopFacts loop={loop} ran={ran} inductanceH={shown.inductanceH} top={top} />
                    <MissingLinks facts={gaps.length || loop.limit_h !== undefined ? gaps : [limitFact(shown.converter)]} onFact={onFact} />
                </section>
                <LoopCapacitorList loop={loop} idle={idle} selected={capacitor?.component ?? null} onSelect={pick} />
                {capacitor && <LoopCapacitorFacts capacitor={capacitor} inductanceH={shown.inductanceH} />}
                <CapacitorModels report={report} loop={loop} onFact={onFact} />
                <section className="space-y-1">
                    <h3 className="font-semibold">Findings</h3>
                    {findings.length ? <FindingList findings={findings} onShow={show} /> : <NothingFound loop={loop} />}
                </section>
                <div className="space-y-2">
                    <Disclosure title="Copper over frequency" count={loop.impedance.length}>
                        <table className="w-full">
                            <thead className="text-muted-foreground"><tr><th className="pb-1 text-left font-normal">Frequency</th><th className="text-right font-normal">Inductance</th><th className="text-right font-normal">Resistance</th></tr></thead>
                            <tbody>{loop.impedance.map((item) => (
                                <tr key={item.f_hz} className="border-t border-border/60"><td className="py-1">{formatHz(item.f_hz)}</td><td className="text-right">{formatHenry(item.inductance_h)}</td><td className="text-right">{formatOhm(item.resistance_ohm)}</td></tr>
                            ))}</tbody>
                        </table>
                    </Disclosure>
                    {!!loop.left_out_capacitors?.length && (
                        <Disclosure title="On the same nets, not in the loop" count={loop.left_out_capacitors.length}><p className="break-words font-mono">{loop.left_out_capacitors.map(leaf).join(", ")}</p></Disclosure>
                    )}
                    <RunNotes warnings={result.warnings} />
                </div>
            </Side>
        </div>
    );
}

/** What was looked at when nothing was found: the engine reports a change from 5 % on. */
function NothingFound({ loop }: { loop: ConverterLoop }) {
    return (
        <div className="space-y-1">
            <p>No change tried makes this loop 5 % smaller.</p>
            <ul className="list-inside list-disc text-muted-foreground">
                <li>A capacitor on a free footprint</li>
                {loop.shares_with_parts && <li>Two capacitors exchanged</li>}
                <li>More vias at the return pads</li>
                <li>A return plane on the next layer</li>
            </ul>
        </div>
    );
}

/** Without the capacitors' models the shares follow from the copper alone, and exchanging parts is not tried. */
function CapacitorModels({ report, loop, onFact }: { report: SetupReadiness | null; loop: ConverterLoop; onFact: (fact: MissingFact) => void }) {
    if (loop.shares_with_parts) return null;
    const bare = new Set(loop.capacitors.flatMap((item) => (item.modelled ? [] : [item.component])));
    const facts = (report?.missing ?? []).filter((fact) => fact.key.startsWith("components/") && fact.refs.some((ref) => bare.has(ref)));
    return (
        <section className="space-y-1">
            <h3 className="font-semibold">No capacitor model</h3>
            <p className="font-mono text-muted-foreground">{[...bare].map(leaf).join(", ")}</p>
            <MissingLinks facts={facts} onFact={onFact} />
        </section>
    );
}

const mono = (ref: string) => <span className="break-all font-mono">{leaf(ref)}</span>;

function LoopFacts({ loop, ran, inductanceH, top }: { loop: ConverterLoop; ran: SimSetup; inductanceH?: number; top?: number }) {
    const hz = ran.converters.find((item) => item.id === loop.converter)?.switching_hz;
    const assumed = ran.provenance?.[`converters/${loop.converter}/switching_hz`]?.source === "assumed";
    return (
        <Facts items={[
            ["Loop inductance", inductanceH !== undefined && `${formatHenry(inductanceH)}${top === undefined ? "" : ` at ${formatHz(top)}`}`],
            ["Limit", loop.limit_h !== undefined && formatHenry(loop.limit_h)],
            ["Topology", TOPOLOGY[loop.topology]],
            ["Switches at", <>{hz ? formatHz(hz) : "Not known"}{assumed && <span className="ml-1 text-warning">assumed</span>}</>],
            ...loop.parts.map((part) => [ROLE[part.role], mono(part.component)] as const),
            ["Loop net", mono(loop.hot_net)], ["Switch node", mono(loop.switch_net)], ["Return net", mono(loop.return_net)],
            ["Switch node copper", !!loop.switch_node_area_m2 && `${(loop.switch_node_area_m2 * 1e6).toFixed(1)} mm²`],
        ]} />
    );
}
