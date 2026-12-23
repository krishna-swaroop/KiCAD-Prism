import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatHz, formatOhm, targetCurve, type Curve } from "../pi/pi-result";
import type { ImpedanceTarget } from "../types";

import { ChartLegend, ChartTip, GRID, SERIES, TICK, type LegendItem } from "./chart-parts";
import { logTicks, resample } from "./curves";

export interface ImpedanceSeries extends LegendItem { curve: Curve }

export interface Pin { hz: number; ohm: number; tone: "fail" | "warn" | "plain"; label: string }

const PIN: Record<Pin["tone"], string> = { fail: "hsl(var(--destructive))", warn: "hsl(var(--warning))", plain: SERIES.limit };

/** Impedance against frequency, both logarithmic: any number of curves, the target, and pins on what was found. */
export function ImpedanceChart({ series, target, pins = [], frequency, onFrequency }: {
    series: ImpedanceSeries[];
    target: ImpedanceTarget | null;
    pins?: Pin[];
    frequency: number | null;
    onFrequency: (hz: number) => void;
}) {
    const { rows, legend, xTicks, yTicks, yDomain } = useMemo(() => {
        const f = series[0]?.curve.f ?? [];
        const columns = series.map((item) => resample(item.curve, f));
        const limit = target ? targetCurve(target, f) : [];
        const rows = f.map((hz, k) => ({
            hz, target: limit[k] ?? null, ...Object.fromEntries(series.map((item, n) => [item.key, columns[n][k]])),
        }));
        const values = [...columns.flat(), ...limit].filter((v): v is number => v !== null && v !== undefined && v > 0);
        const low = values.reduce((a, b) => Math.min(a, b), Infinity) * 0.8;
        const high = values.reduce((a, b) => Math.max(a, b), 0) * 1.25;
        const legend: LegendItem[] = [...series, ...(target ? [{ key: "target", name: "Target", color: SERIES.limit, dash: "5 4" }] : [])];
        return { rows, legend, xTicks: logTicks(f[0], f[f.length - 1]), yTicks: logTicks(low, high), yDomain: [low, high] };
    }, [series, target]);
    if (!rows.length) return <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No curve</div>;
    return (
        <div className="flex h-full min-h-0 flex-col">
            {legend.length > 1 && <ChartLegend items={legend} />}
            <div className="min-h-0 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={rows} margin={{ top: 14, right: 24, bottom: 4, left: 12 }} className="cursor-crosshair"
                        onClick={(state) => {
                            const hz = Number(state?.activeLabel);
                            if (Number.isFinite(hz) && hz > 0) onFrequency(hz);
                        }}>
                        <CartesianGrid {...GRID} />
                        <XAxis dataKey="hz" type="number" scale="log" domain={["dataMin", "dataMax"]} ticks={xTicks} tick={TICK} tickFormatter={formatHz} />
                        <YAxis scale="log" domain={yDomain} ticks={yTicks} allowDataOverflow tick={TICK} width={64} tickFormatter={formatOhm} />
                        <Tooltip isAnimationActive={false} content={({ active, payload, label }) => (active && payload?.length ? (
                            <ChartTip title={formatHz(Number(label))} rows={legend.flatMap((item) => {
                                const value = (payload[0].payload as Record<string, number | null>)[item.key];
                                return value === null || value === undefined ? [] : [{ ...item, value: formatOhm(value) }];
                            })} />
                        ) : null)} />
                        {series.map((item) => (
                            <Line key={item.key} type="linear" dataKey={item.key} name={item.name} stroke={item.color} strokeWidth={2}
                                strokeDasharray={item.dash} dot={false} isAnimationActive={false} />
                        ))}
                        {target && <Line type="linear" dataKey="target" name="Target" stroke={SERIES.limit} strokeWidth={1.5} strokeDasharray="5 4" dot={false} isAnimationActive={false} />}
                        {frequency !== null && (
                            <ReferenceLine x={frequency} stroke={SERIES.quiet} label={{ value: formatHz(frequency), position: "insideTopRight", ...TICK }} />
                        )}
                        {pins.map((pin) => (
                            <ReferenceDot key={`${pin.label}:${pin.hz}`} x={pin.hz} y={pin.ohm} r={5} stroke="hsl(var(--background))" strokeWidth={2}
                                fill={PIN[pin.tone]} aria-label={pin.label} onClick={() => onFrequency(pin.hz)} />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
