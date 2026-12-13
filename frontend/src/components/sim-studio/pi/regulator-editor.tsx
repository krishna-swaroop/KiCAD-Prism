import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs } from "@/components/ui/tabs";

import type { SimSetup } from "../types";

import { regulatorComponent } from "./site-models";

type Kind = "network" | "avp";
type Field = { key: string; label: string; scale: number };

/** Each form's fields: label and the factor from the entered unit to SI. */
const FIELDS: Record<Kind, Field[]> = {
    network: [
        { key: "r0_ohm", label: "R0, mΩ", scale: 1e-3 },
        { key: "l_out_h", label: "L out, nH", scale: 1e-9 },
        { key: "r_flat_ohm", label: "R flat, mΩ", scale: 1e-3 },
        { key: "l_skew_h", label: "L skew, nH", scale: 1e-9 },
    ],
    avp: [
        { key: "f_loop_lo_hz", label: "Loop from, kHz", scale: 1e3 },
        { key: "f_loop_hi_hz", label: "Loop to, kHz", scale: 1e3 },
        { key: "r_droop_ohm", label: "R droop, mΩ", scale: 1e-3 },
        { key: "l_out_h", label: "L out, nH", scale: 1e-9 },
        { key: "l_skew_h", label: "L skew, nH", scale: 1e-9 },
    ],
};

/** The values a model holds, in the form's units ("" where it has none). */
function initial(ac: Record<string, unknown> | undefined): { kind: Kind; values: Record<string, string> } {
    const kind: Kind = ac?.kind === "vrm-avp" ? "avp" : "network";
    const source = ac?.kind === "vrm" ? ((ac.phases as Record<string, number>[] | undefined)?.[0] ?? {}) : (ac ?? {});
    const values: Record<string, string> = {};
    for (const field of FIELDS[kind]) {
        const v = (source as Record<string, unknown>)[field.key];
        values[field.key] = typeof v === "number" ? String(Number((v / field.scale).toPrecision(6))) : "";
    }
    return { kind, values };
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
    onSave: (change: (setup: SimSetup) => SimSetup) => Promise<void>;
}) {
    const start = initial(ac);
    const [kind, setKind] = useState<Kind>(start.kind);
    const [values, setValues] = useState<Record<string, string>>(start.values);
    const fields = FIELDS[kind];
    const numbers = Object.fromEntries(fields.map((f) => [f.key, Number(values[f.key]) * f.scale]));
    const valid = fields.every((f) => values[f.key] !== "" && Number(values[f.key]) >= 0)
        && (kind === "network" || (numbers.f_loop_lo_hz > 0 && numbers.f_loop_lo_hz < numbers.f_loop_hi_hz));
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
        <form className="space-y-2 rounded-md border bg-background p-2" onSubmit={(event) => { event.preventDefault(); if (valid) void save(); }}>
            <Tabs value={kind} onValueChange={(v) => setKind(v as Kind)}>
                <StudioTabsList>
                    <StudioTabsTrigger value="network" disabled={!canEdit}>Network</StudioTabsTrigger>
                    <StudioTabsTrigger value="avp" disabled={!canEdit}>AVP</StudioTabsTrigger>
                </StudioTabsList>
            </Tabs>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                {fields.map((field) => (
                    <Label key={`${kind}:${field.key}`} className="flex flex-col gap-1 font-normal">{field.label}
                        <Input className="h-7 text-xs" inputMode="decimal" value={values[field.key] ?? ""} disabled={!canEdit}
                            onChange={(e) => setValues((current) => ({ ...current, [field.key]: e.target.value }))} />
                    </Label>
                ))}
            </div>
            <div className="flex gap-2">
                <Button type="submit" size="xs" disabled={!canEdit || !valid}>Save</Button>
                {ac && <Button type="button" variant="ghost" size="xs" disabled={!canEdit} onClick={() => void clear()}>Remove model</Button>}
            </div>
        </form>
    );
}
