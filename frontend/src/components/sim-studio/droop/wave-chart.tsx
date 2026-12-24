import { useMemo, useState } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ChartTip, GRID, SERIES, TICK } from "../suite/chart-parts";
import { niceTicks } from "../suite/curves";
import { CursorLines, type Cursors, type ReadLine } from "../suite/cursors";
import { BAD, LevelName, LimitName, Marks, PlotName, type Mark } from "../suite/plot";
import { formatTime } from "../suite/quantities";

import { cut, valueAt, voltageRange, type TimeWindow, type Waveform } from "./droop-model";

const SYNC = "prism-sim-droop";

/** The time under the pointer. */
const at = (state: { activeLabel?: string | number } | null) => {
    const t = Number(state?.activeLabel);
    return state?.activeLabel !== undefined && Number.isFinite(t) ? t : null;
};

/** One quantity against time over a window. Dragging picks a narrower window; the pointer and the cursors are shared with the chart beside it. */
export function WaveChart({ wave, line, name, window, tick, limits, limitText, marks, floor, cursors, lines, zero, edges, origin, strip, showTime, onWindow }: {
    wave: Waveform;
    /** How the wave is drawn and read. */
    line: ReadLine;
    name: string;
    window: TimeWindow;
    tick: (value: number) => string;
    limits?: { low: number; high: number } | null;
    limitText?: (value: number) => string;
    marks?: Mark[];
    /** A level the wave is held against that is not a limit, with its name. */
    floor?: { value: number; from: number; name: string } | null;
    cursors: Cursors;
    /** Every wave the cursors read, for the points on this one. */
    lines: ReadLine[];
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
    const shownFloor = !!floor && floor.from < window.to;
    const points = useMemo(() => cut(wave, window), [wave, window]);
    const { range: domain, limitsShown } = useMemo(() => voltageRange([...points.map((p) => p.v), ...(shownFloor ? [floor.value] : [])], limits ?? null, strip ? 0.6 : undefined), [floor, shownFloor, points, limits, strip]);
    const data = useMemo(() => points.map(({ t, v }) => ({
        t, v, ...(limits && limitsShown ? { under: [Math.min(v, limits.low), limits.low], over: [limits.high, Math.max(v, limits.high)] } : {}),
    })), [limits, limitsShown, points]);
    const times = niceTicks(window.from - origin, window.to - origin, 6);
    const [drag, setDrag] = useState<{ a: number; b: number } | null>(null);
    const finish = () => {
        if (drag && Math.abs(drag.b - drag.a) > (window.to - window.from) / 100) onWindow({ from: Math.min(drag.a, drag.b), to: Math.max(drag.a, drag.b) });
        setDrag(null);
    };
    // a strip has room for the levels its wave moves between
    const ticks = useMemo(() => {
        const levels = [Math.min(...points.map((p) => p.v)), Math.max(...points.map((p) => p.v))];
        return !strip ? niceTicks(domain[0], domain[1], 6) : levels[0] === levels[1] ? [levels[0]] : levels;
    }, [domain, points, strip]);
    return (
        <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} syncId={SYNC} syncMethod={(_, { activeLabel }) => nearest(data, Number(activeLabel))}
                margin={{ top: 8, right: 24, bottom: 0, left: 0 }} className="cursor-crosshair select-none"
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
                {edges.filter((edge) => edge > window.from && edge < window.to).map((edge) => <ReferenceLine key={edge} x={edge} stroke={SERIES.quiet} strokeWidth={1} strokeOpacity={0.7} />)}
                {zero && <ReferenceLine y={0} stroke={SERIES.quiet} strokeWidth={1} strokeOpacity={0.7} />}
                {shownFloor && <ReferenceLine segment={[{ x: Math.max(floor.from, window.from), y: floor.value }, { x: window.to, y: floor.value }]} stroke={SERIES.other} strokeWidth={1.5} strokeDasharray="5 4" />}
                <Line type="linear" dataKey="v" stroke={line.color} strokeWidth={2} dot={false} activeDot={{ r: 3 }} isAnimationActive={false} />
                <Tooltip isAnimationActive={false} cursor={{ stroke: SERIES.quiet, strokeOpacity: 0.5 }} content={({ active, label }) => {
                    const value = active && label !== undefined ? valueAt(wave, Number(label)) : null;
                    return value === null ? null : <ChartTip title={formatTime(Number(label) - origin, (window.to - window.from) / 500)} rows={[{ key: "v", name: line.name, color: line.color, value: line.format(value) }]} />;
                }} />
                {limits && limitsShown && limitText && <LimitName value={limits.low} text={`Limit ${limitText(limits.low)}`} side="below" />}
                {limits && limitsShown && limitText && <LimitName value={limits.high} text={`Limit ${limitText(limits.high)}`} side="above" />}
                {shownFloor && <LevelName value={floor.value} text={floor.name} />}
                {marks && <Marks marks={marks.filter((mark) => mark.x >= window.from && mark.x <= window.to)} />}
                <PlotName note={limits && !limitsShown && limitText ? `Limits ${limitText(limits.low)} and ${limitText(limits.high)}` : undefined}>{name}</PlotName>
                {drag && drag.a !== drag.b && <ReferenceArea x1={Math.min(drag.a, drag.b)} x2={Math.max(drag.a, drag.b)} fill="hsl(var(--primary))" fillOpacity={0.12} />}
                <CursorLines cursors={cursors} lines={lines.filter((item) => item.key === line.key)} snaps={marks?.map((mark) => mark.x)} />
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
