import { useEffect, useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { needOf } from "../dc-drop/readiness";
import { formatHz, formatOhm } from "../pi/pi-result";
import { useResultLook } from "../result-look";
import type { BoardMarker, BoardPath } from "../suite/board-markers";
import { FindingList, RunNotes } from "../suite/finding-list";
import { gapsFor } from "../suite/gaps";
import { MapLegend, MapSelect } from "../suite/map-controls";
import { NavList } from "../suite/nav-list";
import { formatHenry, layerName, type ShownFinding } from "../suite/quantities";
import { ResultBoard } from "../suite/result-board";
import { NoRunYet, RunBar, RunFailure, type SuiteViewProps } from "../suite/run-view";
import type { ConverterLoop, FieldPoint } from "../suite/summaries";
import { useBoardMap } from "../suite/use-board-map";
import { isBusy, useAnalysisRows, type AnalysisRow } from "../suite/use-analysis";
import { useRunSetup } from "../suite/use-run-setup";
import { MissingLinks, VerdictBadge } from "../suite/verdict";
import type { LoopInductanceAnalysis, MissingFact, SetupReadiness, SimSetup } from "../types";

import { LoopCapacitors } from "./loop-capacitors";
import { densityPath, findingsOf, leaf, limitFact, loopRows, mainCapacitor, mainLayer, pathOf, shareAt, viasOf, type LoopResult, type LoopRow } from "./loop-model";
import { ShareChart } from "./share-chart";

type Row = AnalysisRow<LoopInductanceAnalysis, LoopResult>;

const QUESTION = "converter-layout";
const TITLE = "Converter layout";

/** How tight each switching converter's hot loop is, which capacitor carries it, and what change helps most. */
export function ConverterLayoutView(props: SuiteViewProps) {
    const { projectId, setupId, setup, runs, revision, canMutate, running, onRun, onRefresh, report, onFact } = props;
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
            <RunBar title={TITLE} shown={null} revision={revision} busy={running || isBusy(row?.run)} canRun={canMutate && !!row} onRun={() => { if (row) void onRun(row.analysis.id); }} />
            <NoRunYet run={row?.run ?? null} facts={blockers} reason={question?.subjects.find((item) => item.status === "off")?.reason} onFact={onFact} />
        </div>
    );
}

function LoopsResult(props: SuiteViewProps & { row: Row }) {
    const { projectId, setup, revision, canMutate, report, running, onFact, onRun, row } = props;
    const result = row.result!;
    const run = row.shown!;
    const ran = useRunSetup(projectId, run) ?? setup;
    const loops = useMemo(() => loopRows(result.summary, ran), [ran, result]);
    const [picked, setPicked] = useState<string | null>(null);
    const shown = loops.find((item) => item.id === picked) ?? loops[0] ?? null;
    const gaps = shown ? gapsOf(report, shown, ran) : [];
    return (
        <div className="flex min-h-0 min-w-0 flex-1">
            <NavList label="Converters" selected={shown?.id ?? null} onSelect={setPicked} items={loops.map((item) => {
                const count = findingsOf(result.summary, item).length;
                return {
                    id: item.id, title: item.name, state: item.inductanceH === undefined ? "–" : formatHenry(item.inductanceH),
                    detail: [item.loop ? TOPOLOGY[item.loop.topology] : "Not solved", count > 0 && `${count} ${count === 1 ? "finding" : "findings"}`].filter(Boolean).join(", "),
                };
            })} />
            <div className="flex min-w-0 flex-1 flex-col">
                <RunBar title={shown?.name ?? TITLE} shown={run} revision={revision} busy={running || isBusy(row.run)} canRun={canMutate} onRun={() => void onRun(row.analysis.id)}>
                    {shown?.loop && <Headline row={shown} />}
                    <VerdictBadge verdict={shown?.loop?.verdict ?? "unjudged"} />
                    {shown?.loop?.limit_h !== undefined && <span className="tabular-nums text-muted-foreground">Limit {formatHenry(shown.loop.limit_h)}</span>}
                    <MissingLinks facts={gaps.length || !shown?.loop || shown.loop.limit_h !== undefined ? gaps : [limitFact(shown.converter)]} onFact={onFact} />
                </RunBar>
                {row.run?.status === "failed" && <div className="p-2"><RunFailure run={row.run} /></div>}
                {shown?.loop
                    ? <LoopPane key={shown.id} {...props} result={result} ran={ran} shown={shown} loop={shown.loop} />
                    : shown && <div className="w-full max-w-xl p-4"><FindingList findings={findingsOf(result.summary, shown)} /></div>}
            </div>
        </div>
    );
}

const TOPOLOGY = { buck: "Buck", boost: "Boost" } as const;
const ROLE: Record<ConverterLoop["parts"][number]["role"], string> = { "high-side": "High-side switch", "low-side": "Low-side switch", "switch-pair": "Switches", inductor: "Inductor" };

