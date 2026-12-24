import { useMemo } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, usePlotArea, useXAxisScale, useYAxisScale, XAxis, YAxis } from "recharts";

import { formatSpan, spanTicks } from "../dc-drop/phases-model";
import { ChartTip, GRID, SERIES, TICK } from "../suite/chart-parts";
import { niceTicks } from "../suite/curves";
import { celsius } from "../suite/quantities";

import { decisive, type Curves, type PartRow } from "./thermal-model";

/** The other parts drawn behind the one in focus. */
const OTHERS = 6;
/** More phases than this are not marked one by one. */
const MARKED = 40;
const ROOM = { top: 26, right: 118, bottom: 0, left: 0 };
const LINE_HEIGHT = 14;
const BAD = "hsl(var(--destructive))";
/** Keeps a label readable where it crosses a line. */
const HALO = { stroke: "hsl(var(--background))", strokeWidth: 4, strokeLinejoin: "round", paintOrder: "stroke" } as const;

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

/** Places as near as they can be to where they are wanted, `LINE_HEIGHT` apart and inside `low` to `high`; `wanted` rises. */
export function spread(wanted: number[], low: number, high: number): number[] {
    const groups: { sum: number; count: number }[] = [];
    const top = (group: { sum: number; count: number }) => Math.max(low, Math.min(high - (group.count - 1) * LINE_HEIGHT, group.sum / group.count));
    for (const at of wanted) {
        let group = { sum: at, count: 1 };
        for (let last = groups[groups.length - 1]; last && top(last) + last.count * LINE_HEIGHT > top(group); last = groups[groups.length - 1]) {
            groups.pop();
            group = { sum: last.sum + group.sum - group.count * last.count * LINE_HEIGHT, count: last.count + group.count };
        }
        groups.push(group);
    }
    return groups.flatMap((group) => Array.from({ length: group.count }, (_, k) => top(group) + k * LINE_HEIGHT));
}

/** Each line's name at its end, moved apart where ends meet and led back to its line. */
function EndLabels({ lines, onSelect }: { lines: Drawn[]; onSelect: (id: string) => void }) {
    const plot = usePlotArea();
    const y = useYAxisScale();
    if (!plot || !y) return null;
    const ends = lines.map((line) => ({ line, end: Number(y(line.values[line.values.length - 1])) })).filter(({ end }) => Number.isFinite(end)).sort((a, b) => a.end - b.end);
    const places = spread(ends.map(({ end }) => end), plot.y + 4, plot.y + plot.height - 4);
    const edge = plot.x + plot.width;
    return (
        <g>
            {ends.map(({ line, end }, k) => {
                const pickable = line.role === "other" && line.id;
                return (
                    <g key={line.key} className={pickable ? "cursor-pointer" : undefined} onClick={pickable ? (event) => { event.stopPropagation(); onSelect(line.id!); } : undefined}>
                        <path d={`M${edge + 2},${end} L${edge + 14},${places[k]}`} fill="none" stroke={line.role === "other" ? SERIES.quiet : SERIES.board} strokeOpacity={0.6} />
                        <text x={edge + 18} y={places[k] + 4} fontSize={TICK.fontSize} fontWeight={line.role === "focus" ? 600 : 400}
                            fill={line.role === "focus" ? "hsl(var(--foreground))" : TICK.fill} className={pickable ? "hover:fill-foreground" : undefined}>{line.name}</text>
                    </g>
                );
            })}
        </g>
    );
}

function LimitName({ value }: { value: number }) {
    const plot = usePlotArea();
    const y = useYAxisScale();
    if (!plot || !y) return null;
    return <text x={plot.x + plot.width - 6} y={Number(y(value)) - 6} textAnchor="end" fontSize={TICK.fontSize} fill={BAD} {...HALO}>Limit {value} °C</text>;
}

/**
 * The part in focus through the phases, with the board under it, its limit and
 * the time it spends over that; the other parts stay behind it. A click shows
 * the board at the nearest time there is a map for.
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
    const pick = (time: number) => {
        const nearest = times.reduce((held, value, k) => (Math.abs(value - time) < Math.abs(times[held] - time) ? k : held), 0);
        if (times.length > 1 && Number.isFinite(time)) onAt(nearest);
    };
    return (
        <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={ROOM} className={times.length > 1 ? "cursor-pointer" : undefined} onClick={(state) => pick(Number(state?.activeLabel))}>
                <CartesianGrid {...GRID} vertical={false} />
                <XAxis dataKey="t" type="number" domain={[0, end]} ticks={spanTicks(end)} tick={TICK} height={24} tickLine={false} axisLine={GRID} tickFormatter={formatSpan} />
                <YAxis domain={[low, high]} ticks={ticks} allowDataOverflow tick={TICK} width={56} tickLine={false} axisLine={false}
                    tickFormatter={(value: number) => (value === ticks[ticks.length - 1] ? `${value} °C` : String(value))} />
                <PhaseStrip spans={spans} end={end} />
                {limit !== undefined && <Area type="linear" dataKey="over" stroke="none" fill={BAD} fillOpacity={0.22} isAnimationActive={false} activeDot={false} />}
                {limit !== undefined && <ReferenceLine y={limit} stroke={BAD} strokeWidth={1} />}
                {at !== null && <ReferenceLine x={at} stroke={SERIES.limit} strokeWidth={1} />}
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
                {limit !== undefined && <LimitName value={limit} />}
                <EndLabels lines={lines} onSelect={onSelect} />
            </ComposedChart>
        </ResponsiveContainer>
    );
}
