import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

export interface BoardMarker {
    id: string;
    /** Board metres, or the part it stands on. */
    at?: { x_m: number; y_m: number };
    reference?: string;
    /** Read out, and shown on hover. */
    title: string;
    /** Short text on the marker. */
    text?: string;
    tone: "bad" | "plain" | "quiet";
}

const TONES: Record<BoardMarker["tone"], string> = {
    bad: "border-destructive bg-destructive text-destructive-foreground",
    plain: "border-primary bg-background text-foreground",
    quiet: "border-muted-foreground bg-background text-muted-foreground",
};

/** Buttons that stay on their place or part of the board as the camera moves. */
export function BoardMarkers({ viewer, host, markers, selected, onSelect }: {
    viewer: PrismSemanticViewerElement | null;
    host: HTMLElement | null;
    markers: BoardMarker[];
    selected: string | null;
    onSelect: (id: string) => void;
}) {
    const buttons = useRef(new Map<string, HTMLButtonElement>());
    useEffect(() => {
        if (!viewer || !host) return;
        let frame = 0;
        const draw = () => {
            frame = 0;
            const box = host.getBoundingClientRect();
            for (const marker of markers) {
                const button = buttons.current.get(marker.id);
                if (!button) continue;
                const point = marker.at ? viewer.projectPoint([marker.at.x_m, -marker.at.y_m, 0])
                    : marker.reference ? viewer.projectComponent?.(marker.reference) ?? null : null;
                button.style.display = point ? "" : "none";
                if (point) button.style.transform = `translate(${point.x - box.left}px, ${point.y - box.top}px) translate(-50%, -50%)`;
            }
        };
        const redraw = () => { if (!frame) frame = window.requestAnimationFrame(draw); };
        redraw();
        const stop = viewer.onSceneChange(redraw);
        const resize = new ResizeObserver(redraw);
        resize.observe(host);
        return () => {
            stop();
            resize.disconnect();
            window.cancelAnimationFrame(frame);
        };
    }, [host, markers, viewer]);
    return (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            {markers.map((marker) => (
                <button key={marker.id} type="button" title={marker.title} aria-label={marker.title} aria-pressed={selected === marker.id}
                    ref={(node) => { if (node) buttons.current.set(marker.id, node); else buttons.current.delete(marker.id); }}
                    onClick={() => onSelect(marker.id)} style={{ display: "none" }}
                    className={cn("pointer-events-auto absolute left-0 top-0 min-h-4 min-w-4 rounded-full border-2 px-1 text-[10px] font-medium leading-3 shadow-sm",
                        TONES[marker.tone], selected === marker.id && "z-10 ring-2 ring-ring ring-offset-1 ring-offset-background")}>
                    {marker.text}
                </button>
            ))}
        </div>
    );
}
