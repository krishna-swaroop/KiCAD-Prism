import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

import * as api from "../api";
import type { SimSetup } from "../types";

import { FileModelForm } from "./file-model-form";
import { formatDb, partEffects, type PiResult } from "./pi-result";
import { RegulatorEditor } from "./regulator-editor";
import { modelLabel, parseCapacitance, rlcComponent } from "./site-models";

const DIELECTRICS = ["c0g", "x5r", "x7r", "x6s", "x7s", "none"];

type Props = {
    projectId: string;
    setupId: string;
    setup: SimSetup;
    analysisId: string;
    load: string | null;
    result: PiResult | null;
    canEdit: boolean;
    onSetup: (change: (setup: SimSetup) => SimSetup) => Promise<void>;
};

/** A rail's decoupling sites: value, model and (after a run) what removing each costs; a row opens its model. */
export function PartsPanel({ projectId, setupId, setup, analysisId, load, result, canEdit, onSetup }: Props) {
    const [listed, setListed] = useState<{ key: string; sites: api.PiSites[] } | null>(null);
    const [open, setOpen] = useState<string | null>(null);
    const key = `${setupId}:${JSON.stringify(setup.components)}:${JSON.stringify(setup.analyses)}`;
    useEffect(() => {
        let cancelled = false;
        api.readPiSites(projectId, setupId)
            .then((sites) => { if (!cancelled) setListed({ key, sites }); })
            .catch((error) => toast.error(error instanceof Error ? error.message : String(error)));
        return () => { cancelled = true; };
    }, [key, projectId, setupId]);
    const check = listed?.sites.find((item) => item.analysis_id === analysisId);
    const sites = check?.sites ?? [];
    const regulator = check?.regulator ?? null;
    const effects = useMemo(() => new Map((result && load ? partEffects(result.summary, load) : []).map((e) => [e.part, e])), [load, result]);
    const rows = [...sites].sort((a, b) => (effects.get(a.part)?.delta ?? 0) - (effects.get(b.part)?.delta ?? 0) || a.part.localeCompare(b.part, undefined, { numeric: true }));
    const open_ = rows.filter((site) => !site.model?.ac).length;
    return (
        <div className="space-y-2 text-xs">
            {regulator && (
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <button type="button" className="font-mono hover:underline" aria-expanded={open === `vrm:${regulator.part}`}
                            onClick={() => setOpen(open === `vrm:${regulator.part}` ? null : `vrm:${regulator.part}`)}>{regulator.part}</button>
                        <span className="text-muted-foreground">{regulator.kind === "source" ? "source" : "regulator"}</span>
                        <span className={cn("ml-auto truncate", !regulator.model?.ac && "text-warning")}>
                            {regulator.model?.ac ? modelLabel(regulator.model) : "open"}
                        </span>
                    </div>
                    {open === `vrm:${regulator.part}` && (
                        <RegulatorEditor part={regulator.part} ac={regulator.model?.ac} boardId={setup.bundle.board_id} canEdit={canEdit}
                            onSave={(change) => onSetup(change).then(() => setOpen(null))} />
                    )}
                </div>
            )}
            {listed?.key === key && <div className="text-muted-foreground">{sites.length} parts{open_ ? ` · ${open_} open` : ""}</div>}
            <table className="w-full">
                <thead className="text-muted-foreground">
                    <tr><th className="py-1 text-left font-normal">Part</th><th className="text-left font-normal">Value</th>
                        <th className="text-left font-normal">Model</th>
                        <th className="text-right font-normal" title="Change of the worst margin with the part removed">Removed</th></tr>
                </thead>
                <tbody>
                    {rows.map((site) => {
                        const effect = effects.get(site.part);
                        return [
                            <tr key={site.part} className={cn("border-t hover:bg-muted/60", open === site.part && "bg-muted")}>
                                <td className="py-1 font-mono">
                                    <button type="button" className="hover:underline" aria-expanded={open === site.part}
                                        onClick={() => setOpen(open === site.part ? null : site.part)}>{site.part}</button>
                                </td>
                                <td className="truncate">{site.value}</td>
                                <td className={cn("truncate", (!site.model?.ac || disagrees(site)) && "text-warning")}
                                    title={disagrees(site) ? "Capacitance differs from the part's value" : undefined}>
                                    {site.model?.ac ? modelLabel(site.model) : "open"}
                                </td>
                                <td className="text-right tabular-nums">{effect?.delta == null ? "" : formatDb(effect.delta)}</td>
                            </tr>,
                            open === site.part && (
                                <tr key={`${site.part}-edit`}>
                                    <td colSpan={4} className="pb-2">
                                        <ModelEditor projectId={projectId} site={site} same={sites.filter((other) => other.value === site.value && other.library_ref === site.library_ref)}
                                            canEdit={canEdit} boardId={setup.bundle.board_id}
                                            onSave={(change) => onSetup(change).then(() => setOpen(null))} />
                                    </td>
                                </tr>
                            ),
                        ];
                    })}
                </tbody>
            </table>
        </div>
    );
}

