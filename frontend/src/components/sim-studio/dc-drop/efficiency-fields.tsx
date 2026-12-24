import { useState } from "react";
import { Plus } from "lucide-react";
import { Line, LineChart, ResponsiveContainer, XAxis, YAxis } from "recharts";

import { Button } from "@/components/ui/button";

import { SERIES, TICK } from "../suite/chart-parts";
import { logTicks, niceTicks } from "../suite/curves";
import { EndNames } from "../suite/plot";
import type { Efficiency, EfficiencyCurve } from "../types";

import { efficiencyAt, efficiencyText, withCurve } from "./efficiency";
import { useFacts } from "./fact-context";
import { FACT_LIST, FactItem, FactNumber, NumberInput, Row, SourceTag, useShared } from "./fact-fields";
import { PointsEditor } from "./points-editor";
import { withFact } from "./tree-facts";

const COLUMNS: Parameters<typeof PointsEditor>[0]["columns"] = [{ label: "Output current", unit: "A" }, { label: "Efficiency", unit: "%", scale: 100 }];
const isCurve = (points: [number, number][]) => points.every(([amps, share], k) => amps > 0 && share <= 1 && (k === 0 || amps > points[k - 1][0]));

/** A switching converter's efficiency: one number, or curves against output current at one or more input voltages. */
export function EfficiencyFields({ factKey, inputV }: { factKey: string; inputV: number }) {
    const { canEdit, onSetup, missing } = useFacts();
    const efficiency = useShared([factKey]).value as Efficiency | undefined;
    const curves = Array.isArray(efficiency) ? efficiency : [];
    const [adding, setAdding] = useState(false);
    // Another curve is of the same document, so it keeps the source; the first replaces a number that had its own.
    const save = (next: EfficiencyCurve[] | undefined) => onSetup((setup) => withFact(setup, factKey, next, curves.length ? setup.provenance?.[factKey] : undefined));
    const editor = (curve: EfficiencyCurve | null) => (
        <CurveEditor key={JSON.stringify(curve)} curve={curve} inputV={inputV} taken={curves.map((item) => item.input_v).filter((volts) => volts !== curve?.input_v)}
            onSave={(next) => { save(withCurve(curves, curve?.input_v ?? null, next)); setAdding(false); }} onCancel={() => setAdding(false)} />
    );
    return (
        <>
            {curves.length ? (
                <Row label="Efficiency" facts={[factKey]} missing={missing.has(factKey)} aside={<SourceTag keys={[factKey]} />}>
                    <span className="px-2 text-xs tabular-nums">{efficiencyText(curves)}</span>
                </Row>
            ) : <FactNumber label="Efficiency" keys={[factKey]} unit="%" scale={100} min={1} max={100} />}
            {curves.length > 0 && (
                <>
                    <EfficiencyPlot curves={curves} />
                    <ul className={FACT_LIST}>
                        {curves.map((curve) => (
                            <FactItem key={curve.input_v} name={`From ${curve.input_v} V`} detail={`${curve.points.length} points`} summary={`to ${curve.points[curve.points.length - 1].output_a} A`}>
                                {editor(curve)}
                            </FactItem>
                        ))}
                    </ul>
                </>
            )}
            {adding ? <div className="rounded-md border p-2">{editor(null)}</div> : canEdit && (
                <Button variant="ghost" size="xs" className="-ml-2" onClick={() => setAdding(true)}><Plus aria-hidden /> Add efficiency curve</Button>
            )}
        </>
    );
}

function CurveEditor({ curve, inputV, taken, onSave, onCancel }: {
    curve: EfficiencyCurve | null;
    inputV: number;
    /** Input voltages that have a curve. */
    taken: number[];
    onSave: (curve: EfficiencyCurve | null) => void;
    onCancel: () => void;
}) {
    const { canEdit } = useFacts();
    const [volts, setVolts] = useState<number | undefined>(curve?.input_v ?? (inputV > 0 && !taken.includes(inputV) ? inputV : undefined));
    const free = volts !== undefined && volts > 0 && !taken.includes(volts);
    const setInput = (next: number | undefined) => {
        setVolts(next);
        if (curve && next && !taken.includes(next)) onSave({ ...curve, input_v: next });
    };
    return (
        <div className="space-y-2">
            <Row label="Input voltage" wide><NumberInput label="Input voltage" value={volts} min={0} unit="V" disabled={!canEdit} placeholder="Not set" onCommit={setInput} /></Row>
            <PointsEditor title="Points" columns={COLUMNS} points={curve?.points.map(({ output_a, efficiency }) => [output_a, efficiency]) ?? []} least={2} blank={3}
                valid={(points) => free && isCurve(points)}
                action={canEdit && <Button type="button" variant="ghost" size="xs" onClick={() => (curve ? onSave(null) : onCancel())}>{curve ? "Remove curve" : "Cancel"}</Button>}
                onSave={(points) => onSave({ input_v: volts!, points: points.map(([output_a, efficiency]) => ({ output_a, efficiency })) })} />
        </div>
    );
}

const COLORS = [SERIES.board, SERIES.other, SERIES.quiet];
const STEPS = 60;

/** The curves over the current, as a datasheet draws them. */
function EfficiencyPlot({ curves }: { curves: EfficiencyCurve[] }) {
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
