import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Plus, X } from "lucide-react";
import { usePlotArea, useXAxisInverseScale, useXAxisScale, useYAxisScale } from "recharts";

import { Button } from "@/components/ui/button";

import { useLatest } from "../use-latest";

import { SERIES } from "./chart-parts";

/**
 * Two cursors to measure with, the same on every plot: a click places A, a
 * click with Shift places B, either can be dragged or moved with the arrow
 * keys, and Esc takes both away.
 */
export type Which = "a" | "b";
export interface Cursors<T = number> {
    a: T | null;
    b: T | null;
    set: (which: Which, at: T | null) => void;
}

export function useCursors<T = number>(): Cursors<T> {
    const [pair, setPair] = useState<{ a: T | null; b: T | null }>({ a: null, b: null });
    return useMemo(() => ({ ...pair, set: (which, at) => setPair((current) => ({ ...current, [which]: at })) }), [pair]);
}

/** One curve a cursor reads. */
export interface ReadLine {
    key: string;
    name: string;
    color: string;
    dash?: string;
    at: (x: number) => number | null | undefined;
    format: (value: number) => string;
    /** The change from A to B; a signed difference unless given. */
    change?: (a: number, b: number) => string;
}

export const signed = (value: number, format: (value: number) => string) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${format(Math.abs(value))}`;
/** A click that moves less than this (px) places a cursor; more is a drag of the plot. */
const CLICK = 4;
/** How near a cursor has to come to a point of interest to stand on it, px. */
const SNAP = 6;

/** The cursors on a plot. Goes last inside the chart, so that they lie over its lines. */
export function CursorLines({ cursors, lines, snaps }: { cursors: Cursors; lines: ReadLine[]; snaps?: number[] }) {
    const plot = usePlotArea();
    const [x, y, inverse] = [useXAxisScale(), useYAxisScale(), useXAxisInverseScale()];
    const group = useRef<SVGGElement>(null);
    const latest = useLatest({ plot, x, inverse, snaps, set: cursors.set });

    /** The value at a client x: a point of interest nearby, else exactly there, inside the plot. */
    const valueAt = useCallback((clientX: number): number | null => {
        const now = latest.current;
        const svg = group.current?.ownerSVGElement;
        if (!svg || !now.plot || !now.x || !now.inverse) return null;
        const px = Math.min(now.plot.x + now.plot.width, Math.max(now.plot.x, clientX - svg.getBoundingClientRect().left));
        const near = (now.snaps ?? []).map((value) => ({ value, off: Math.abs(Number(now.x!(value)) - px) })).filter((item) => item.off <= SNAP).sort((a, b) => a.off - b.off)[0];
        const value = near?.value ?? Number(now.inverse(px));
        return Number.isFinite(value) ? value : null;
    }, [latest]);

    useEffect(() => {
        const svg = group.current?.ownerSVGElement;
        if (!svg) return;
        let down: { x: number; y: number } | null = null;
        const press = (event: globalThis.PointerEvent) => { down = event.button === 0 ? { x: event.clientX, y: event.clientY } : null; };
        const click = (event: MouseEvent) => {
            const start = down;
            down = null;
            const area = latest.current.plot;
            if (!start || !area || Math.hypot(event.clientX - start.x, event.clientY - start.y) > CLICK || (event.target as Element).closest("[data-own-click]")) return;
            const box = svg.getBoundingClientRect();
            const [px, py] = [event.clientX - box.left, event.clientY - box.top];
            if (px < area.x - 2 || px > area.x + area.width + 2 || py < area.y || py > area.y + area.height) return;
            const which = event.shiftKey ? "b" : "a";
            latest.current.set(which, valueAt(event.clientX));
            // its keys work at once
            window.requestAnimationFrame(() => svg.querySelector<SVGGElement>(`[data-cursor=${which}]`)?.focus({ preventScroll: true }));
        };
        svg.addEventListener("pointerdown", press);
        svg.addEventListener("click", click);
        return () => {
            svg.removeEventListener("pointerdown", press);
            svg.removeEventListener("click", click);
        };
    }, [latest, valueAt]);

    const shown = (["b", "a"] as const).flatMap((which) => {
        const at = cursors[which];
        const px = at === null || !x ? NaN : Number(x(at));
        return plot && Number.isFinite(px) && px >= plot.x - 0.5 && px <= plot.x + plot.width + 0.5 ? [{ which, at: at!, px }] : [];
    });
    const onKey = (which: Which, px: number) => (event: KeyboardEvent) => {
        if (event.key === "Escape") {
            cursors.set("a", null);
            cursors.set("b", null);
        } else if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && plot && inverse) {
            const next = px + (event.key === "ArrowLeft" ? -1 : 1) * (event.shiftKey ? 10 : 1);
            cursors.set(which, Number(inverse(Math.min(plot.x + plot.width, Math.max(plot.x, next)))));
        } else return;
        event.preventDefault();
        event.stopPropagation();
    };
    const drag = (which: Which) => (event: PointerEvent<SVGGElement>) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) cursors.set(which, valueAt(event.clientX));
    };
    return (
        <g ref={group}>
            {plot && shown.map(({ which, at, px }) => (
                <g key={which} data-cursor={which} data-own-click tabIndex={0} role="slider" aria-label={`Cursor ${which.toUpperCase()}`} aria-valuenow={at} className="group cursor-ew-resize outline-none"
                    onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); event.currentTarget.focus({ preventScroll: true }); }}
                    onMouseDown={(event) => event.stopPropagation()} onPointerMove={drag(which)} onKeyDown={onKey(which, px)}>
                    <rect x={px - 7} y={plot.y} width={14} height={plot.height} fill="transparent" />
                    <line x1={px} x2={px} y1={plot.y} y2={plot.y + plot.height} stroke={SERIES.limit} strokeWidth={1} strokeDasharray={which === "b" ? "4 3" : undefined} />
                    {y && lines.map((line) => {
                        const value = line.at(at);
                        const py = value === null || value === undefined ? NaN : Number(y(value));
                        return Number.isFinite(py) && py >= plot.y && py <= plot.y + plot.height
                            ? <circle key={line.key} cx={px} cy={py} r={3.5} fill={line.color} stroke="hsl(var(--background))" strokeWidth={1.5} /> : null;
                    })}
                    <rect x={px - 8} y={plot.y} width={16} height={15} rx={2} fill={SERIES.limit} className="group-focus-visible:stroke-ring group-focus-visible:stroke-2" />
                    <text x={px} y={plot.y + 11.5} textAnchor="middle" fontSize={11} fontWeight={600} fill="hsl(var(--background))" className="select-none">{which.toUpperCase()}</text>
                </g>
            ))}
        </g>
    );
}

/** What the cursors read, under the plot: a column for each curve, and the change from A to B. */
export function CursorReadout({ cursors, name, format, apart, lines, range }: {
    cursors: Cursors;
    /** What the plot runs over. */
    name: string;
    format: (x: number) => string;
    apart: (a: number, b: number) => string;
    lines: ReadLine[];
    /** Where a second cursor may be put; a third of the way from A to the farther end. */
    range: { low: number; high: number; log?: boolean };
}) {
    const { a, b } = cursors;
    if (a === null && b === null) return null;
    const read = (line: ReadLine, x: number | null) => { const value = x === null ? null : line.at(x); return value === null || value === undefined || !Number.isFinite(value) ? null : value; };
    const second = () => {
        const [low, high, from] = range.log ? [Math.log(range.low), Math.log(range.high), Math.log(a!)] : [range.low, range.high, a!];
        const at = from + ((high - from > from - low ? high : low) - from) / 3;
        cursors.set("b", range.log ? Math.exp(at) : at);
    };
    return (
        <div className="shrink-0 border-t px-3 py-2"><ReadoutTable head={[{ name }, ...lines]} rows={[
            ...(a === null ? [] : [{ name: "A", cells: [format(a), ...lines.map((line) => { const value = read(line, a); return value === null ? "–" : line.format(value); })] }]),
            ...(b === null ? [] : [{ name: "B", cells: [format(b), ...lines.map((line) => { const value = read(line, b); return value === null ? "–" : line.format(value); })] }]),
            ...(a === null || b === null ? [] : [{ name: "B − A", cells: [apart(a, b), ...lines.map((line) => {
                const [from, to] = [read(line, a), read(line, b)];
                return from === null || to === null ? "–" : line.change ? line.change(from, to) : signed(to - from, line.format);
            })] }]),
        ]} onSecond={a !== null && b === null ? second : undefined} onClear={() => { cursors.set("a", null); cursors.set("b", null); }} /></div>
    );
}

export function ReadoutTable({ head, rows, onSecond, armed, onClear }: {
    head: { name: string; color?: string; dash?: string }[];
    rows: { name: string; cells: string[] }[];
    /** Asks for the second cursor; `armed` once the next click will place it. */
    onSecond?: () => void;
    armed?: boolean;
    onClear: () => void;
}) {
    return (
        <div className="flex items-start gap-2 text-xs">
            <div className="min-w-0 overflow-x-auto">
                <table className="whitespace-nowrap tabular-nums">
                    <thead className="text-muted-foreground">
                        <tr>
                            <th className="w-12 font-normal"><span className="sr-only">Cursor</span></th>
                            {head.map((column) => (
                                <th key={column.name} className="pb-0.5 pr-6 text-left font-normal">
                                    <span className="flex items-center gap-1.5">
                                        {column.color && <svg width="12" height="8" aria-hidden><line x1="0" x2="12" y1="4" y2="4" stroke={column.color} strokeWidth="2" strokeDasharray={column.dash} /></svg>}
                                        {column.name}
                                    </span>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => (
                            <tr key={row.name}>
                                <th scope="row" className="pr-3 text-left font-semibold">{row.name}</th>
                                {row.cells.map((cell, k) => <td key={head[k].name} className="min-w-20 pr-6">{cell}</td>)}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-1">
                {onSecond && <Button variant="outline" size="xs" title="Shift-click places it too" aria-pressed={armed} className={armed ? "border-primary text-primary" : undefined} onClick={onSecond}><Plus className="size-3" aria-hidden /> Cursor B</Button>}
                <Button variant="ghost" size="icon" className="size-6" aria-label="Remove the cursors" title="Remove the cursors (Esc)" onClick={onClear}><X className="size-3.5" aria-hidden /></Button>
            </div>
        </div>
    );
}
