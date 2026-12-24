import { useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { useBoardBundle, useViewerReady } from "../viewer-board";

import { BoardCursors, type BoardField, type Spot } from "./board-cursors";
import { BoardMarkers, type BoardMarker, type BoardPath } from "./board-markers";
import { useCursors } from "./cursors";

/** The board a result was computed on, with markers over it. */
export function ResultBoard({ projectId, commit, canMutate, visible, viewer, attachViewer, markers, paths, field = null, selected, onSelect, children }: {
    projectId: string;
    commit: string | undefined;
    canMutate: boolean;
    visible: boolean;
    viewer: PrismSemanticViewerElement | null;
    attachViewer: (viewer: PrismSemanticViewerElement | null) => void;
    markers: BoardMarker[];
    paths?: BoardPath[];
    /** What the board is coloured by, for the cursors to read. */
    field?: BoardField | null;
    selected: string | null;
    onSelect: (id: string) => void;
    children?: ReactNode;
}) {
    const { bundleUrl, pending, build } = useBoardBundle(projectId, commit, visible);
    // The element has no methods until the viewer's script has loaded.
    const ready = useViewerReady(viewer);
    const cursors = useCursors<Spot>();
    const [host, setHost] = useState<HTMLDivElement | null>(null);
    return (
        <div ref={setHost} className="relative h-full min-h-0 overflow-hidden bg-muted/40">
            {bundleUrl ? (
                <prism-semantic-viewer key={bundleUrl} ref={attachViewer} bundle-url={bundleUrl} workspace="pcb"
                    active={visible ? "true" : undefined} hide-panel="true" className="block h-full w-full" />
            ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
                    {pending ? <><Loader2 className="size-5 animate-spin" aria-hidden /> Building 3D view</> : "No 3D view"}
                    {!pending && canMutate && <Button size="sm" onClick={() => void build()}>Build 3D view</Button>}
                </div>
            )}
            <BoardMarkers viewer={ready ? viewer : null} host={host} markers={markers} paths={paths} selected={selected} onSelect={onSelect} />
            <BoardCursors viewer={ready ? viewer : null} host={host} active={visible} field={field} cursors={cursors} />
            {children}
        </div>
    );
}
