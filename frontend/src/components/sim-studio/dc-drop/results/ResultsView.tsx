import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

import { ResizablePanel } from "@/components/ui/resizable-panel";
import { fetchJson } from "@/lib/api";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { runBase, useRunOverlay, type RunResult } from "../../run-overlay";
import type { Spot } from "../../suite/board-cursors";
import { useCursors } from "../../suite/cursors";
import type { ShownFinding } from "../../suite/quantities";
import type { MissingFact, SetupReadiness, SimRun, SimSetup } from "../../types";
import { useViewerBoard, useViewerReady } from "../../viewer-board";

import { BoardPane, type BoardState } from "./board-pane";
import { checkMarkers, leaf, markOf, spotId, viaId } from "./checks-model";
import { Drawer, type DrawerTab } from "./drawer";
import { LoadPanel } from "./load-panel";
import { buildResultsModel, type Focus, type LoadRow } from "./results-model";

const DRAWER_KEY = "prism.sim.dc.results-drawer";

function storedHeight(): number {
    try {
        const value = Number(window.localStorage.getItem(DRAWER_KEY));
        return Number.isFinite(value) && value >= 120 ? value : 280;
    } catch {
        return 280;
    }
}

function storedOpen(): boolean {
    try {
        return window.localStorage.getItem(`${DRAWER_KEY}.open`) === "true";
    } catch {
        return false;
    }
}

/** The load nearest its limit over all rails; the largest drop where none has one. */
const orderedFirst = (loads: LoadRow[]) => loads.reduce<LoadRow | null>((held, load) => {
    const used = (item: LoadRow) => (item.verdict === "fail" ? 1e3 : 0) + (item.limitV ? item.dropV / item.limitV : 0);
    return !held || used(load) > used(held) || (used(load) === used(held) && load.dropV > held.dropV) ? load : held;
}, null);

type Props = {
    projectId: string;
    run: SimRun;
    canMutate: boolean;
    /** The board viewer, for the studio's search. */
    onViewer?: (viewer: PrismSemanticViewerElement | null) => void;
    /** False while kept mounted behind another tab: no keys or probes. */
    visible?: boolean;
    /** What the tree lacks, for the loads nothing judged, and how to open such a fact. */
    report: SetupReadiness | null;
    onFact: (fact: MissingFact) => void;
    /** Jump back to the power tree to inspect a load's or rail's currents. */
    onEditCurrent?: (load: LoadRow) => void;
};

/**
 * One run's results: the board under its toolbar, the loads and what was found
 * beside it, and a drawer of tables and plots below.
 */
