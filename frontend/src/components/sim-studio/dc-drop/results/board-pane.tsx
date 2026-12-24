import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowUpRight, ChartLine, Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { LookPanel, gradientOf, useResultLook } from "../../result-look";
import { FIELD_QUANTITIES, gridOf, type FieldQuantity, type RunOverlayState } from "../../run-overlay";
import { useBoardBundle, useCopperOnly, type ViewerBoardState } from "../../viewer-board";
import { BoardCursors, gridField, type Spot } from "../../suite/board-cursors";
import { BoardMarkers, type BoardMarker } from "../../suite/board-markers";
import { useCursors } from "../../suite/cursors";
import type { SimRun } from "../../types";

import { displayUnit, formatChange, formatValue } from "./format";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";

/** Toolbar labels; the full names are the buttons' titles. */
const SHORT_QUANTITY: Partial<Record<FieldQuantity, string>> = {
    voltage_v: "Voltage",
    current_density_a_per_m2: "Current",
    power_density_w_per_m3: "Power",
};

export interface ProfilePoint {
    mm: [number, number];
    sliceKey?: string;
}

export interface BoardState {
    quantity: FieldQuantity;
    net: string | null;
    arrows: boolean;
}

type Props = {
    projectId: string;
    run: SimRun;
    canMutate: boolean;
    board: BoardState;
    onBoard: (change: Partial<BoardState>) => void;
    /** The line between the two cursors, and the way to its plot. */
    onLine: (points: [ProfilePoint, ProfilePoint] | null) => void;
    onProfile: () => void;
    /** The viewer element, and the ref that gives it to the results. */
    viewer: PrismSemanticViewerElement | null;
    attachViewer: (viewer: PrismSemanticViewerElement | null) => void;
    /** The board the viewer shows, and the run's result over it. */
    pack: ViewerBoardState;
    overlay: RunOverlayState;
    /** Marks on the board: hot spots and vias over their limit. */
    markers: BoardMarker[];
    mark: string | null;
    onMark: (id: string) => void;
    /** False while the results are kept mounted behind another tab. */
    visible?: boolean;
};

/**
 * The run on the board: Prism's WebGPU viewer with the result over the
 * copper, under one docked toolbar of the view's controls.
 */
