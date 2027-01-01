import { useState } from "react";

import { Button } from "@/components/ui/button";

import { Choice, DraftNumber, DraftText, Row } from "../dc-drop/fact-fields";
import type { ComponentAssignment } from "../types";

import { FileModelForm } from "./file-model-form";
import { parseCapacitance, rlcComponent } from "./site-models";

type Mode = "rlc" | "file";
const MODES: [Mode, string][] = [["rlc", "R, L and C"], ["file", "File"]];

const UNKNOWN = "-";
const DIELECTRICS: [string, string][] = [[UNKNOWN, "Not set"], ...["c0g", "x5r", "x7r", "x6s", "x7s"].map((name): [string, string] => [name, name.toUpperCase()]), ["none", "None"]];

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
    const [mode, setMode] = useState<Mode>(model?.ac && !ac ? "file" : "rlc");
    const [cap, setCap] = useState(ac ? `${Number(ac.capacitance_f) * 1e9}n` : value);
    const [esr, setEsr] = useState(ac ? Number(ac.esr_ohm) : undefined);
    const [esl, setEsl] = useState(ac ? Number(ac.esl_h) : undefined);
    const [dielectric, setDielectric] = useState(String(ac?.dielectric ?? ""));
    const c = parseCapacitance(cap.endsWith("F") || /[pnuUµ]$/.test(cap) ? cap : `${cap}F`);
    const valid = c !== null && c > 0 && esr !== undefined && esr >= 0 && esl !== undefined && esl >= 0;
    const save = () => onModel(rlcComponent({ capacitance_f: c!, esr_ohm: esr!, esl_h: esl!, dielectric: dielectric || undefined }).model!);
    return (
        <div className="space-y-2 rounded-md border bg-background p-2">
            <Row label="Model" wide><Choice label="Model" value={mode} options={MODES} disabled={!canEdit} onChange={setMode} /></Row>
            {mode === "file" ? (
                <FileModelForm projectId={projectId} model={model} canEdit={canEdit} onModel={onModel} />
            ) : (
                <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); if (valid) save(); }}>
                    <Row label="Capacitance" wide><DraftText label="Capacitance" value={cap} placeholder="100n" disabled={!canEdit} onChange={setCap} /></Row>
                    <Row label="ESR" wide><DraftNumber label="ESR" value={esr} scale={1e3} unit="mΩ" disabled={!canEdit} onChange={setEsr} /></Row>
                    <Row label="ESL" wide><DraftNumber label="ESL" value={esl} scale={1e12} unit="pH" disabled={!canEdit} onChange={setEsl} /></Row>
                    <Row label="Dielectric" wide><Choice label="Dielectric" value={dielectric || UNKNOWN} options={DIELECTRICS} disabled={!canEdit} onChange={(next) => setDielectric(next === UNKNOWN ? "" : next)} /></Row>
                    <div className="flex gap-2">
                        <Button type="submit" size="xs" disabled={!canEdit || !valid}>Save</Button>
                        {model && removable && <Button type="button" variant="ghost" size="xs" disabled={!canEdit} onClick={() => onModel(null)}>Remove model</Button>}
                    </div>
                </form>
            )}
        </div>
    );
}
