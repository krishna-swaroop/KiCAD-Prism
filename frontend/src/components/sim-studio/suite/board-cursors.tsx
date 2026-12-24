import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import type { PrismAnalyticReading, PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { sampleAt } from "../dc-drop/results/grids";
import type { LoadedGrid } from "../run-overlay";
import { useLatest } from "../use-latest";

import { ReadoutTable, signed, type Cursors, type Which } from "./cursors";
import { layerName } from "./quantities";

/** After the pointer rests this long, one exact (GPU) pick refines the reading: it knows the via barrels. */
const REST_MS = 150;
/** A click that moves less than this (px) places a cursor; more is the camera being dragged. */
const CLICK = 4;

/** A place on the copper, and the value read there. */
export interface Spot {
    mm: [number, number];
    sliceKey?: string;
    world: [number, number, number];
    value: number;
}

type Reading = Spot & { marker?: PrismAnalyticReading["marker"] };

/** What is drawn on the board, as the cursors read it. */
export interface BoardField {
    name: string;
    /** Under a client point: cheap enough for every pointer move. */
    read: (clientX: number, clientY: number) => Reading | null;
    refine?: (clientX: number, clientY: number) => Promise<Reading | null>;
    /** At a cursor already placed, in what the board shows now. */
    at: (spot: Spot) => number | null;
    format: (value: number) => string;
    change?: (value: number) => string;
}

const readingOf = (hit: PrismAnalyticReading | null): Reading | null =>
    (hit?.boardMm && hit.world && Number.isFinite(hit.value) ? { mm: hit.boardMm, sliceKey: hit.sliceKey, world: hit.world, value: hit.value!, marker: hit.marker } : null);

/** The field a run's rasters put on the board. */
export function gridField(viewer: PrismSemanticViewerElement, grid: LoadedGrid["grid"], look: Pick<BoardField, "name" | "format" | "change">): BoardField {
    return {
        ...look,
        read: (x, y) => readingOf(viewer.analyticProbe(x, y)),
        refine: async (x, y) => readingOf(await viewer.analyticAt(x, y)),
        at: ({ sliceKey, mm }) => {
            const slice = grid.slices.find((item) => item.slice_key === sliceKey);
            const value = slice ? sampleAt(grid, slice, mm) : NaN;
            return Number.isFinite(value) ? value : null;
        },
    };
}

/** A field drawn on a mesh pack's copper, such as the planes' voltage. */
export function meshField(viewer: PrismSemanticViewerElement, fieldName: string, look: Pick<BoardField, "name" | "format" | "change">): BoardField {
    const read = (x: number, y: number): Reading | null => {
        const hit = viewer.meshElementAt?.(x, y);
        const value = hit?.copper.map((item) => item.fields?.[fieldName]).find((item) => typeof item === "number");
        return hit && typeof value === "number" ? { mm: hit.pointMm, sliceKey: hit.sliceKey, world: [hit.pointMm[0] / 1e3, -hit.pointMm[1] / 1e3, 0], value } : null;
    };
    return {
        ...look, read,
        // the pack has no lookup by place: read where the spot shows now
        at: (spot) => { const shown = viewer.projectPoint(spot.world); return shown && (read(shown.x, shown.y)?.value ?? null); },
    };
}

const place = ({ mm }: Spot) => `${mm[0].toFixed(2)}, ${mm[1].toFixed(2)} mm`;

/**
 * The value under the pointer, and two cursors to measure with: a click on
 * the copper places A, a click with Shift places B, and Esc takes both away.
 * They stay on their copper as the camera moves and read whatever the board
 * is coloured by. Drawn in place, so that moving renders no React tree.
 */
export function BoardCursors({ viewer, host, active, field, cursors }: {
    viewer: PrismSemanticViewerElement | null;
    host: HTMLElement | null;
    active: boolean;
    field: BoardField | null;
    cursors: Cursors<Spot>;
}) {
    const halo = useRef<SVGPolygonElement>(null);
    const ring = useRef<SVGPolygonElement>(null);
    const dot = useRef<SVGCircleElement>(null);
    const hover = useRef<SVGGElement>(null);
    const label = useRef<HTMLDivElement>(null);
    const value = useRef<HTMLDivElement>(null);
    const where = useRef<HTMLDivElement>(null);
    const line = useRef<SVGGElement>(null);
    const flags = { a: useRef<HTMLButtonElement>(null), b: useRef<HTMLButtonElement>(null) };
    // The next click places B, for hands without Shift.
    const [armed, setArmed] = useState(false);
    const latest = useLatest({ field, cursors, flags, armed });
    const redrawFlags = useRef<() => void>(() => undefined);
    const live = active && !!field;

    useEffect(() => {
        if (!viewer || !host || !live) return;
        viewer.setClickSelect(false);
        host.style.cursor = "crosshair";
        let point: { x: number; y: number } | null = null;
        let down: { x: number; y: number } | null = null;
        let [frame, rest, ticket] = [0, 0, 0];

        const hide = () => {
            if (hover.current) hover.current.style.display = "none";
            if (label.current) label.current.style.display = "none";
        };
        const show = (hit: Reading | null) => {
            if (!point || !hit) return hide();
            const box = host.getBoundingClientRect();
            if (hover.current) hover.current.style.display = hit.marker ? "" : "none";
            if (hit.marker) {
                const points = hit.marker.ring.map((p) => `${p.x - box.left},${p.y - box.top}`).join(" ");
                halo.current?.setAttribute("points", points);
                ring.current?.setAttribute("points", points);
                dot.current?.setAttribute("cx", String(hit.marker.centre.x - box.left));
                dot.current?.setAttribute("cy", String(hit.marker.centre.y - box.top));
            }
            if (label.current && value.current && where.current) {
                value.current.textContent = latest.current.field!.format(hit.value);
                where.current.textContent = [hit.sliceKey && layerName(hit.sliceKey), place(hit)].filter(Boolean).join(", ");
                label.current.style.display = "";
                // on the other side where it would leave the board's pane
                const [w, h] = [label.current.offsetWidth, label.current.offsetHeight];
                const [x, y] = [point.x - box.left, point.y - box.top];
                label.current.style.transform = `translate(${x + 14 + w > box.width ? x - 14 - w : x + 14}px, ${y + 14 + h > box.height ? y - 14 - h : y + 14}px)`;
            }
        };
        const drawFlags = () => {
            const box = host.getBoundingClientRect();
            const { cursors: held, flags: buttons } = latest.current;
            const [a, b] = (["a", "b"] as const).map((which) => {
                const spot = held[which];
                const at = spot ? viewer.projectPoint(spot.world) : null;
                const button = buttons[which].current;
                if (button) {
                    button.style.display = at ? "" : "none";
                    if (at) button.style.transform = `translate(${at.x - box.left}px, ${at.y - box.top}px) translate(-50%, -100%)`;
                }
                return at && { x: at.x - box.left, y: at.y - box.top };
            });
            if (!line.current) return;
            line.current.style.display = a && b ? "" : "none";
            if (a && b) for (const part of line.current.children) for (const [name, at] of [["x1", a.x], ["y1", a.y], ["x2", b.x], ["y2", b.y]] as const) part.setAttribute(name, String(at));
        };
        redrawFlags.current = drawFlags;
        const read = () => {
            frame = 0;
            drawFlags();
            if (!point) return;
            ticket += 1;
            show(latest.current.field?.read(point.x, point.y) ?? null);
        };
        const schedule = () => { if (!frame) frame = window.requestAnimationFrame(read); };
        const refine = async () => {
            const [at, mine] = [point, ++ticket];
            if (!at) return;
            const hit = await latest.current.field?.refine?.(at.x, at.y).catch(() => null);
            if (hit && mine === ticket && point === at) show(hit);
        };
        const leave = () => {
            point = null;
            ticket += 1;
            window.clearTimeout(rest);
            hide();
        };
        const move = (event: globalThis.PointerEvent) => {
            // A held button is the camera, and a control over the board is not the board.
            if (event.buttons !== 0 || event.target !== viewer) return leave();
            point = { x: event.clientX, y: event.clientY };
            schedule();
            window.clearTimeout(rest);
            rest = window.setTimeout(() => void refine(), REST_MS);
        };
        const press = (event: globalThis.PointerEvent) => { down = event.button === 0 && event.target === viewer ? { x: event.clientX, y: event.clientY } : null; };
        const release = (event: globalThis.PointerEvent) => {
            const start = down;
            down = null;
            if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > CLICK) return;
            const hit = latest.current.field?.read(event.clientX, event.clientY);
            if (!hit) return;
            const which = event.shiftKey || latest.current.armed ? "b" : "a";
            latest.current.cursors.set(which, hit);
            setArmed(false);
            window.requestAnimationFrame(() => latest.current.flags[which].current?.focus({ preventScroll: true }));
        };
        host.addEventListener("pointermove", move);
        host.addEventListener("pointerleave", leave);
        host.addEventListener("pointerdown", press);
        host.addEventListener("pointerup", release);
        const stop = viewer.onSceneChange(schedule);
        drawFlags();
        return () => {
            viewer.setClickSelect(true);
            host.style.cursor = "";
            host.removeEventListener("pointermove", move);
            host.removeEventListener("pointerleave", leave);
            host.removeEventListener("pointerdown", press);
            host.removeEventListener("pointerup", release);
            stop();
            window.cancelAnimationFrame(frame);
            window.clearTimeout(rest);
            hide();
        };
    }, [host, latest, live, viewer]);
    useEffect(() => redrawFlags.current(), [cursors.a, cursors.b]);

    const { a, b } = cursors;
    const clear = () => { cursors.set("a", null); cursors.set("b", null); setArmed(false); };
    const drag = (which: Which) => (event: PointerEvent<HTMLButtonElement>) => {
        const hit = event.currentTarget.hasPointerCapture(event.pointerId) ? field?.read(event.clientX, event.clientY) : null;
        if (hit) cursors.set(which, hit);
    };
    const onKey = (which: Which) => (event: KeyboardEvent) => {
        const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
        const spot = cursors[which];
        const at = by && spot ? viewer?.projectPoint(spot.world) : null;
        if (event.key === "Escape") clear();
        else if (by && at) {
            const step = event.shiftKey ? 10 : 1;
            const hit = field?.read(at.x + by[0] * step, at.y + by[1] * step);
            if (hit) cursors.set(which, hit);
        } else return;
        event.preventDefault();
        event.stopPropagation();
    };
    if (!live) return null;
    const at = (spot: Spot) => { const read = field!.at(spot); return read === null ? "–" : field!.format(read); };
    const [from, to] = [a && field!.at(a), b && field!.at(b)];
    return (
        <>
            <svg className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible">
                <g ref={line} style={{ display: "none" }} strokeLinecap="round">
                    <line stroke="black" strokeOpacity={0.45} strokeWidth={4} />
                    <line stroke="white" strokeWidth={1.5} strokeDasharray="6 4" />
                </g>
                <g ref={hover} style={{ display: "none" }}>
                    <polygon ref={halo} fill="rgba(255,255,255,0.18)" stroke="black" strokeWidth={3} strokeOpacity={0.55} />
                    <polygon ref={ring} fill="none" stroke="white" strokeWidth={1.5} />
                    <circle ref={dot} r={1.8} fill="white" stroke="black" strokeWidth={0.8} />
                </g>
            </svg>
            {(["a", "b"] as const).map((which) => cursors[which] && (
                <button key={which} ref={flags[which]} type="button" aria-label={`Cursor ${which.toUpperCase()}`} onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
                    onPointerMove={drag(which)} onKeyDown={onKey(which)} style={{ display: "none" }}
                    className="group absolute left-0 top-0 z-20 flex cursor-grab touch-none flex-col items-center outline-none active:cursor-grabbing">
                    <span className="flex size-[18px] items-center justify-center rounded-sm bg-foreground text-[11px] font-semibold leading-none text-background ring-1 ring-background group-focus-visible:ring-2 group-focus-visible:ring-ring">{which.toUpperCase()}</span>
                    <span className="h-2 w-px bg-foreground ring-[0.5px] ring-background" />
                </button>
            ))}
            <div ref={label} className="pointer-events-none absolute left-0 top-0 z-30 whitespace-nowrap rounded-md border bg-background/95 px-2 py-1 text-xs shadow-sm" style={{ display: "none" }}>
                <div ref={value} className="font-medium tabular-nums" />
                <div ref={where} className="tabular-nums text-muted-foreground" />
            </div>
            {(a || b) && (
                <div className="absolute bottom-3 left-3 z-20 rounded-md border bg-background/95 px-3 py-2 shadow-sm backdrop-blur">
                    <ReadoutTable head={[{ name: field!.name }, { name: "Layer" }, { name: "Place" }]} onClear={clear} armed={armed} onSecond={a && !b ? () => setArmed((on) => !on) : undefined} rows={[
                        ...(a ? [{ name: "A", cells: [at(a), layerName(a.sliceKey), place(a)] }] : []),
                        ...(b ? [{ name: "B", cells: [at(b), layerName(b.sliceKey), place(b)] }] : []),
                        ...(a && b ? [{ name: "B − A", cells: [from === null || to === null ? "–" : (field!.change ?? ((v: number) => signed(v, field!.format)))(to - from), "", `${Math.hypot(b.mm[0] - a.mm[0], b.mm[1] - a.mm[1]).toFixed(2)} mm apart`] }] : []),
                    ]} />
                </div>
            )}
        </>
    );
}
