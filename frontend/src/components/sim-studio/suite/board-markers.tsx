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

/** A line over the board, through places in board metres. */
export interface BoardPath {
    id: string;
    points: { x_m: number; y_m: number }[];
}

const NO_PATHS: BoardPath[] = [];

const TONES: Record<BoardMarker["tone"], string> = {
    bad: "border-destructive bg-destructive text-destructive-foreground",
    plain: "border-primary bg-background text-foreground",
    quiet: "border-muted-foreground bg-background text-muted-foreground",
};

/** Buttons that stay on their place or part of the board as the camera moves. */
export function BoardMarkers({ viewer, host, markers, paths = NO_PATHS, selected, onSelect }: {
    viewer: PrismSemanticViewerElement | null;
    host: HTMLElement | null;
    markers: BoardMarker[];
    paths?: BoardPath[];
    selected: string | null;
    onSelect: (id: string) => void;
}) {
    const buttons = useRef(new Map<string, HTMLButtonElement>());
    const lines = useRef(new Map<string, SVGGElement>());
    useEffect(() => {
        if (!viewer || !host) return;
        let frame = 0;
        const draw = () => {
            frame = 0;
            const box = host.getBoundingClientRect();
            for (const path of paths) {
                const places = path.points.flatMap((point) => viewer.projectPoint([point.x_m, -point.y_m, 0]) ?? []);
                const shown = places.length === path.points.length ? places.map((point) => `${point.x - box.left},${point.y - box.top}`).join(" ") : "";
                for (const line of lines.current.get(path.id)?.children ?? []) line.setAttribute("points", shown);
            }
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
    }, [host, markers, paths, viewer]);
    return (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            {paths.length > 0 && (
                <svg className="absolute inset-0 size-full" aria-hidden>
                    {paths.map((path) => (
                        <g key={path.id} fill="none" strokeLinejoin="round" ref={(node) => { if (node) lines.current.set(path.id, node); else lines.current.delete(path.id); }}>
                            <polygon stroke="hsl(var(--background))" strokeWidth="5" />
                            <polygon stroke="hsl(var(--foreground))" strokeWidth="2" strokeDasharray="6 4" />
                        </g>
                    ))}
                </svg>
            )}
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
