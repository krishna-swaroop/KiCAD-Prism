import { useEffect, useMemo, useRef } from "react";

import { cn } from "@/lib/utils";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { useMarkLabels } from "../result-look";

import { nearestOn, placeTags, type Tag } from "./label-places";

export interface BoardMarker {
    id: string;
    /** Board metres, or the part it stands on. */
    at?: { x_m: number; y_m: number };
    reference?: string;
    /** Read out, and shown on hover. */
    title: string;
    /** The tag beside the dot: a name, and what was found there. */
    name?: string;
    value?: string;
    /** A sign in the dot itself: a number, or what changes there. */
    sign?: string;
    tone: "bad" | "plain" | "quiet";
}

/** A line over the board, through places in board metres. */
export interface BoardPath {
    id: string;
    points: { x_m: number; y_m: number }[];
}

const NO_PATHS: BoardPath[] = [];
const RANK = { bad: 1, plain: 2, quiet: 3 } as const;
const DOTS = { bad: "bg-destructive text-destructive-foreground", plain: "bg-primary text-primary-foreground", quiet: "bg-muted-foreground text-background" } as const;

type Drawn = { dot: HTMLElement | null; tag: HTMLElement | null; line: SVGLineElement | null };

/** Dots on places or parts of the board, each with its tag beside it. They follow the camera; a tag that would cover another moves off and keeps a line to its dot. With labels off only the picked one has its tag. */
export function BoardMarkers({ viewer, host, markers: all, paths = NO_PATHS, selected, onSelect }: {
    viewer: PrismSemanticViewerElement | null;
    host: HTMLElement | null;
    markers: BoardMarker[];
    paths?: BoardPath[];
    selected: string | null;
    onSelect: (id: string) => void;
}) {
    const labels = useMarkLabels();
    const markers = useMemo(() => (labels ? all : all.map((marker) => (marker.id === selected ? marker : { ...marker, name: undefined }))), [all, labels, selected]);
    const drawn = useRef(new Map<string, Drawn>());
    const slots = useRef(new Map<string, number>());
    const lines = useRef(new Map<string, SVGGElement>());
    const keep = (id: string, part: Partial<Drawn>) => { drawn.current.set(id, { ...(drawn.current.get(id) ?? { dot: null, tag: null, line: null }), ...part }); };
    useEffect(() => {
        if (!viewer || !host) return;
        let frame = 0;
        // The picked marker's tag has the first choice of place, then the worst.
        const rank = (marker: BoardMarker) => (marker.id === selected ? 0 : RANK[marker.tone]);
        const order = [...markers].sort((a, b) => rank(a) - rank(b));
        const sizes = new Map(order.flatMap((marker) => {
            const tag = drawn.current.get(marker.id)?.tag;
            return tag ? [[marker.id, { width: tag.offsetWidth, height: tag.offsetHeight }] as const] : [];
        }));
        const draw = () => {
            frame = 0;
            const box = host.getBoundingClientRect();
            for (const path of paths) {
                const places = path.points.flatMap((point) => viewer.projectPoint([point.x_m, -point.y_m, 0]) ?? []);
                const shown = places.length === path.points.length ? places.map((point) => `${point.x - box.left},${point.y - box.top}`).join(" ") : "";
                for (const line of lines.current.get(path.id)?.children ?? []) line.setAttribute("points", shown);
            }
            const dots: { x: number; y: number }[] = [];
            const tags: (Tag & { id: string })[] = [];
            for (const marker of order) {
                const { dot, tag, line } = drawn.current.get(marker.id) ?? {};
                const point = marker.at ? viewer.projectPoint([marker.at.x_m, -marker.at.y_m, 0])
                    : marker.reference ? viewer.projectComponent?.(marker.reference) ?? null : null;
                for (const part of [dot, tag]) if (part) part.style.visibility = point ? "" : "hidden";
                line?.setAttribute("visibility", "hidden");
                if (!point) continue;
                const [x, y] = [point.x - box.left, point.y - box.top];
                dots.push({ x, y });
                if (dot) dot.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
                const size = sizes.get(marker.id);
                if (size) tags.push({ id: marker.id, x, y, ...size });
            }
            placeTags(tags, dots, { width: box.width, height: box.height }, tags.map(({ id }) => slots.current.get(id))).forEach((place, k) => {
                const { tag, line } = drawn.current.get(tags[k].id)!;
                if (!place) {
                    tag!.style.visibility = "hidden";
                    return;
                }
                slots.current.set(tags[k].id, place.slot);
                tag!.style.transform = `translate(${place.left}px, ${place.top}px)`;
                const end = nearestOn(tags[k], place);
                line?.setAttribute("visibility", "visible");
                for (const [name, value] of [["x1", tags[k].x], ["y1", tags[k].y], ["x2", end.x], ["y2", end.y]] as const) line?.setAttribute(name, String(value));
            });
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
    }, [host, markers, paths, selected, viewer]);
    return (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            <svg className="absolute inset-0 size-full" aria-hidden>
                {paths.map((path) => (
                    <g key={path.id} fill="none" strokeLinejoin="round" ref={(node) => { if (node) lines.current.set(path.id, node); else lines.current.delete(path.id); }}>
                        <polygon stroke="hsl(var(--background))" strokeWidth="5" />
                        <polygon stroke="hsl(var(--foreground))" strokeWidth="2" strokeDasharray="6 4" />
                    </g>
                ))}
                {markers.map((marker) => marker.name && <line key={marker.id} ref={(line) => keep(marker.id, { line })} visibility="hidden" stroke="hsl(var(--background))" strokeWidth={1.5} />)}
            </svg>
            {markers.map((marker) => (
                <button key={marker.id} type="button" title={marker.title} aria-label={marker.title} aria-pressed={selected === marker.id} ref={(dot) => keep(marker.id, { dot })}
                    onClick={() => onSelect(marker.id)} style={{ visibility: "hidden" }}
                    className={cn("pointer-events-auto absolute left-0 top-0 flex items-center justify-center rounded-full ring-1 ring-background", DOTS[marker.tone],
                        marker.sign ? "h-4 min-w-4 px-1 text-[10px] font-semibold leading-none" : "size-2", selected === marker.id && "z-10 ring-2")}>
                    {marker.sign}
                </button>
            ))}
            {markers.map((marker) => marker.name && (
                <button key={marker.id} type="button" tabIndex={-1} aria-hidden title={marker.title} ref={(tag) => keep(marker.id, { tag })}
                    onClick={() => onSelect(marker.id)} style={{ visibility: "hidden" }}
                    className={cn("pointer-events-auto absolute left-0 top-0 flex gap-1.5 whitespace-nowrap rounded-sm px-1.5 text-[11px] leading-[18px]",
                        selected === marker.id ? "z-10 bg-foreground text-background" : "bg-background/85 text-foreground hover:bg-background")}>
                    <span className="font-mono font-medium">{marker.name}</span>
                    {marker.value && <span className={cn("tabular-nums", selected === marker.id ? "opacity-75" : marker.tone === "bad" ? "text-destructive" : "text-muted-foreground")}>{marker.value}</span>}
                </button>
            ))}
        </div>
    );
}
