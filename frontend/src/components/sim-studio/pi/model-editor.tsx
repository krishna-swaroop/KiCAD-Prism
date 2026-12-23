import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs } from "@/components/ui/tabs";

import type { ComponentAssignment } from "../types";

import { FileModelForm } from "./file-model-form";
import { parseCapacitance, rlcComponent } from "./site-models";

const DIELECTRICS = ["c0g", "x5r", "x7r", "x6s", "x7s", "none"];

/** The electrical model of one or more like capacitors: R, L, C or a vendor file. */
export function ModelEditor({ projectId, model, value, canEdit, removable = true, onModel }: {
    projectId: string;
    model: ComponentAssignment["model"] | null;
    /** The part's value on the board, for its capacitance. */
    value: string;
    canEdit: boolean;
    removable?: boolean;
    /** Save the model, or remove it (null). */
    onModel: (model: NonNullable<ComponentAssignment["model"]> | null) => void;
}) {
    const ac = model?.ac?.kind === "rlc" ? model.ac : null;
    const [mode, setMode] = useState(model?.ac && !ac ? "file" : "rlc");
    const [cap, setCap] = useState(ac ? `${Number(ac.capacitance_f) * 1e9}n` : value);
    const [esr, setEsr] = useState(ac ? String(Number(ac.esr_ohm) * 1e3) : "");
    const [esl, setEsl] = useState(ac ? String(Number(ac.esl_h) * 1e12) : "");
    const [dielectric, setDielectric] = useState(String(ac?.dielectric ?? ""));
    const c = parseCapacitance(cap.endsWith("F") || /[pnuUµ]$/.test(cap) ? cap : `${cap}F`);
    const valid = c !== null && c > 0 && Number(esr) >= 0 && esr !== "" && Number(esl) >= 0 && esl !== "";
    const save = () => onModel(rlcComponent({
        capacitance_f: c!, esr_ohm: Number(esr) / 1e3, esl_h: Number(esl) / 1e12, dielectric: dielectric || undefined,
    }).model!);
    return (
        <div className="space-y-2 rounded-md border bg-background p-2">
        <Tabs value={mode} onValueChange={setMode}>
            <StudioTabsList>
                <StudioTabsTrigger value="rlc">R, L, C</StudioTabsTrigger>
                <StudioTabsTrigger value="file">File</StudioTabsTrigger>
            </StudioTabsList>
        </Tabs>
        {mode === "file" ? (
            <FileModelForm projectId={projectId} model={model} canEdit={canEdit} onModel={onModel} />
        ) : (
        <form className="grid grid-cols-2 gap-x-3 gap-y-2" onSubmit={(event) => { event.preventDefault(); if (valid) save(); }}>
            <Label className="flex-col items-start gap-1 text-xs font-normal">C
                <Input className="h-7 text-xs" value={cap} disabled={!canEdit} onChange={(e) => setCap(e.target.value)} />
            </Label>
            <Label className="flex-col items-start gap-1 text-xs font-normal">Dielectric
                <Select value={dielectric || "-"} onValueChange={(v) => setDielectric(v === "-" ? "" : v)} disabled={!canEdit}>
                    <SelectTrigger size="sm" className="h-7 w-full text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="-" className="text-xs">—</SelectItem>
                        {DIELECTRICS.map((d) => <SelectItem key={d} value={d} className="text-xs">{d.toUpperCase()}</SelectItem>)}
                    </SelectContent>
                </Select>
            </Label>
            <Label className="flex-col items-start gap-1 text-xs font-normal">ESR, mΩ
                <Input className="h-7 text-xs" inputMode="decimal" value={esr} disabled={!canEdit} onChange={(e) => setEsr(e.target.value)} />
            </Label>
            <Label className="flex-col items-start gap-1 text-xs font-normal">ESL, pH
                <Input className="h-7 text-xs" inputMode="decimal" value={esl} disabled={!canEdit} onChange={(e) => setEsl(e.target.value)} />
            </Label>
            <div className="col-span-2 flex gap-2">
                <Button type="submit" size="xs" disabled={!canEdit || !valid}>Save</Button>
                {model && removable && <Button type="button" variant="ghost" size="xs" disabled={!canEdit} onClick={() => onModel(null)}>Remove model</Button>}
            </div>
        </form>
        )}
        </div>
    );
}
