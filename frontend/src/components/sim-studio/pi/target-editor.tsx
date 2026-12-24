import { useState } from "react";

import { Button } from "@/components/ui/button";

import { DraftNumber, Row } from "../dc-drop/fact-fields";
import type { ImpedanceTarget, PiAcAnalysis, SimSetup } from "../types";

/** A load's own target, in place of the one the tree gives: impedance and, optionally, a band. */
export function TargetEditor({ analysis, loadId, target, canEdit, onSetup }: {
    analysis: PiAcAnalysis;
    loadId: string;
    target: ImpedanceTarget | null;
    canEdit: boolean;
    onSetup: (change: (setup: SimSetup) => SimSetup) => void;
}) {
    const flat = target?.kind === "flat" ? target : null;
    const [ohm, setOhm] = useState(flat?.z_ohm);
    const [from, setFrom] = useState(flat?.band?.f_min_hz);
    const [top, setTop] = useState(flat?.band?.f_max_hz);
    const save = () => onSetup((setup) => {
        const sweep = analysis.settings ?? {};
        const id = target?.id ?? `${loadId}-z`.slice(0, 80);
        const next: ImpedanceTarget = { id, port: loadId, kind: "flat", z_ohm: ohm!,
            ...(top || from ? { band: { f_min_hz: from ?? (sweep.f_min_hz as number | undefined) ?? 3e4, f_max_hz: top ?? (sweep.f_max_hz as number | undefined) ?? 2e9 } } : {}) };
        return {
            ...setup,
            targets: [...(setup.targets ?? []).filter((item) => item.id !== id), next],
            analyses: setup.analyses.map((item) => item.kind !== "pi-ac" || item.id !== analysis.id ? item : {
                ...item, loads: item.loads.map((entry) => (entry.id === loadId ? { ...entry, target: id } : entry)),
            }),
        };
    });
    const clear = () => onSetup((setup) => {
        const targets = (setup.targets ?? []).filter((item) => item.id !== target?.id);
        const { targets: _old, ...rest } = setup;
        return {
            ...rest, ...(targets.length ? { targets } : {}),
            analyses: setup.analyses.map((item) => (item.kind !== "pi-ac" ? item : {
                ...item, loads: item.loads.map(({ target: own, ...entry }) => (own && own !== target?.id ? { ...entry, target: own } : entry)),
            })),
        };
    });
    const positive = (value: number | undefined) => value === undefined || value > 0;
    const valid = !!ohm && ohm > 0 && positive(from) && positive(top) && (!from || !top || from < top);
    return (
        <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); if (valid) save(); }}>
            <Row label="Impedance"><DraftNumber label="Impedance" value={ohm} scale={1e3} unit="mΩ" disabled={!canEdit} onChange={setOhm} /></Row>
            <Row label="From"><DraftNumber label="From" value={from} scale={1e-6} unit="MHz" disabled={!canEdit} placeholder="Lowest" onChange={setFrom} /></Row>
            <Row label="Up to"><DraftNumber label="Up to" value={top} scale={1e-6} unit="MHz" disabled={!canEdit} placeholder="Highest" onChange={setTop} /></Row>
            <div className="flex gap-2">
                <Button type="submit" size="xs" disabled={!canEdit || !valid}>Save</Button>
                {target && <Button type="button" variant="ghost" size="xs" disabled={!canEdit} onClick={clear}>Use the tree's</Button>}
            </div>
        </form>
    );
}
