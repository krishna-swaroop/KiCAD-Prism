import type { Efficiency, EfficiencyCurve } from "../types";

/** A switching converter's efficiency: one fraction, or curves of it against output current, one per input voltage. */

const isFraction = (value: number) => value > 0 && value <= 1;
const rises = (values: number[]) => values[0] > 0 && values.every((value, k) => k === 0 || value > values[k - 1]);

/** Why `efficiency` cannot be stored, if it cannot. */
export function efficiencyProblem(efficiency: Efficiency): string | null {
    if (typeof efficiency === "number") return isFraction(efficiency) ? null : "Efficiency is a fraction between 0 and 1.";
    if (!efficiency.length || !rises(efficiency.map((curve) => curve.input_v))) return "Efficiency curves come by rising input voltage, one for each.";
    for (const { points } of efficiency) {
        if (points.length < 2 || !rises(points.map((point) => point.output_a))) return "An efficiency curve has at least two points, by rising current.";
        if (!points.every((point) => isFraction(point.efficiency))) return "Efficiency is a fraction between 0 and 1.";
    }
    return null;
}

const percent = (value: number) => String(+(value * 100).toPrecision(3));

/** "90 %", or "74–95 %" over its curves. */
export function efficiencyText(efficiency: Efficiency | undefined): string {
    if (efficiency === undefined) return "—";
    if (typeof efficiency === "number") return `${percent(efficiency)} %`;
    const values = efficiency.flatMap((curve) => curve.points.map((point) => point.efficiency));
    const [low, high] = [percent(Math.min(...values)), percent(Math.max(...values))];
    return low === high ? `${low} %` : `${low}–${high} %`;
}

/** `curves` with one added, or put in the place of the one at `at` volts; none left is no efficiency. */
export function withCurve(curves: EfficiencyCurve[], at: number | null, curve: EfficiencyCurve | null): EfficiencyCurve[] | undefined {
    const next = [...curves.filter((item) => item.input_v !== at), ...(curve ? [curve] : [])].sort((a, b) => a.input_v - b.input_v);
    return next.length ? next : undefined;
}

/** Efficiency at `amps` between a curve's points as the engine takes it: the loss runs straight between them, not the efficiency. */
export function efficiencyAt({ points }: EfficiencyCurve, amps: number): number {
    const loss = (k: number) => points[k].output_a * (1 / points[k].efficiency - 1);
    const next = Math.min(Math.max(points.findIndex((point) => point.output_a >= amps), 1), points.length - 1);
    const [a, b] = [points[next - 1], points[next]];
    const lost = loss(next - 1) + ((amps - a.output_a) / (b.output_a - a.output_a)) * (loss(next) - loss(next - 1));
    return amps / (amps + lost);
}

/** Rows of two numbers from a table pasted as text; null unless every line with a number has two. */
export function pastedRows(text: string): [number, number][] | null {
    const lines = text.split(/\r?\n/).map((line) => line.match(/[-+]?\d*\.?\d+(?:e[-+]?\d+)?/gi)?.map(Number) ?? []).filter((line) => line.length);
    return lines.length > 1 && lines.every((line) => line.length >= 2) ? lines.map(([a, b]) => [a, b]) : null;
}