/**
 * An RLC model whose capacitance is more than a factor of two from the value
 * the part states: a wrong part or decade, not a measured value below nominal
 * (a class 2 part at a small test level often measures 20-30 % low).
 */
function disagrees(site: api.PiSite): boolean {
    const ac = site.model?.ac;
    const stated = parseCapacitance(site.value);
    if (!ac || ac.kind !== "rlc" || stated === null) return false;
    const ratio = Number(ac.capacitance_f) / stated;
    return ratio > 2 || ratio < 0.5;
}

function ModelEditor({ projectId, site, same, canEdit, boardId, onSave }: {
    projectId: string;
    site: api.PiSite;
    same: api.PiSite[];
    canEdit: boolean;
    boardId: string;
    onSave: (change: (setup: SimSetup) => SimSetup) => Promise<void>;
}) {
    const ac = site.model?.ac?.kind === "rlc" ? site.model.ac : null;
    const [mode, setMode] = useState(site.model?.ac && !ac ? "file" : "rlc");
    const [cap, setCap] = useState(ac ? `${Number(ac.capacitance_f) * 1e9}n` : site.value);
    const [esr, setEsr] = useState(ac ? String(Number(ac.esr_ohm) * 1e3) : "");
    const [esl, setEsl] = useState(ac ? String(Number(ac.esl_h) * 1e12) : "");
    const [dielectric, setDielectric] = useState(String(ac?.dielectric ?? ""));
    const [all, setAll] = useState(false);
    const c = parseCapacitance(cap.endsWith("F") || /[pnuUµ]$/.test(cap) ? cap : `${cap}F`);
    const valid = c !== null && c > 0 && Number(esr) >= 0 && esr !== "" && Number(esl) >= 0 && esl !== "";
    const targets = all ? same : [site];
    const save = () => onSave((setup) => {
        const components = { ...setup.components };
        for (const target of targets) {
            const ref = `${boardId}:${target.part}`;
            components[ref] = rlcComponent({ capacitance_f: c!, esr_ohm: Number(esr) / 1e3, esl_h: Number(esl) / 1e12, dielectric: dielectric || undefined },
                components[ref] as { model?: { derating?: unknown } } | undefined);
        }
        return { ...setup, components };
    });
    const clear = () => onSave((setup) => {
        const components = { ...setup.components };
        delete components[`${boardId}:${site.part}`];
        return { ...setup, components };
    });
    return (
        <div className="space-y-2 rounded-md border bg-background p-2">
        <Tabs value={mode} onValueChange={setMode}>
            <StudioTabsList>
                <StudioTabsTrigger value="rlc">R, L, C</StudioTabsTrigger>
                <StudioTabsTrigger value="file">File</StudioTabsTrigger>
            </StudioTabsList>
        </Tabs>
        {mode === "file" ? (
            <FileModelForm projectId={projectId} site={site} same={same} canEdit={canEdit} boardId={boardId} onSave={onSave} />
        ) : (
        <form className="grid grid-cols-2 gap-x-3 gap-y-2" onSubmit={(event) => { event.preventDefault(); if (valid) void save(); }}>
            <Label className="flex flex-col gap-1 font-normal">C
                <Input className="h-7 text-xs" value={cap} disabled={!canEdit} onChange={(e) => setCap(e.target.value)} />
            </Label>
            <Label className="flex flex-col gap-1 font-normal">Dielectric
                <Select value={dielectric || "-"} onValueChange={(v) => setDielectric(v === "-" ? "" : v)} disabled={!canEdit}>
                    <SelectTrigger size="sm" className="h-7 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="-" className="text-xs">—</SelectItem>
                        {DIELECTRICS.map((d) => <SelectItem key={d} value={d} className="text-xs">{d.toUpperCase()}</SelectItem>)}
                    </SelectContent>
                </Select>
            </Label>
            <Label className="flex flex-col gap-1 font-normal">ESR, mΩ
                <Input className="h-7 text-xs" inputMode="decimal" value={esr} disabled={!canEdit} onChange={(e) => setEsr(e.target.value)} />
            </Label>
            <Label className="flex flex-col gap-1 font-normal">ESL, pH
                <Input className="h-7 text-xs" inputMode="decimal" value={esl} disabled={!canEdit} onChange={(e) => setEsl(e.target.value)} />
            </Label>
            {same.length > 1 && (
                <Label className="col-span-2 flex items-center gap-1.5 font-normal">
                    <Checkbox checked={all} onCheckedChange={(v) => setAll(v === true)} disabled={!canEdit} />
                    All {same.length} × {site.value || site.part}
                </Label>
            )}
            <div className="col-span-2 flex gap-2">
                <Button type="submit" size="xs" disabled={!canEdit || !valid}>Save</Button>
                {site.model && <Button type="button" variant="ghost" size="xs" disabled={!canEdit} onClick={() => void clear()}>Remove model</Button>}
            </div>
        </form>
        )}
        </div>
    );
}
