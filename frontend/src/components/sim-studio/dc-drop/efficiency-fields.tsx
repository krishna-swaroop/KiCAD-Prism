import { lazy, Suspense, useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { Efficiency, EfficiencyCurve } from "../types";

import { efficiencyText, withCurve } from "./efficiency";
import { useFacts } from "./fact-context";
import { FACT_LIST, FactItem, FactNumber, NumberInput, Row, SourceTag, useShared } from "./fact-fields";
import { PointsEditor } from "./points-editor";
import { withFact } from "./tree-facts";

const EfficiencyPlot = lazy(() => import("./efficiency-plot").then((module) => ({ default: module.EfficiencyPlot })));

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
        <CurveEditor key={JSON.stringify(curve)} curve={curve} inputV={inputV} taken={curves.flatMap((item) => (item.input_v === curve?.input_v ? [] : [item.input_v]))}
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
                    <Suspense fallback={<div className="h-32" />}><EfficiencyPlot curves={curves} /></Suspense>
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