/** The facts whose absence leaves a converter's loop unsolved or short of an answer. */
const gapsOf = (report: SetupReadiness | null, row: LoopRow, setup: SimSetup) =>
    gapsFor(report, QUESTION, [`converter:${row.converter}`], setup.converters.filter((item) => item.id === row.converter).map((item) => item.component));

/** The loop's inductance, and the capacitor that carries it. */
function Headline({ row }: { row: LoopRow }) {
    const main = mainCapacitor(row);
    const top = row.loop!.impedance.at(-1)?.f_hz;
    return (
        <>
            {row.inductanceH !== undefined && <span className="tabular-nums"><span className="font-semibold">{formatHenry(row.inductanceH)}</span>{top !== undefined && ` at ${formatHz(top)}`}</span>}
            {main && (
                <span className="tabular-nums text-muted-foreground">
                    <span className="font-mono text-foreground">{leaf(main.component)}</span> carries {Math.round(main.percent)} %{main.withoutH !== undefined && `, without it ${formatHenry(main.withoutH)}`}
                </span>
            )}
        </>
    );
}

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
        viewer.setCameraState?.({ focus: [(left + right) / 2, -(top + bottom) / 2, 0], azimuth: 0, polar: 0, distance: size / perDistance, orthoScale: size });
    }, [ready, route, viewer]);
}

