import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatSpan, spanTicks } from "../dc-drop/phases-model";
import { ChartLegend, ChartTip, GRID, SERIES, TICK } from "../suite/chart-parts";
import { niceTicks } from "../suite/curves";
import { celsius } from "../suite/quantities";

import type { Timeline } from "./thermal-model";

const LOOK: Record<Timeline["lines"][number]["key"], { color: string; dash?: string }> = {
    junction: { color: SERIES.board },
    case: { color: SERIES.other },
    board: { color: SERIES.other, dash: "5 3" },
    hottest: { color: SERIES.quiet, dash: "2 3" },
};
/** More bands than this are only stripes. */
const NAMED = 8;
const DRAWN = 60;

/** A phase's name at the top of its band, when the band has room for it. */
function BandName({ name, viewBox }: { name: string; viewBox?: { x: number; y: number; width: number } }) {
    if (!viewBox || viewBox.width < name.length * TICK.fontSize * 0.6) return null;
    return <text x={viewBox.x + viewBox.width / 2} y={viewBox.y + 13} textAnchor="middle" {...TICK}>{name}</text>;
}

/** Temperatures through the phases, against the part's limits. `at` marks the time the board shows. */
export function TimeChart({ timeline, limits, spans, at }: {
    timeline: Timeline;
    limits: { name: string; value: number }[];
    spans: { id: string; from: number; to: number }[];
    at: number | null;
}) {
    const { t, lines } = timeline;
    const data = useMemo(() => t.map((time, k) => ({ t: time, ...Object.fromEntries(lines.map((line) => [line.key, line.values[k]])) })), [lines, t]);
    const [low, high] = useMemo(() => {
        const values = [...lines.flatMap((line) => line.values), ...limits.map((item) => item.value)];
        const [a, b] = values.reduce(([x, y], v) => [Math.min(x, v), Math.max(y, v)], [Infinity, -Infinity]);
        const pad = Math.max(1, (b - a) * 0.06);
        return [a - pad, b + pad];
    }, [limits, lines]);
    const end = t[t.length - 1] ?? 1;
    return (
        <div className="flex h-full min-h-0 flex-col">
            <ChartLegend items={lines.map((line) => ({ key: line.key, name: line.name, ...LOOK[line.key] }))} />
            <div className="min-h-0 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data} margin={{ top: 16, right: 24, bottom: 0, left: 4 }}>
                        <CartesianGrid {...GRID} />
                        {spans.length <= DRAWN && spans.map((span, k) => (
                            <ReferenceArea key={span.from} x1={span.from} x2={Math.min(span.to, end)} fill="hsl(var(--muted-foreground))" fillOpacity={k % 2 ? 0.08 : 0} ifOverflow="hidden"
                                label={spans.length <= NAMED ? <BandName name={span.id} /> : undefined} />
                        ))}
                        <XAxis dataKey="t" type="number" domain={[0, end]} ticks={spanTicks(end)} tick={TICK} height={26} tickFormatter={formatSpan} />
                        <YAxis domain={[low, high]} ticks={niceTicks(low, high, 5)} allowDataOverflow tick={TICK} width={56} tickFormatter={(value: number) => `${value} °C`} />
                        <Tooltip isAnimationActive={false} content={({ active, label, payload }) => (active && payload?.length ? (
                            <ChartTip title={formatSpan(Number(label))} rows={lines.map((line) => ({
                                key: line.key, name: line.name, ...LOOK[line.key], value: celsius(payload.find((item) => item.dataKey === line.key)?.value as number | undefined),
                            }))} />
                        ) : null)} />
                        {limits.map((limit) => (
                            <ReferenceLine key={limit.name} y={limit.value} stroke={SERIES.limit} strokeWidth={1.5} strokeDasharray="5 4"
                                label={{ value: `${limit.name} limit ${limit.value} °C`, position: "insideBottomRight", ...TICK }} />
                        ))}
                        {at !== null && <ReferenceLine x={at} stroke={SERIES.quiet} strokeWidth={1} />}
                        {lines.map((line) => (
                            <Line key={line.key} type="linear" dataKey={line.key} stroke={LOOK[line.key].color} strokeDasharray={LOOK[line.key].dash} strokeWidth={2} dot={false} isAnimationActive={false} />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
