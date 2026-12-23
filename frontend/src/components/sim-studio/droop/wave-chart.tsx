import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ChartTip, GRID, SERIES, TICK } from "../suite/chart-parts";
import { formatTime } from "../suite/quantities";

import { cut, timeTicks, valueAt, type TimeWindow, type Waveform } from "./droop-model";

const SYNC = "prism-sim-droop";

/** One quantity against time over a window. Dragging picks a narrower window; the crosshair is shared with the chart beside it. */
export function WaveChart({ wave, name, color, window, format, limits, showTime, onWindow }: {
    wave: Waveform;
    name: string;
    color: string;
    window: TimeWindow;
    format: (value: number) => string;
    limits?: { low: number; high: number } | null;
    showTime?: boolean;
    onWindow: (window: TimeWindow) => void;
}) {
    const data = useMemo(() => cut(wave, window), [wave, window]);
    const domain = useMemo<[number, number]>(() => {
        const values = [...data.map((p) => p.v), ...(limits ? [limits.low, limits.high] : [])];
        const [low, high] = [Math.min(...values), Math.max(...values)];
        const pad = (high - low || Math.abs(high) || 1) * 0.08;
        return [low - pad, high + pad];
    }, [data, limits]);
    const [drag, setDrag] = useState<{ a: number; b: number } | null>(null);
    const at = (state: { activeLabel?: string | number } | null) => {
        const t = Number(state?.activeLabel);
        return state?.activeLabel !== undefined && Number.isFinite(t) ? t : null;
    };
    const finish = () => {
        if (drag && Math.abs(drag.b - drag.a) > (window.to - window.from) / 100) onWindow({ from: Math.min(drag.a, drag.b), to: Math.max(drag.a, drag.b) });
        setDrag(null);
    };
    return (
        <div className="flex h-full min-h-0 select-none flex-col">
            <div className="px-3 pt-1.5 text-xs font-medium">{name}</div>
            <div className="min-h-0 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data} syncId={SYNC} syncMethod={(_, { activeLabel }) => nearest(data, Number(activeLabel))}
                        margin={{ top: 8, right: 24, bottom: 0, left: 12 }} className="cursor-crosshair"
                        onMouseDown={(state) => { const t = at(state); if (t !== null) setDrag({ a: t, b: t }); }}
                        onMouseMove={(state) => { const t = at(state); if (drag && t !== null) setDrag({ ...drag, b: t }); }}
                        onMouseUp={finish} onMouseLeave={() => setDrag(null)}>
                        <CartesianGrid {...GRID} />
                        <XAxis dataKey="t" type="number" domain={[window.from, window.to]} ticks={timeTicks(window)} allowDataOverflow
                            tick={showTime ? TICK : false} height={showTime ? 26 : 8} tickFormatter={formatTime} />
                        <YAxis domain={domain} allowDataOverflow tick={TICK} width={64} tickFormatter={format} />
                        <Tooltip isAnimationActive={false} content={({ active, label }) => {
                            const value = active && label !== undefined ? valueAt(wave, Number(label)) : null;
                            return value === null ? null : <ChartTip title={formatTime(Number(label))} rows={[{ key: "v", name, color, value: format(value) }]} />;
                        }} />
                        {limits && [["low", limits.low], ["high", limits.high]].map(([key, value]) => (
                            <ReferenceLine key={key} y={value as number} stroke={SERIES.limit} strokeWidth={1.5} strokeDasharray="5 4"
                                label={{ value: `Limit ${format(value as number)}`, position: key === "low" ? "insideBottomRight" : "insideTopRight", ...TICK }} />
                        ))}
                        <Line type="linear" dataKey="v" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} />
                        {drag && drag.a !== drag.b && <ReferenceArea x1={Math.min(drag.a, drag.b)} x2={Math.max(drag.a, drag.b)} fill="hsl(var(--primary))" fillOpacity={0.12} />}
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

/** The sample closest in time: the two charts' samples are not the same instants. */
function nearest(data: { t: number }[], t: number): number {
    let best = 0;
    for (let k = 1; k < data.length; k += 1) if (Math.abs(data[k].t - t) < Math.abs(data[best].t - t)) best = k;
    return best;
}
