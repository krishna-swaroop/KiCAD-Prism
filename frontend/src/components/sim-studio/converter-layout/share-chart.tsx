import { useMemo } from "react";
// react-doctor-disable-next-line prefer-dynamic-import - the whole module is loaded with React.lazy (see ConverterLayoutView)
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatHz } from "../pi/pi-result";
import { ChartTip, GRID, SERIES, TICK } from "../suite/chart-parts";
import { logTicks, niceTicks, valueAlong } from "../suite/curves";
import { CursorLines } from "../suite/cursor-lines";
import { CursorReadout, useCursors, type ReadLine } from "../suite/cursors";
import { EndNames, NAMES, PlotName } from "../suite/plot";
import type { ConverterLoop } from "../suite/summaries";

import { leaf, shareAt, sharesOf } from "./loop-model";

/** Lines named in the plot, the selected one and the largest shares. */
const NAMED = 7;

const most = (values: (number | null)[]) => Math.max(...values.map((value) => value ?? 0));
const percent = (value: number) => `${Math.round(value)} %`;

/** How the loop's current moves between its capacitors over frequency; the selected one stands out. */
export function ShareChart({ loop, selected, onSelect }: { loop: ConverterLoop; selected: string | null; onSelect: (component: string) => void }) {
    const cursors = useCursors();
    const frequencies = useMemo(() => [...new Set(loop.capacitors.flatMap((item) => sharesOf(item).map((share) => share.f_hz)))].sort((a, b) => a - b), [loop]);
    // Keys of our own: a capacitor's name may hold a dot, which the chart takes for a path.
    const lines = useMemo(() => loop.capacitors.map((item, k) => ({ key: `c${k}`, component: item.component, values: frequencies.map((f) => shareAt(item, f) ?? null) })), [frequencies, loop]);
    const data = useMemo(() => frequencies.map((f, n) => ({ f, ...Object.fromEntries(lines.map((line) => [line.key, line.values[n]])) })), [frequencies, lines]);
    if (frequencies.length < 2) return null;
    const top = Math.max(100, ...lines.flatMap((line) => line.values.map((value) => value ?? 0)));
    const color = (component: string) => (component === selected ? SERIES.board : SERIES.quiet);
    // The selected line last, over the others.
    const order = [...lines].sort((a, b) => Number(a.component === selected) - Number(b.component === selected));
    const named = [...lines].sort((a, b) => Number(b.component === selected) - Number(a.component === selected) || most(b.values) - most(a.values)).slice(0, NAMED);
    const [low, high] = [frequencies[0], frequencies[frequencies.length - 1]];
    const logs = frequencies.map(Math.log);
    const read = named.map((line): ReadLine => ({ key: line.key, name: leaf(line.component), color: color(line.component), at: (f) => valueAlong(logs, line.values, Math.log(f)), format: percent }));
    return (
        <div className="flex h-full min-h-0 flex-col">
            <div className="min-h-0 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data} margin={{ top: 12, right: NAMES, bottom: 0, left: 0 }} className="cursor-crosshair">
                        <CartesianGrid {...GRID} vertical={false} />
                        <XAxis dataKey="f" type="number" scale="log" domain={[low, high]} ticks={logTicks(low, high)} tick={TICK} height={24} tickLine={false} axisLine={GRID} tickFormatter={formatHz} />
                        <YAxis domain={[0, top]} ticks={niceTicks(0, top, 4)} tick={TICK} width={52} tickLine={false} axisLine={false} tickFormatter={(value: number) => `${value}\u00a0%`} />
                        <Tooltip isAnimationActive={false} cursor={{ stroke: SERIES.quiet, strokeOpacity: 0.5 }} content={({ active, label }) => (!active || label === undefined ? null
                            : <ChartTip title={formatHz(Number(label))} rows={read.flatMap((line) => { const value = line.at(Number(label)); return value === null || value === undefined ? [] : [{ key: line.key, name: line.name, color: line.color, value: percent(value), size: value }]; }).sort((a, b) => b.size - a.size)} />)} />
                        {order.map((line) => (
                            <Line key={line.key} type="linear" dataKey={line.key} stroke={color(line.component)} strokeOpacity={line.component === selected ? 1 : 0.5}
                                strokeWidth={line.component === selected ? 2 : 1} dot={false} activeDot={line.component === selected ? { r: 3 } : false} isAnimationActive={false} />
                        ))}
                        <PlotName>Share of the loop's current</PlotName>
                        <EndNames lines={named.map((line) => ({ key: line.key, name: leaf(line.component), value: line.values[line.values.length - 1], color: color(line.component), strong: line.component === selected, onPick: () => onSelect(line.component) }))} />
                        <CursorLines cursors={cursors} lines={read} />
                    </LineChart>
                </ResponsiveContainer>
            </div>
            <CursorReadout cursors={cursors} name="Frequency" format={formatHz} apart={(a, b) => formatHz(Math.abs(b - a))} lines={read} range={{ low, high, log: true }} />
        </div>
    );
}
