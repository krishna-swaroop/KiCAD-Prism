import { useState } from "react";

import { Button } from "@/components/ui/button";

import { Choice, DraftNumber, Row } from "../dc-drop/fact-fields";
import type { SimSetup } from "../types";

import { regulatorComponent } from "./site-models";

type Kind = "network" | "avp";
type Values = Record<string, number | undefined>;

const KINDS: [Kind, string][] = [["network", "R and L"], ["avp", "Voltage positioning"]];

/** Each form's fields: key, label, unit and the shown value for one in SI. */
const FIELDS: Record<Kind, [string, string, string, number][]> = {
    network: [["r0_ohm", "R0", "mΩ", 1e3], ["l_out_h", "L out", "nH", 1e9], ["r_flat_ohm", "R flat", "mΩ", 1e3], ["l_skew_h", "L skew", "nH", 1e9]],
    avp: [["f_loop_lo_hz", "Loop from", "kHz", 1e-3], ["f_loop_hi_hz", "Loop to", "kHz", 1e-3], ["r_droop_ohm", "R droop", "mΩ", 1e3], ["l_out_h", "L out", "nH", 1e9], ["l_skew_h", "L skew", "nH", 1e9]],
};

/** The values a model holds. */
function initial(ac: Record<string, unknown> | undefined): { kind: Kind; values: Values } {
    const kind: Kind = ac?.kind === "vrm-avp" ? "avp" : "network";
    const source: Record<string, unknown> = ac?.kind === "vrm" ? ((ac.phases as Record<string, number>[] | undefined)?.[0] ?? {}) : (ac ?? {});
    return { kind, values: Object.fromEntries(FIELDS[kind].map(([key]) => [key, typeof source[key] === "number" ? source[key] : undefined])) };
}

/**
 * A regulator's output impedance: a one-phase network (R0 + jωL out + R flat
 * ‖ jωL skew) or adaptive voltage positioning (droop inside the loop's band).
 * Every value comes from the regulator's datasheet or a measurement.
 */
export function RegulatorEditor({ part, ac, boardId, canEdit, onSave }: {
    part: string;
    ac: Record<string, unknown> | undefined;
    boardId: string;
    canEdit: boolean;
    onSave: (change: (setup: SimSetup) => SimSetup) => void;
}) {
    const start = initial(ac);
    const [kind, setKind] = useState<Kind>(start.kind);
    const [values, setValues] = useState(start.values);
    const fields = FIELDS[kind];
    const numbers = Object.fromEntries(fields.map(([key]) => [key, values[key]]));
    const valid = fields.every(([key]) => values[key] !== undefined && values[key] >= 0)
        && (kind === "network" || (values.f_loop_lo_hz! > 0 && values.f_loop_lo_hz! < values.f_loop_hi_hz!));
    const ref = `${boardId}:${part}`;
    const save = () => onSave((setup) => ({
        ...setup,
        components: {
            ...setup.components,
            [ref]: regulatorComponent(kind === "network"
                ? { network: numbers as never }
                : { avp: numbers as never }),
        },
    }));
    const clear = () => onSave((setup) => {
        const components = { ...setup.components };
        delete components[ref];
        return { ...setup, components };
    });
    return (
        <form className="space-y-2 rounded-md border bg-background p-2" onSubmit={(event) => { event.preventDefault(); if (valid) save(); }}>
            <Row label="Model" wide><Choice label="Model" value={kind} options={KINDS} disabled={!canEdit} onChange={setKind} /></Row>
            {fields.map(([key, label, unit, scale]) => (
                <Row key={`${kind}:${key}`} label={label} wide>
                    <DraftNumber label={label} value={values[key]} scale={scale} unit={unit} disabled={!canEdit} onChange={(value) => setValues((current) => ({ ...current, [key]: value }))} />
                </Row>
            ))}
            <div className="flex gap-2">
                <Button type="submit" size="xs" disabled={!canEdit || !valid}>Save</Button>
                {ac && <Button type="button" variant="ghost" size="xs" disabled={!canEdit} onClick={() => clear()}>Remove model</Button>}
            </div>
        </form>
    );
}