function LoopPane({ projectId, commit, canMutate, visible, report, onFact, row, result, ran, shown, loop }: SuiteViewProps & {
    row: Row; result: LoopResult; ran: SimSetup; shown: LoopRow; loop: ConverterLoop;
}) {
    const run = row.shown!;
    const route = useMemo(() => pathOf(result, loop.loop), [loop, result]);
    const vias = useMemo(() => viasOf(result, loop.loop), [loop, result]);
    const findings = useMemo(() => findingsOf(result.summary, shown), [result, shown]);
    const main = mainCapacitor(shown)?.component ?? null;
    const idle = useMemo(() => new Set(findings.filter((item) => item.kind === "idle-capacitor").flatMap((item) => item.objects)), [findings]);
    const [viewer, setViewer] = useState<PrismSemanticViewerElement | null>(null);
    const [layer, setLayer] = useState<string | null>(() => { const key = mainLayer(route); return key ? layerName(key) : null; });
    const [net, setNet] = useState<string | null>(() => leaf(loop.hot_net));
    const [selected, setSelected] = useState<string | null>(null);
    const map = useBoardMap(viewer, projectId, run.run_id, densityPath(result, loop), layer, { net });
    const look = useResultLook(viewer, map.phase === "ready");
    useFrame(viewer, map.phase === "ready", route);

    const markers = useMemo<BoardMarker[]>(() => {
        const capacitors = loop.capacitors.map((item): BoardMarker => {
            const share = shareAt(item, loop.field_f_hz);
            const text = share === undefined ? leaf(item.component) : `${leaf(item.component)} ${Math.round(share)} %`;
            return { id: item.component, reference: leaf(item.component), tone: item.component === main ? "plain" : "quiet", text, title: text };
        });
        const parts = loop.parts.map((item): BoardMarker => ({
            id: item.component, reference: leaf(item.component), tone: "quiet", text: leaf(item.component), title: `${ROLE[item.role]} ${leaf(item.component)}`,
        }));
        const known = new Set([...capacitors, ...parts].map((item) => item.id));
        // A free footprint a finding proposes is not a part of the loop yet.
        const free = [...new Set(findings.filter((item) => item.kind === "far-capacitor").flatMap((item) => item.objects))].filter((ref) => !known.has(ref))
            .map((ref): BoardMarker => ({ id: ref, reference: leaf(ref), tone: "quiet", text: leaf(ref), title: `Free place ${leaf(ref)}` }));
        return [...parts, ...capacitors, ...free, ...vias.map((at, k): BoardMarker => ({ id: `via-${k}`, at, tone: "plain", text: "+", title: `Add a via, ${k + 1} of ${vias.length}` }))];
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
    const capacitor = loop.capacitors.some((item) => item.component === selected) ? selected : main;
    return (
        <div className="flex min-h-0 min-w-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col">
                <div className="min-h-0 flex-[3]">
                    <ResultBoard projectId={projectId} commit={run.commit ?? commit} canMutate={canMutate} visible={visible} viewer={viewer} attachViewer={setViewer}
                        markers={markers} paths={paths} selected={selected} onSelect={pick}>
                        {ready && (
                            <div className="absolute right-3 top-3 z-20 flex gap-2">
                                {ready.nets.length > 1 && <MapSelect label="Net" value={net} options={ready.nets.map((item) => ({ value: item, label: item }))} onChange={setNet} />}
                                {ready.layers.length > 1 && <MapSelect label="Layer" value={layer} all="All layers" options={ready.layers.map((item) => ({ value: item, label: item }))} onChange={setLayer} />}
                            </div>
                        )}
                        <MapLegend map={map} title={`Current density for 1 A${loop.field_f_hz ? ` at ${formatHz(loop.field_f_hz)}` : ""} (A/mm²)`} stops={look.fieldStops} format={(value) => String(Number((value * 1e-6).toPrecision(3)))} />
                    </ResultBoard>
                </div>
                <div className="flex min-h-0 flex-[2] border-t">
                    <div className="min-w-0 flex-1 overflow-auto">
                        <LoopCapacitors loop={loop} inductanceH={shown.inductanceH} main={main} idle={idle} selected={selected} onSelect={pick} />
                    </div>
                    <div className="hidden w-80 shrink-0 border-l xl:block"><ShareChart loop={loop} selected={capacitor} /></div>
                </div>
            </div>
            <aside className="flex w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l p-3 text-xs">
                <section className="space-y-1.5">
                    <h3 className="font-semibold">Findings</h3>
                    {findings.length ? <FindingList findings={findings} onShow={show} /> : <NothingFound loop={loop} />}
                </section>
                <CapacitorModels report={report} loop={loop} onFact={onFact} />
                <LoopFacts loop={loop} ran={ran} />
                <RunNotes warnings={result.warnings} />
            </aside>
        </div>
    );
}

/** What was looked at when nothing was found: the engine reports a change from 5 % on. */
function NothingFound({ loop }: { loop: ConverterLoop }) {
    return (
        <div className="space-y-1.5 rounded-md border px-2.5 py-2">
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
    const bare = loop.capacitors.filter((item) => !item.modelled).map((item) => item.component);
    const facts = (report?.missing ?? []).filter((fact) => fact.key.startsWith("components/") && fact.refs.some((ref) => bare.includes(ref)));
    return (
        <section className="space-y-1">
            <h3 className="font-semibold">No capacitor model</h3>
            <p className="font-mono text-muted-foreground">{bare.map(leaf).join(", ")}</p>
            <MissingLinks facts={facts} onFact={onFact} />
        </section>
    );
}

function LoopFacts({ loop, ran }: { loop: ConverterLoop; ran: SimSetup }) {
    const hz = ran.converters.find((item) => item.id === loop.converter)?.switching_hz;
    const assumed = ran.provenance?.[`converters/${loop.converter}/switching_hz`]?.source === "assumed";
    const facts: [string, string][] = [
        ...loop.parts.map((part): [string, string] => [ROLE[part.role], leaf(part.component)]),
        ["Loop net", leaf(loop.hot_net)], ["Switch node", leaf(loop.switch_net)], ["Return net", leaf(loop.return_net)],
        ...(loop.switch_node_area_m2 ? [["Switch node copper", `${(loop.switch_node_area_m2 * 1e6).toFixed(1)} mm²`] as [string, string]] : []),
    ];
    return (
        <>
            <section className="space-y-1">
                <h3 className="font-semibold">Loop</h3>
                <dl className="space-y-1">
                    {facts.map(([name, value]) => <div key={`${name}:${value}`} className="flex justify-between gap-3"><dt className="shrink-0 text-muted-foreground">{name}</dt><dd className="min-w-0 break-all text-right">{value}</dd></div>)}
                    <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">Switching</dt>
                        <dd className="tabular-nums">{hz ? formatHz(hz) : "Not known"}{assumed && <span className="ml-1 text-warning">assumed</span>}</dd>
                    </div>
                </dl>
            </section>
            <Collapsible>
                <CollapsibleTrigger className="group flex items-center gap-1 text-muted-foreground hover:text-foreground">
                    <ChevronRight className="size-3.5 transition-transform group-data-[state=open]:rotate-90" aria-hidden /> Details
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-3 pt-2 tabular-nums">
                    <table className="w-full">
                        <thead className="text-muted-foreground"><tr><th className="py-1 text-left font-normal">Copper at</th><th className="text-right font-normal">Inductance</th><th className="text-right font-normal">Resistance</th></tr></thead>
                        <tbody>{loop.impedance.map((item) => (
                            <tr key={item.f_hz} className="border-t"><td className="py-1">{formatHz(item.f_hz)}</td><td className="text-right">{formatHenry(item.inductance_h)}</td><td className="text-right">{formatOhm(item.resistance_ohm)}</td></tr>
                        ))}</tbody>
                    </table>
                    {!!loop.left_out_capacitors?.length && (
                        <div><p className="text-muted-foreground">Same nets, not in this loop</p><p className="break-words font-mono">{loop.left_out_capacitors.map(leaf).join(", ")}</p></div>
                    )}
                </CollapsibleContent>
            </Collapsible>
        </>
    );
}
