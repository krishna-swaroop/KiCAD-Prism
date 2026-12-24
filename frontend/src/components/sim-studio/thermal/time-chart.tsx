import { useMemo } from "react";
// react-doctor-disable-next-line prefer-dynamic-import - the whole module is loaded with React.lazy (see ThermalView)
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, usePlotArea, useXAxisScale, XAxis, YAxis } from "recharts";

import { formatSpan, spanTicks } from "../dc-drop/phases-model";
import { ChartTip, GRID, SERIES, TICK } from "../suite/chart-parts";
import { niceTicks, valueAlong } from "../suite/curves";
import { CursorLines } from "../suite/cursor-lines";
import { CursorReadout, useCursors, type Cursors, type ReadLine } from "../suite/cursors";
import { BAD, EndNames, LimitName, NAMES } from "../suite/plot";
import { celsius, kelvin } from "../suite/quantities";

import { decisive, type Curves, type PartRow } from "./thermal-model";

/** The other parts drawn behind the one in focus. */
const OTHERS = 6;
/** More phases than this are not marked one by one. */
const MARKED = 40;
const ROOM = { top: 26, right: NAMES, bottom: 0, left: 0 };

interface Drawn { key: string; id: string | null; name: string; values: number[]; role: "focus" | "under" | "other" }
type Span = { id: string; from: number; to: number };

/** The phases as a strip over the plot, their joints carried down through it. */
function PhaseStrip({ spans, end }: { spans: Span[]; end: number }) {
    const plot = usePlotArea();
    const x = useXAxisScale();
    if (!plot || !x || spans.length > MARKED) return null;
    return (
        <g>
            {spans.map((span) => {
                const [from, to] = [Number(x(span.from)), Number(x(Math.min(span.to, end)))];
                if (!Number.isFinite(from) || !Number.isFinite(to)) return null;
                return (
                    <g key={span.from}>
                        {span.from > 0 && <line x1={from} x2={from} y1={plot.y} y2={plot.y + plot.height} {...GRID} />}
                        <rect x={from + 1} y={plot.y - 20} width={Math.max(0, to - from - 2)} height={15} fill="hsl(var(--muted))" />
                        {to - from > span.id.length * 6.4 + 8 && <text x={from + 6} y={plot.y - 9} {...TICK} fill="hsl(var(--foreground))">{span.id}</text>}
                    </g>
                );
            })}
        </g>
    );
}

/** The time the board above is shown at, on the axis. */
function ShownAt({ time }: { time: number }) {
    const plot = usePlotArea();
    const x = useXAxisScale();
    const at = x ? Number(x(time)) : NaN;
    if (!plot || !Number.isFinite(at)) return null;
    const y = plot.y + plot.height;
    return <path d={`M${at},${y - 7} l5,7 h-10 z`} fill={SERIES.limit}><title>{`Board shown at ${formatSpan(time)}`}</title></path>;
}

/**
 * The part in focus through the phases, with the board under it, its limit and
 * the time it spends over that; the other parts stay behind it. Cursor A also
 * shows the board at the nearest time there is a map for.
 */
