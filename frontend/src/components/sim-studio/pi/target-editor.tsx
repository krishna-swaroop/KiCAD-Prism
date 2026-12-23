import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
    const [milliohm, setMilliohm] = useState(flat ? String(flat.z_ohm * 1e3) : "");
    const [topMhz, setTopMhz] = useState(flat?.band ? String(flat.band.f_max_hz / 1e6) : "");
    const [fromMhz, setFromMhz] = useState(flat?.band ? String(flat.band.f_min_hz / 1e6) : "");
    const save = () => onSetup((setup) => {
        const z = Number(milliohm) / 1e3;
        const sweep = analysis.settings ?? {};
        const top = topMhz ? Number(topMhz) * 1e6 : ((sweep.f_max_hz as number | undefined) ?? 2e9);
        const from = fromMhz ? Number(fromMhz) * 1e6 : ((sweep.f_min_hz as number | undefined) ?? 3e4);
        const id = target?.id ?? `${loadId}-z`.slice(0, 80);
        const next: ImpedanceTarget = { id, port: loadId, kind: "flat", z_ohm: z,
            ...(topMhz || fromMhz ? { band: { f_min_hz: from, f_max_hz: top } } : {}) };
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
    const valid = Number(milliohm) > 0 && (!topMhz || Number(topMhz) > 0) && (!fromMhz || Number(fromMhz) > 0)
        && (!topMhz || !fromMhz || Number(fromMhz) < Number(topMhz));
    return (
        <form className="space-y-3 text-xs" onSubmit={(event) => { event.preventDefault(); if (valid) save(); }}>
            <Label className="flex items-center justify-between gap-2 font-normal">
                Impedance, mΩ
                <Input className="h-7 w-24 text-right text-xs" inputMode="decimal" value={milliohm} disabled={!canEdit}
                    onChange={(event) => setMilliohm(event.target.value)} />
            </Label>
            <Label className="flex items-center justify-between gap-2 font-normal">
                From, MHz
                <Input className="h-7 w-24 text-right text-xs" inputMode="decimal" value={fromMhz} disabled={!canEdit}
                    placeholder="all" onChange={(event) => setFromMhz(event.target.value)} />
            </Label>
            <Label className="flex items-center justify-between gap-2 font-normal">
                Up to, MHz
                <Input className="h-7 w-24 text-right text-xs" inputMode="decimal" value={topMhz} disabled={!canEdit}
                    placeholder="all" onChange={(event) => setTopMhz(event.target.value)} />
            </Label>
            <div className="flex gap-2">
                <Button type="submit" size="xs" disabled={!canEdit || !valid}>Save</Button>
                {target && <Button type="button" variant="ghost" size="xs" disabled={!canEdit} onClick={clear}>Use the tree's</Button>}
            </div>
        </form>
    );
}
