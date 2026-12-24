import { useMemo, useState } from "react";
// react-doctor-disable-next-line prefer-dynamic-import - the whole module is loaded with React.lazy (see DroopView)
import { Area, CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ChartTip, GRID, SERIES, TICK } from "../suite/chart-parts";
import { niceTicks } from "../suite/curves";
import { CursorLines } from "../suite/cursor-lines";
import type { Cursors, ReadLine } from "../suite/cursors";
import { BAD, EndNames, LimitName, Marks, PlotName, type Mark } from "../suite/plot";
import { formatTime } from "../suite/quantities";

import { cut, valueAt, voltageRange, type TimeWindow, type Waveform } from "./droop-model";

const SYNC = "prism-sim-droop";

/** The time under the pointer. */
const at = (state: { activeLabel?: string | number } | null) => {
    const t = Number(state?.activeLabel);
    return state?.activeLabel !== undefined && Number.isFinite(t) ? t : null;
};

/** Waves of one quantity against time over a window: the first is the one marked and judged. Dragging picks a narrower window; the pointer and the cursors are shared with the chart beside it. */
export function WaveChart({ waves, name, window, tick, limits, limitText, marks, cursors, right = 24, zero, edges, origin, strip, showTime, onWindow }: {
    /** Each wave with how it is drawn and read. */
    waves: { wave: Waveform; line: ReadLine }[];
    name: string;
    window: TimeWindow;
    tick: (value: number) => string;
    limits?: { low: number; high: number } | null;
    limitText?: (value: number) => string;
    marks?: Mark[];
    cursors: Cursors;
    /** Room at the right, for the waves' names where there are more than one. */
    right?: number;
    /** A line at zero: where the wave starts from. */
    zero?: boolean;
    /** When the loads change. */
    edges: number[];
    /** The one the times shown count from. */
    origin: number;
    /** A low plot under another: fewer ticks, and room for its name above the wave. */
    strip?: boolean;
    showTime?: boolean;
    onWindow: (window: TimeWindow) => void;
}) {
    const points = useMemo(() => {
        const [first, ...rest] = waves.map(({ wave }) => cut(wave, window));
        const known = new Set(first.map((p) => p.t));
        // every wave has a value at each instant one of them has a sample
        const more = rest.flatMap((samples) => samples.flatMap(({ t }) => (known.has(t) ? [] : [{ t, v: valueAt(waves[0].wave, t) ?? first[0].v }])));
        return [...first, ...more].sort((a, b) => a.t - b.t).map(({ t, v }) => ({ t, values: [v, ...waves.slice(1).map(({ wave }) => valueAt(wave, t))] }));
    }, [waves, window]);
    const values = useMemo(() => points.flatMap((p) => p.values.flatMap((v) => (v === null ? [] : [v]))), [points]);
    const { range: domain, limitsShown } = useMemo(() => voltageRange(values, limits ?? null, strip ? 0.6 : undefined), [values, limits, strip]);
    const data = useMemo(() => points.map(({ t, values: [v, ...rest] }) => ({
        t, values: [v, ...rest], ...(limits && limitsShown ? { under: [Math.min(v!, limits.low), limits.low], over: [limits.high, Math.max(v!, limits.high)] } : {}),
    })), [limits, limitsShown, points]);
    const times = niceTicks(window.from - origin, window.to - origin, 6);
    const [drag, setDrag] = useState<{ a: number; b: number } | null>(null);
    const finish = () => {
        if (drag && Math.abs(drag.b - drag.a) > (window.to - window.from) / 100) onWindow({ from: Math.min(drag.a, drag.b), to: Math.max(drag.a, drag.b) });
        setDrag(null);
    };
    // a strip with one wave has room for the levels it moves between
    const ticks = useMemo(() => {
        const own = points.map((p) => p.values[0]!);
        const levels = [Math.min(...own), Math.max(...own)];
        return waves.length > 1 ? niceTicks(domain[0], domain[1], 3) : !strip ? niceTicks(domain[0], domain[1], 6) : levels[0] === levels[1] ? [levels[0]] : levels;
    }, [domain, points, strip, waves.length]);
    return (
        <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} syncId={SYNC} syncMethod={(_, { activeLabel }) => nearest(data, Number(activeLabel))}
                margin={{ top: 8, right, bottom: 0, left: 0 }} className="cursor-crosshair select-none"
                onMouseDown={(state) => { const t = at(state); if (t !== null) setDrag({ a: t, b: t }); }}
                onMouseMove={(state) => { const t = at(state); if (drag && t !== null) setDrag({ ...drag, b: t }); }}
                onMouseUp={finish} onMouseLeave={() => setDrag(null)}>
                <CartesianGrid {...GRID} vertical={false} />
                <XAxis dataKey="t" type="number" domain={[window.from, window.to]} ticks={times.map((t) => t + origin)} allowDataOverflow
                    tick={showTime ? TICK : false} height={showTime ? 24 : 6} tickLine={false} axisLine={showTime ? GRID : false} tickFormatter={(t) => formatTime(t - origin, times[1] - times[0])} />
                <YAxis domain={domain} ticks={ticks} allowDataOverflow tick={TICK} width={60} tickLine={false} axisLine={false} tickFormatter={tick} />
                {limits && limitsShown && [["under", limits.low], ["over", limits.high]].map(([key, value]) => (
                    <Area key={key} type="linear" dataKey={key as string} baseValue={value as number} stroke="none" fill={BAD} fillOpacity={0.22} isAnimationActive={false} activeDot={false} />
                ))}
                {limits && limitsShown && [limits.low, limits.high].map((value) => <ReferenceLine key={value} y={value} stroke={BAD} strokeWidth={1} />)}
                {edges.map((edge) => edge > window.from && edge < window.to && <ReferenceLine key={edge} x={edge} stroke={SERIES.quiet} strokeWidth={1} strokeOpacity={0.7} />)}
                {zero && <ReferenceLine y={0} stroke={SERIES.quiet} strokeWidth={1} strokeOpacity={0.7} />}
                {waves.map(({ line }, k) => <Line key={line.key} type="linear" dataKey={(row: { values: (number | null)[] }) => row.values[k]} stroke={line.color} strokeWidth={2} dot={false} activeDot={{ r: 3 }} isAnimationActive={false} />).reverse()}
                <Tooltip isAnimationActive={false} cursor={{ stroke: SERIES.quiet, strokeOpacity: 0.5 }} content={({ active, label }) => {
                    const rows = active && label !== undefined ? waves.flatMap(({ wave, line }) => {
                        const value = valueAt(wave, Number(label));
                        return value === null ? [] : [{ key: line.key, name: line.name, color: line.color, value: line.format(value) }];
                    }) : [];
                    return rows.length ? <ChartTip title={formatTime(Number(label) - origin, (window.to - window.from) / 500)} rows={rows} /> : null;
                }} />
                {limits && limitsShown && limitText && <LimitName value={limits.low} text={`Limit ${limitText(limits.low)}`} side="below" />}
                {limits && limitsShown && limitText && <LimitName value={limits.high} text={`Limit ${limitText(limits.high)}`} side="above" />}
                {marks && <Marks marks={marks.filter((mark) => mark.x >= window.from && mark.x <= window.to)} />}
                {waves.length > 1 && <EndNames lines={waves.map(({ line }, k) => ({ key: line.key, name: line.name, value: points[points.length - 1]?.values[k], color: line.color, strong: k === 0 }))} />}
                <PlotName note={limits && !limitsShown && limitText ? `Limits ${limitText(limits.low)} and ${limitText(limits.high)}` : undefined}>{name}</PlotName>
                {drag && drag.a !== drag.b && <ReferenceArea x1={Math.min(drag.a, drag.b)} x2={Math.max(drag.a, drag.b)} fill="hsl(var(--primary))" fillOpacity={0.12} />}
                <CursorLines cursors={cursors} lines={waves.map(({ line }) => line)} snaps={marks?.map((mark) => mark.x)} />
            </ComposedChart>
        </ResponsiveContainer>
    );
}

/** The sample closest in time: the two charts' samples are not the same instants. */
function nearest(data: { t: number }[], t: number): number {
    let best = 0;
    for (let k = 1; k < data.length; k += 1) if (Math.abs(data[k].t - t) < Math.abs(data[best].t - t)) best = k;
    return best;
}
