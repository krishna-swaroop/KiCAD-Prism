// react-doctor-disable-next-line prefer-dynamic-import - the whole module is loaded with React.lazy (see efficiency-fields)
import { Line, LineChart, ResponsiveContainer, XAxis, YAxis } from "recharts";

import { SERIES, TICK } from "../suite/chart-parts";
import { logTicks, niceTicks } from "../suite/curves";
import { EndNames } from "../suite/plot";
import type { EfficiencyCurve } from "../types";

import { efficiencyAt } from "./efficiency";

const COLORS = [SERIES.board, SERIES.other, SERIES.quiet];
const STEPS = 60;

/** The curves over the current, as a datasheet draws them. */
export function EfficiencyPlot({ curves }: { curves: EfficiencyCurve[] }) {
    const amps = curves.flatMap((curve) => curve.points.map((point) => point.output_a));
    const [low, high] = [Math.min(...amps), Math.max(...amps)];
    const rows = Array.from({ length: STEPS + 1 }, (_, k) => {
        const at = low * (high / low) ** (k / STEPS);
        return { at, ...Object.fromEntries(curves.map((curve, n) => {
            const inside = at >= curve.points[0].output_a * 0.999 && at <= curve.points[curve.points.length - 1].output_a * 1.001;
            return [`c${n}`, inside ? 100 * efficiencyAt(curve, at) : null];
        })) };
    });
    const values = curves.flatMap((curve) => curve.points.map((point) => 100 * point.efficiency));
    const floor = 10 * Math.floor(Math.min(...values, 99) / 10);
    const ticks = niceTicks(floor, 100, 4);
    const names = curves.map((curve, n) => ({ key: String(n), name: `${curve.input_v} V`, value: 100 * curve.points[curve.points.length - 1].efficiency, color: COLORS[n % COLORS.length] }));
    return (
        <div className="h-32" role="img" aria-label={`Efficiency against output current from ${curves.map((curve) => `${curve.input_v} V`).join(", ")}`}>
            <ResponsiveContainer>
                <LineChart data={rows} margin={{ top: 8, right: 52, bottom: 0, left: 0 }}>
                    <XAxis dataKey="at" type="number" scale="log" domain={[low, high]} ticks={logTicks(low, high)} tick={TICK} tickLine={false} tickFormatter={(value: number) => `${value}\u00a0A`} />
                    <YAxis domain={[floor, 100]} ticks={ticks} tick={TICK} tickLine={false} axisLine={false} width={40} tickFormatter={(value: number) => `${value}\u00a0%`} />
                    {curves.map((curve, n) => <Line key={curve.input_v} dataKey={`c${n}`} stroke={COLORS[n % COLORS.length]} strokeWidth={2} dot={false} isAnimationActive={false} />)}
                    <EndNames lines={names} />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}
