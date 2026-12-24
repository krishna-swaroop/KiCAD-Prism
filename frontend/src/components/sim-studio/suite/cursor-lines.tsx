import { useCallback, useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
// react-doctor-disable-next-line prefer-dynamic-import - only the charts use it, and they are loaded with React.lazy
import { usePlotArea, useXAxisInverseScale, useXAxisScale, useYAxisScale } from "recharts";

import { useLatest } from "../use-latest";

import { SERIES } from "./chart-parts";
import type { Cursors, ReadLine, Which } from "./cursors";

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
        let [value, nearest] = [Number(now.inverse(px)), SNAP];
        for (const snap of now.snaps ?? []) {
            const off = Math.abs(Number(now.x(snap)) - px);
            if (off <= nearest) [value, nearest] = [snap, off];
        }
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
