import { useMemo } from "react";
// react-doctor-disable-next-line prefer-dynamic-import - the whole module is loaded with React.lazy (see ImpedanceView and DecouplingView)
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatDb, formatHz, formatOhm, targetAt, targetCurve, type Curve } from "../pi/pi-result";
import type { ImpedanceTarget } from "../types";

import { ChartTip, GRID, SERIES, TICK } from "./chart-parts";
import { logTicks, resample } from "./curves";
import { CursorLines } from "./cursor-lines";
import { CursorReadout, useCursors, type Cursors, type ReadLine } from "./cursors";
import { BAD, EndNames, LimitName, Marks, NAMES, type Mark } from "./plot";

export interface ImpedanceSeries { key: string; name: string; color: string; dash?: string; curve: Curve }

/** A place on the first curve that is worth a word: a peak, or where it is nearest its target. */
export interface Pin { hz: number; ohm: number; bad?: boolean }

const NONE: Pin[] = [];
const ratio = (a: number, b: number) => formatDb(20 * Math.log10(b / a));

/** Impedance against frequency, both logarithmic. The first curve is what the chart is about: where it is over the target is shaded, and its peaks are named. */
export function ImpedanceChart({ series, target, judgedFrom = 0, pins = NONE, frequency, onFrequency }: {
    series: ImpedanceSeries[];
    target: ImpedanceTarget | null;
    /** Below this frequency nothing is judged, so nothing there is shaded. */
    judgedFrom?: number;
    pins?: Pin[];
    frequency: number | null;
    onFrequency: (hz: number | null) => void;
}) {
    const pair = useCursors();
    // Cursor A is the frequency the whole tab is at.
    const cursors: Cursors = { a: frequency, b: pair.b, set: (which, hz) => (which === "a" ? onFrequency(hz) : pair.set("b", hz)) };
    const { rows, xTicks, yTicks, yDomain } = useMemo(() => {
        const f = series[0]?.curve.f ?? [];
        const columns = series.map((item) => resample(item.curve, f));
        const limit = target ? targetCurve(target, f) : [];
        const rows = f.map((hz, k) => {
            const [max, z] = [limit[k] ?? null, columns[0][k]];
            return {
                hz, target: max, over: max !== null && z !== null && hz >= judgedFrom ? [max, Math.max(max, z)] : null,
                ...Object.fromEntries(series.map((item, n) => [item.key, columns[n][k]])),
            };
        });
        const values = [...columns.flat(), ...limit].filter((v): v is number => v !== null && v !== undefined && v > 0);
        const low = values.reduce((a, b) => Math.min(a, b), Infinity) * 0.7;
        const high = values.reduce((a, b) => Math.max(a, b), 0) * 1.6;
        return { rows, xTicks: logTicks(f[0], f[f.length - 1]), yTicks: logTicks(low, high), yDomain: [low, high] };
    }, [series, target, judgedFrom]);
    if (!rows.length) return <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No curve</div>;
    const [first, last] = [rows[0], rows[rows.length - 1]] as unknown as Record<string, number | null>[];
    const marks = pins.map((pin): Mark => ({
        key: `${pin.hz}`, x: pin.hz, y: pin.ohm, name: formatHz(pin.hz), value: formatOhm(pin.ohm), tone: pin.bad ? "bad" : "plain", onPick: () => onFrequency(pin.hz),
    }));
    const read: ReadLine[] = [
        ...series.map(({ key, name, color, dash, curve }): ReadLine => ({ key, name, color, dash, at: (hz) => resample(curve, [hz])[0], format: formatOhm, change: ratio })),
        ...(target ? [{ key: "target", name: "Target", color: BAD, at: (hz: number) => targetAt(target, hz), format: formatOhm, change: ratio }] : []),
    ];
    return (
        <div className="flex h-full min-h-0 flex-col"><div className="min-h-0 flex-1"><ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={rows} margin={{ top: 14, right: series.length > 1 ? NAMES : 24, bottom: 0, left: 0 }} className="cursor-crosshair">
                <CartesianGrid {...GRID} vertical={false} />
                <XAxis dataKey="hz" type="number" scale="log" domain={["dataMin", "dataMax"]} ticks={xTicks} tick={TICK} height={24} tickLine={false} axisLine={GRID} tickFormatter={formatHz} />
                <YAxis scale="log" domain={yDomain} ticks={yTicks} allowDataOverflow tick={TICK} width={60} tickLine={false} axisLine={false} tickFormatter={formatOhm} />
                {target && <Area type="linear" dataKey="over" stroke="none" fill={BAD} fillOpacity={0.22} isAnimationActive={false} activeDot={false} />}
                {target && <Line type="linear" dataKey="target" stroke={BAD} strokeWidth={1} dot={false} activeDot={false} isAnimationActive={false} />}
                {[...series].reverse().map((item) => (
                    <Line key={item.key} type="linear" dataKey={item.key} stroke={item.color} strokeWidth={item === series[0] ? 2 : 1.5}
                        strokeDasharray={item.dash} dot={false} activeDot={item === series[0] ? { r: 3 } : false} isAnimationActive={false} />
                ))}
                <Tooltip isAnimationActive={false} cursor={{ stroke: SERIES.quiet, strokeOpacity: 0.5 }} content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as Record<string, number | null>;
                    const items = [...series, ...(target ? [{ key: "target", name: "Target", color: BAD, dash: undefined }] : [])];
                    return <ChartTip title={formatHz(Number(label))} rows={items.flatMap(({ key, name, color, dash }) => {
                        const value = row[key];
                        return value === null || value === undefined ? [] : [{ key, name, color, dash, value: formatOhm(value) }];
                    })} />;
                }} />
                {target && first.target !== null && <LimitName value={first.target} text={`Target ${formatOhm(first.target)}`} end="left" side={(first[series[0].key] ?? 0) > first.target ? "below" : "above"} />}
                <Marks marks={marks} />
                {series.length > 1 && <EndNames lines={series.map((item, k) => ({ key: item.key, name: item.name, value: last[item.key], color: item.color, strong: k === 0 }))} />}
                <CursorLines cursors={cursors} lines={read} snaps={pins.map((pin) => pin.hz)} />
            </ComposedChart>
        </ResponsiveContainer></div>
        <CursorReadout cursors={cursors} name="Frequency" format={formatHz} apart={(a, b) => formatHz(Math.abs(b - a))} lines={read} range={{ low: rows[0].hz, high: rows[rows.length - 1].hz, log: true }} /></div>
    );
}
