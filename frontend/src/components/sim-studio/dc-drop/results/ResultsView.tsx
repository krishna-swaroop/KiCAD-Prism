import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

import { ResizablePanel } from "@/components/ui/resizable-panel";
import { fetchJson } from "@/lib/api";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { runBase, useRunOverlay, type RunResult } from "../../run-overlay";
import type { ShownFinding } from "../../suite/quantities";
import type { MissingFact, SetupReadiness, SimRun, SimSetup } from "../../types";
import { useViewerBoard, useViewerReady } from "../../viewer-board";

import { BoardPane, type BoardState, type ProfilePoint } from "./board-pane";
import { checkMarkers, leaf, markOf, spotId, viaId } from "./checks-model";
import { ChecksPanel } from "./checks-panel";
import { Drawer, type DrawerTab } from "./drawer";
import { buildResultsModel } from "./results-model";
import { SidePanel, type Focus } from "./side-panel";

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
        return window.localStorage.getItem(`${DRAWER_KEY}.open`) !== "false";
    } catch {
        return true;
    }
}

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
};

/**
 * One run's results: the board under its toolbar, a side panel
 * that suits the setup's shape, and an analysis drawer below.
 */
export function ResultsView({ projectId, run, canMutate, onViewer, visible = true, report, onFact }: Props) {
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
    const [profiling, setProfiling] = useState(false);
    const [points, setPoints] = useState<[ProfilePoint, ProfilePoint] | null>(null);
    const [tab, setTab] = useState<DrawerTab>("loads");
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
    const markers = useMemo(() => (checks ? checkMarkers(checks, mark) : []), [checks, mark]);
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
                        profiling={profiling}
                        onProfiling={(on) => { setProfiling(on); if (on) showTab("profile"); }}
                        onProfile={(next) => { setPoints(next); if (next) showTab("profile"); }}
                        viewer={viewer}
                        attachViewer={registerViewer}
                        pack={pack}
                        overlay={overlay}
                        markers={markers}
                        mark={mark}
                        onMark={showMark}
                    />
                </div>
                <ResizablePanel side="left" storageKey="prism.sim.dc.results-side" defaultWidth={380} minWidth={280} maxWidth={720}
                    aria-label="Result summary" className="border-l">
                    <SidePanel model={model} onFocus={focus} checks={checks && (
                        <ChecksPanel checks={checks} warnings={data.result.warnings} setup={data.setup} report={report} onFact={onFact} onFocus={focus} onShow={showFinding} />
                    )} />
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
                    net={overlay.phase === "ready" ? overlay.net : null}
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