export function ResultsView({ projectId, run, canMutate, onViewer, visible = true, report, onFact, onEditCurrent }: Props) {
    const [data, setData] = useState<{ result: RunResult; setup: SimSetup } | null>(null);
    const [failed, setFailed] = useState<string | null>(null);
    useEffect(() => {
        setData(null);
        setFailed(null);
        let cancelled = false;
        const base = runBase(projectId, run.run_id);
        Promise.all([fetchJson<RunResult>(`${base}/result`), fetchJson<SimSetup>(`${base}/setup`)])
            .then(([result, setup]) => { if (!cancelled) setData({ result, setup }); })
            .catch((error) => { if (!cancelled) setFailed(error instanceof Error ? error.message : String(error)); });
        return () => { cancelled = true; };
    }, [projectId, run.run_id]);
    const model = useMemo(() => (data ? buildResultsModel(data.result, data.setup, run.analysis_id) : null), [data, run.analysis_id]);

    const [board, setBoard] = useState<BoardState>({ quantity: "voltage_v", net: null, arrows: false });
    const changeBoard = useCallback((change: Partial<BoardState>) => setBoard((current) => ({ ...current, ...change })), []);
    const cursors = useCursors<Spot>();
    const { a, b } = cursors;
    const points = useMemo((): [Spot, Spot] | null => a && b && [a, b], [a, b]);
    const [tab, setTab] = useState<DrawerTab>("rails");
    const [open, setOpen] = useState(storedOpen);
    const openDrawer = useCallback((next: boolean) => {
        setOpen(next);
        try { window.localStorage.setItem(`${DRAWER_KEY}.open`, String(next)); } catch { /* only a preference */ }
    }, []);
    // Something that shows its result in the drawer opens it there.
    const showTab = useCallback((next: DrawerTab) => {
        setTab(next);
        openDrawer(true);
    }, [openDrawer]);
    const [viewer, setViewer] = useState<PrismSemanticViewerElement | null>(null);
    const registerViewer = useCallback((value: PrismSemanticViewerElement | null) => {
        setViewer(value);
        onViewer?.(value);
    }, [onViewer]);
    const pack = useViewerBoard(viewer, useViewerReady(viewer));
    const overlay = useRunOverlay(viewer, pack.phase === "ready", projectId, run, board.quantity, board.arrows, board.net);

    const focus = useCallback((target: Focus) => {
        const fieldNets = overlay.phase === "ready" ? overlay.fieldNets : [];
        if (target.net && fieldNets.includes(target.net)) changeBoard({ net: target.net });
        else if (target.net) viewer?.setSelection?.({ netName: target.net });
        if (target.component) viewer?.setSelection?.({ reference: target.component });
    }, [changeBoard, overlay, viewer]);

    const [mark, setMark] = useState<string | null>(null);
    const checks = model?.checks ?? null;
    const [picked, setPicked] = useState<string | null>(null);
    const loads = useMemo(() => model?.rails.flatMap((rail) => rail.loads) ?? [], [model]);
    const load = loads.find((item) => item.id === picked) ?? orderedFirst(loads);
    const shownNet = overlay.phase === "ready" ? overlay.net : null;
    const markers = useMemo(() => (checks ? checkMarkers(checks, shownNet, mark) : []), [checks, mark, shownNet]);
    const showMark = useCallback((id: string) => {
        setMark(id);
        const spot = checks?.hot_spots.find((_, k) => spotId(k) === id);
        const via = checks?.vias.find((item) => viaId(item.operation_index) === id);
        if (spot) changeBoard({ net: leaf(spot.net), quantity: "current_density_a_per_m2" });
        else if (via) changeBoard({ net: leaf(via.net) });
    }, [changeBoard, checks]);
    const showFinding = useCallback((finding: ShownFinding) => {
        const id = checks && markOf(checks, finding);
        if (id) showMark(id);
        else if (finding.objects[0]) {
            const name = leaf(finding.objects[0]);
            const nets = overlay.phase === "ready" ? overlay.fieldNets : [];
            focus(nets.includes(name) ? { net: name } : { component: name.split(".")[0] });
        }
    }, [checks, focus, overlay, showMark]);

    const [height, setHeight] = useState(storedHeight);
    const drag = useRef<{ y: number; h: number } | null>(null);
    const onDrag = (event: React.PointerEvent<HTMLDivElement>) => {
        if (!drag.current) return;
        const next = Math.min(window.innerHeight * 0.7, Math.max(120, drag.current.h - (event.clientY - drag.current.y)));
        setHeight(next);
    };
    const endDrag = () => {
        drag.current = null;
        try { window.localStorage.setItem(DRAWER_KEY, String(Math.round(height))); } catch { /* the size is only a preference */ }
    };

    if (failed) return <p className="p-6 text-sm text-destructive">{failed}</p>;
    if (!data || !model) return <div className="flex flex-1 items-center justify-center"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>;

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1">
                <div className="min-w-0 flex-1">
                    <BoardPane
                        visible={visible}
                        projectId={projectId}
                        run={run}
                        canMutate={canMutate}
                        board={board}
                        onBoard={changeBoard}
                        cursors={cursors}
                        onProfile={() => showTab("profile")}
                        viewer={viewer}
                        attachViewer={registerViewer}
                        pack={pack}
                        overlay={overlay}
                        markers={markers}
                        mark={mark}
                        onMark={showMark}
                    />
                </div>
                <ResizablePanel side="left" storageKey="prism.sim.dc.results-side" defaultWidth={380} minWidth={300} maxWidth={640}
                    aria-label="Loads" className="border-l">
                    <LoadPanel model={model} setup={data.setup} load={load} warnings={data.result.warnings} report={report} mark={mark} onMark={showMark} onFact={onFact} onFocus={focus} onShow={showFinding} onEditCurrent={onEditCurrent}
                        onLoad={(id) => {
                            setPicked(id);
                            const next = loads.find((item) => item.id === id);
                            focus({ component: next?.part, net: model.rails.find((rail) => rail.id === next?.rail)?.net });
                        }} />
                </ResizablePanel>
            </div>
            {open ? (
                <div
                    role="separator"
                    aria-orientation="horizontal"
                    aria-label="Resize the analysis drawer"
                    className="h-1.5 shrink-0 cursor-row-resize border-t bg-background hover:bg-accent"
                    onPointerDown={(event) => { drag.current = { y: event.clientY, h: height }; event.currentTarget.setPointerCapture(event.pointerId); }}
                    onPointerMove={onDrag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    onLostPointerCapture={endDrag}
                />
            ) : <div className="shrink-0 border-t" />}
            <div style={open ? { height } : undefined} className="shrink-0">
                <Drawer
                    projectId={projectId}
                    run={run}
                    result={data.result}
                    model={model}
                    tab={tab}
                    open={open}
                    onTab={setTab}
                    onOpen={openDrawer}
                    net={shownNet}
                    quantity={board.quantity}
                    profilePoints={points}
                    onFocus={focus}
                    setup={data.setup}
                    mark={mark}
                    onMark={showMark}
                />
            </div>
        </div>
    );
}
