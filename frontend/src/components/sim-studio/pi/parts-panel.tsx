import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import * as api from "../api";
import type { SimSetup } from "../types";

import { formatDb, partEffects, type PiResult } from "./pi-result";
import { modelLabel, parseCapacitance } from "./site-models";

type Props = {
    projectId: string;
    setupId: string;
    setup: SimSetup;
    analysisId: string;
    load: string | null;
    result: PiResult | null;
    /** Open the rail on the power tree, where its parts' models are set. */
    onEdit: () => void;
};

/** A rail's decoupling sites: value, model and (after a run) what removing each costs; models are set on the power tree. */
export function PartsPanel({ projectId, setupId, setup, analysisId, load, result, onEdit }: Props) {
    const [listed, setListed] = useState<{ key: string; sites: api.PiSites[] } | null>(null);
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
                <div className="flex items-center gap-2">
                    <span className="font-mono">{regulator.part}</span>
                    <span className="text-muted-foreground">{regulator.kind === "source" ? "source" : "regulator"}</span>
                    <span className={cn("ml-auto truncate", !regulator.model?.ac && "text-warning")}>
                        {regulator.model?.ac ? modelLabel(regulator.model) : "open"}
                    </span>
                </div>
            )}
            <div className="flex items-center gap-2 text-muted-foreground">
                {listed?.key === key && <span>{sites.length} parts{open_ ? ` · ${open_} open` : ""}</span>}
                <Button variant="outline" size="xs" className="ml-auto" onClick={onEdit}>Edit on the tree</Button>
            </div>
            <table className="w-full">
                <thead className="text-muted-foreground">
                    <tr><th className="py-1 text-left font-normal">Part</th><th className="text-left font-normal">Value</th>
                        <th className="text-left font-normal">Model</th>
                        <th className="text-right font-normal" title="Change of the worst margin with the part removed">Removed</th></tr>
                </thead>
                <tbody>
                    {rows.map((site) => {
                        const effect = effects.get(site.part);
                        return (
                            <tr key={site.part} className="border-t">
                                <td className="py-1 font-mono">{site.part}</td>
                                <td className="truncate">{site.value}</td>
                                <td className={cn("truncate", (!site.model?.ac || disagrees(site)) && "text-warning")}
                                    title={disagrees(site) ? "Capacitance differs from the part's value" : undefined}>
                                    {site.model?.ac ? modelLabel(site.model) : "open"}
                                </td>
                                <td className="text-right tabular-nums">{effect?.delta == null ? "" : formatDb(effect.delta)}</td>
                            </tr>
                        );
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