export function TimeChart({ curves, parts, focus, boardLimitC, spans, times, at, onSelect, onAt }: {
    curves: Curves;
    parts: PartRow[];
    /** The part in front; null is the board itself. */
    focus: PartRow | null;
    boardLimitC?: number;
    spans: Span[];
    /** The times the board can be shown at, and the one it shows. */
    times: number[];
    at: number | null;
    onSelect: (component: string) => void;
    onAt: (index: number) => void;
}) {
    const { t } = curves;
    const lines = useMemo<Drawn[]>(() => {
        const own = (part: PartRow) => curves.parts.get(part.component)?.[decisive(part).node];
        const others = parts.filter((part) => part !== focus && own(part)).slice(0, OTHERS)
            .map((part, k): Drawn => ({ key: `other${k}`, id: part.component, name: part.name, values: own(part)!, role: "other" }));
        const values = focus ? own(focus) : curves.board;
        const under = focus && decisive(focus).node !== "board" ? curves.parts.get(focus.component)?.board : undefined;
        return [...others,
            ...(under ? [{ key: "under", id: null, name: "Board under it", values: under, role: "under" } as const] : []),
            ...(values ? [{ key: "focus", id: focus?.component ?? null, name: focus?.name ?? "Board", values, role: "focus" } as const] : [])];
    }, [curves, focus, parts]);
    const limit = focus ? decisive(focus).limitC : boardLimitC;
    const data = useMemo(() => t.map((time, k) => {
        const row: Record<string, number | [number, number]> = { t: time };
        for (const line of lines) row[line.key] = line.values[k];
        if (limit !== undefined && typeof row.focus === "number") row.over = [limit, Math.max(limit, row.focus)];
        return row;
    }), [limit, lines, t]);
    const [low, high] = useMemo(() => {
        const [a, b] = lines.flatMap((line) => line.values).concat(limit ?? []).reduce(([x, y], v) => [Math.min(x, v), Math.max(y, v)], [Infinity, -Infinity]);
        const pad = Math.max(1, (b - a) * 0.06);
        return [a - pad, b + pad];
    }, [limit, lines]);
    const end = t[t.length - 1] ?? 1;
    const ticks = niceTicks(low, high, 5);
    const pair = useCursors();
    const cursors: Cursors = {
        ...pair, set: (which, time) => {
            pair.set(which, time);
            if (which === "a" && time !== null && times.length > 1) onAt(times.reduce((held, value, k) => (Math.abs(value - time) < Math.abs(times[held] - time) ? k : held), 0));
        },
    };
    const read = [...lines].reverse().map((line): ReadLine => ({
        key: line.key, name: line.name, color: line.role === "other" ? SERIES.quiet : SERIES.board, dash: line.role === "under" ? "4 3" : undefined,
        at: (time) => valueAlong(t, line.values, time), format: celsius, change: (a, b) => kelvin(b - a),
    }));
    return (
        <div className="flex h-full min-h-0 flex-col"><div className="min-h-0 flex-1"><ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={ROOM} className="cursor-crosshair">
                <CartesianGrid {...GRID} vertical={false} />
                <XAxis dataKey="t" type="number" domain={[0, end]} ticks={spanTicks(end)} tick={TICK} height={24} tickLine={false} axisLine={GRID} tickFormatter={formatSpan} />
                <YAxis domain={[low, high]} ticks={ticks} allowDataOverflow tick={TICK} width={56} tickLine={false} axisLine={false}
                    tickFormatter={(value: number) => (value === ticks[ticks.length - 1] ? `${value} °C` : String(value))} />
                <PhaseStrip spans={spans} end={end} />
                {limit !== undefined && <Area type="linear" dataKey="over" stroke="none" fill={BAD} fillOpacity={0.22} isAnimationActive={false} activeDot={false} />}
                {limit !== undefined && <ReferenceLine y={limit} stroke={BAD} strokeWidth={1} />}
                {lines.map((line) => (
                    <Line key={line.key} type="linear" dataKey={line.key} dot={false} activeDot={line.role === "focus" ? { r: 3 } : false} isAnimationActive={false}
                        stroke={line.role === "other" ? SERIES.quiet : SERIES.board} strokeOpacity={line.role === "other" ? 0.45 : 1}
                        strokeWidth={line.role === "focus" ? 2 : 1} strokeDasharray={line.role === "under" ? "4 3" : undefined} />
                ))}
                <Tooltip isAnimationActive={false} cursor={{ stroke: SERIES.quiet, strokeOpacity: 0.5 }} content={({ active, label }) => {
                    const k = active ? t.indexOf(Number(label)) : -1;
                    return k < 0 ? null : (
                        <ChartTip title={formatSpan(t[k])} rows={[...lines].sort((a, b) => b.values[k] - a.values[k]).map((line) => ({
                            key: line.key, name: line.name, color: line.role === "other" ? SERIES.quiet : SERIES.board, dash: line.role === "under" ? "4 3" : undefined, value: celsius(line.values[k]),
                        }))} />
                    );
                }} />
                {limit !== undefined && <LimitName value={limit} text={`Limit ${limit} °C`} />}
                <EndNames lines={lines.map((line) => ({
                    key: line.key, name: line.name, value: line.values[line.values.length - 1], color: line.role === "other" ? SERIES.quiet : SERIES.board,
                    strong: line.role === "focus", onPick: line.role === "other" && line.id ? () => onSelect(line.id!) : undefined,
                }))} />
                {at !== null && times.length > 1 && <ShownAt time={at} />}
                <CursorLines cursors={cursors} lines={read} snaps={spans.length > MARKED ? undefined : spans.map((span) => span.from)} />
            </ComposedChart>
        </ResponsiveContainer></div>
        <CursorReadout cursors={cursors} name="Time" format={formatSpan} apart={(a, b) => formatSpan(Math.abs(b - a))} lines={read} range={{ low: 0, high: end }} /></div>
    );
}
