import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatHz } from "../pi/pi-result";
import { ChartTip, GRID, SERIES, TICK } from "../suite/chart-parts";
import { logTicks, niceTicks } from "../suite/curves";
import type { ConverterLoop } from "../suite/summaries";

import { leaf, shareAt, sharesOf } from "./loop-model";

/** Lines the tooltip names, the largest shares first. */
const NAMED = 6;

/** How the loop's current moves between its capacitors over frequency; the selected one stands out. */
export function ShareChart({ loop, selected }: { loop: ConverterLoop; selected: string | null }) {
    const frequencies = useMemo(() => [...new Set(loop.capacitors.flatMap((item) => sharesOf(item).map((share) => share.f_hz)))].sort((a, b) => a - b), [loop]);
    const data = useMemo(() => frequencies.map((f) => ({ f, ...Object.fromEntries(loop.capacitors.map((item) => [item.component, shareAt(item, f)])) })), [frequencies, loop]);
    if (frequencies.length < 2) return null;
    const top = Math.max(100, ...loop.capacitors.flatMap((item) => sharesOf(item).map((share) => share.percent)));
    const color = (component: string) => (component === selected ? SERIES.board : SERIES.quiet);
    // The selected line last, over the others.
    const order = [...loop.capacitors].sort((a, b) => Number(a.component === selected) - Number(b.component === selected));
    const [low, high] = [frequencies[0], frequencies[frequencies.length - 1]];
    return (
        <div className="flex h-full min-h-0 flex-col">
            <h3 className="px-3 pt-2 text-xs font-medium">Share of the current{selected && <span className="font-normal text-muted-foreground">, <span className="font-mono text-primary">{leaf(selected)}</span></span>}</h3>
            <div className="min-h-0 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data} margin={{ top: 8, right: 24, bottom: 0, left: 0 }}>
                        <CartesianGrid {...GRID} />
                        <XAxis dataKey="f" type="number" scale="log" domain={[low, high]} ticks={logTicks(low, high)} tick={TICK} height={24} tickFormatter={formatHz} />
                        <YAxis domain={[0, top]} ticks={niceTicks(0, top, 4)} tick={TICK} width={44} tickFormatter={(value: number) => `${value}\u00a0%`} />
                        <Tooltip isAnimationActive={false} content={({ active, label }) => {
                            if (!active || label === undefined) return null;
                            const f = Number(label);
                            const rows = loop.capacitors.flatMap((item) => { const percent = shareAt(item, f); return percent === undefined ? [] : [{ item, percent }]; })
                                .sort((a, b) => b.percent - a.percent).slice(0, NAMED);
                            return <ChartTip title={formatHz(f)} rows={rows.map(({ item, percent }) => ({ key: item.component, name: leaf(item.component), color: color(item.component), value: `${percent.toFixed(1)} %` }))} />;
                        }} />
                        {order.map((item) => (
                            <Line key={item.component} type="linear" dataKey={item.component} stroke={color(item.component)} strokeOpacity={item.component === selected ? 1 : 0.55}
                                strokeWidth={item.component === selected ? 2.5 : 1.5} dot={false} isAnimationActive={false} />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