export function BoardPane({ projectId, run, canMutate, board, onBoard, onLine, onProfile, viewer, attachViewer, pack, overlay, markers, mark, onMark, visible = true }: Props) {
    const { bundleUrl, pending, build } = useBoardBundle(projectId, run.commit, visible);

    const live = overlay.phase === "ready";
    useCopperOnly(viewer, live);
    const [host, setHost] = useState<HTMLDivElement | null>(null);
    const look = useResultLook(viewer, live);
    const catalog = viewer?.analyticColormaps?.()?.colormaps ?? null;

    const cursors = useCursors<Spot>();
    const { a, b } = cursors;
    useEffect(() => onLine(a && b && [a, b]), [a, b, onLine]);
    const field = useMemo(() => {
        const pack = overlay.phase === "ready" ? overlay.packs.get(overlay.quantity) : undefined;
        const grid = pack && overlay.phase === "ready" ? gridOf(pack, overlay.net)?.grid : undefined;
        if (!viewer || !grid || overlay.phase !== "ready") return null;
        const { quantity, units } = overlay;
        return gridField(viewer, grid, { name: FIELD_QUANTITIES[quantity as FieldQuantity] ?? quantity, format: (v) => formatValue(v, units), change: (v) => formatChange(v, units) });
    }, [overlay, viewer]);
    const unit = displayUnit(live ? overlay.units : undefined);
    return (
        <div className="flex h-full min-h-0 flex-col">
            {live && (
                <div className="flex min-h-9 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b bg-background px-2 py-1">
                    <Tabs value={board.quantity} onValueChange={(value) => onBoard({ quantity: value as FieldQuantity })}>
                        <StudioTabsList>
                            {overlay.fields.scalars.map((name) => <StudioTabsTrigger key={name} value={name} title={FIELD_QUANTITIES[name]} className="h-6 px-2">{SHORT_QUANTITY[name] ?? FIELD_QUANTITIES[name]}</StudioTabsTrigger>)}
                        </StudioTabsList>
                    </Tabs>
                    {overlay.fieldNets.length > 1 && (
                        <Select value={overlay.net ?? ""} onValueChange={(value) => onBoard({ net: value })}>
                            <SelectTrigger size="sm" aria-label="Net" className="h-7 min-w-24 font-mono text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {overlay.fieldNets.map((name) => <SelectItem key={name} value={name} className="font-mono text-xs">{name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    )}
                    <Separator orientation="vertical" className="h-5" />
                    {overlay.fields.vectors && (
                        <Toggle on={board.arrows} title="Current arrows" onClick={() => onBoard({ arrows: !board.arrows })}>
                            <ArrowUpRight aria-hidden /> Arrows
                        </Toggle>
                    )}
                    {a && b && <Button variant="ghost" size="xs" title="Plot along the line from A to B" onClick={onProfile} className="text-muted-foreground"><ChartLine aria-hidden /> Plot A to B</Button>}
                    <div className="ml-auto"><LookPanel look={look} catalog={catalog} /></div>
                </div>
            )}
            <div ref={setHost} className="relative min-h-0 flex-1 overflow-hidden bg-muted/40">
                {bundleUrl ? (
                    <prism-semantic-viewer
                        key={bundleUrl}
                        ref={attachViewer}
                        bundle-url={bundleUrl}
                        workspace="pcb"
                        active={visible ? "true" : undefined}
                        hide-panel="true"
                        className="block h-full w-full"
                    />
                ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
                        {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                        <p>{pending ? "Building 3D view…" : "No 3D view"}</p>
                        {!pending && canMutate && <Button size="sm" onClick={() => void build()}>Build 3D view</Button>}
                    </div>
                )}
                {(pack.phase === "loading" || overlay.phase === "loading") && (
                    <Badge variant="secondary" className="absolute left-3 top-3 z-10 gap-1">
                        <Loader2 className="h-3 w-3 animate-spin" /> Loading result
                    </Badge>
                )}
                {(pack.phase === "failed" || overlay.phase === "failed") && (
                    <Badge variant="destructive" className="absolute left-3 top-3 z-10">
                        {pack.phase === "failed" ? pack.error : overlay.phase === "failed" ? overlay.error : ""}
                    </Badge>
                )}
                {live && <BoardMarkers viewer={viewer} host={host} markers={markers} selected={mark} onSelect={onMark} />}
                <BoardCursors viewer={viewer} host={host} active={visible && live} field={field} cursors={cursors} />
                {/* Bottom right: the viewer keeps its axis gizmo in the bottom-left corner. */}
                {live && (
                    <div className="absolute bottom-3 right-3 z-10 rounded-md border bg-background/95 px-3 py-2 text-xs shadow-sm backdrop-blur">
                        <div className="mb-1 font-medium">{FIELD_QUANTITIES[overlay.quantity as FieldQuantity] ?? overlay.quantity} ({unit.unit})</div>
                        <div className="h-2 w-48 rounded-sm" style={{ background: gradientOf(look.fieldStops) }} />
                        <div className="mt-1 flex justify-between font-mono text-muted-foreground">
                            <span>{formatValue(overlay.range[0], overlay.units, false)}</span>
                            <span>{overlay.quantity === "voltage_v" ? "" : "≥ "}{formatValue(overlay.range[1], overlay.units, false)}</span>
                        </div>
                        {overlay.arrows && (
                            <>
                                <div className="mb-1 mt-2 font-medium">Arrows: current, |J| ({displayUnit("A/m^2").unit})</div>
                                <div className="h-2 w-48 rounded-sm" style={{ background: gradientOf(look.arrowStops) }} />
                                <div className="mt-1 flex justify-between font-mono text-muted-foreground">
                                    <span>0</span><span>≥ {formatValue(overlay.arrows.reference, "A/m^2", false)}</span>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

/** A toolbar button that stays pressed while its tool is on. */
function Toggle({ on, title, onClick, children }: { on: boolean; title: string; onClick: () => void; children: ReactNode }) {
    return (
        <Button variant="ghost" size="xs" title={title} aria-pressed={on} onClick={onClick}
            className={cn("text-muted-foreground", on && "bg-muted text-foreground")}>
            {children}
        </Button>
    );
}
