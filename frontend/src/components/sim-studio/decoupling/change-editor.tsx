import { useState } from "react";
import { CheckCircle2, Loader2, Play, Plus, X, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";

import { Choice } from "../dc-drop/fact-fields";
import { formatDb } from "../pi/pi-result";
import type { DecouplingScore, DecouplingStep, SiteChange } from "../suite/summaries";
import type { SimSetup } from "../types";

import { groupChanges, scoreRows, withChange } from "./decoupling-model";

/** Changes to try on the board: picked from a proposal or built here, then evaluated as a what-if. */
export function ChangeEditor({ setup, sites, changes, busy, canRun, onChanges, onRun }: {
    /** The setup the shown run froze: its library names the parts. */
    setup: SimSetup;
    /** Site names to choose from, the fitted ones first. */
    sites: string[];
    changes: SiteChange[];
    busy: boolean;
    canRun: boolean;
    onChanges: (changes: SiteChange[]) => void;
    onRun: () => void;
}) {
    const [site, setSite] = useState<string | undefined>();
    const [part, setPart] = useState<string>("remove");
    const chosen = site && sites.includes(site) ? site : undefined;
    const options: [string, string][] = [["remove", "Remove"], ...(setup.library ?? []).map((item): [string, string] => [`part:${item.id}`, item.part])];
    const add = () => {
        if (!chosen) return;
        onChanges(withChange(changes, part === "remove" ? { site: chosen } : { site: chosen, part: part.slice("part:".length) }));
        setSite(undefined);
    };
    return (
        <div className="space-y-3">
            <div className="flex items-center gap-1.5">
                <div className="w-20 shrink-0"><Choice key={chosen ?? ""} label="Site" value={chosen} placeholder="Site" options={sites.map((item) => [item, item])} disabled={!canRun} onChange={setSite} /></div>
                <Choice label="Change to" value={part} options={options} disabled={!canRun} onChange={setPart} />
                <Button variant="outline" size="icon" className="size-7 shrink-0" title="Add the change" aria-label="Add the change" disabled={!canRun || !chosen} onClick={add}><Plus className="size-3.5" aria-hidden /></Button>
            </div>
            {changes.length > 0 ? <ChangeList changes={changes} setup={setup} onDrop={(name) => onChanges(changes.filter((item) => item.site !== name))} />
                : <p className="text-muted-foreground">No changes</p>}
            <div className="flex gap-2">
                <Button size="xs" disabled={!canRun || busy || !changes.length} onClick={onRun}>
                    {busy ? <Loader2 className="size-3 animate-spin" aria-hidden /> : <Play className="size-3" aria-hidden />} Run what-if
                </Button>
                {changes.length > 0 && <Button variant="ghost" size="xs" onClick={() => onChanges([])}>Clear</Button>}
            </div>
        </div>
    );
}

/** Changes grouped by what they do; with `onDrop` each site can be taken out. */
export function ChangeList({ changes, setup, onDrop }: { changes: SiteChange[]; setup: SimSetup; onDrop?: (site: string) => void }) {
    return (
        <dl className="space-y-1.5">
            {groupChanges(changes, setup).map((group) => (
                <div key={group.text}>
                    <dt>{group.text} <span className="tabular-nums text-muted-foreground">{group.sites.length}</span></dt>
                    <dd className="mt-0.5 flex flex-wrap gap-1">
                        {group.sites.map((site) => (
                            <span key={site} className="inline-flex items-center gap-0.5 rounded border px-1 font-mono text-[11px]">
                                {site}
                                {onDrop && <button type="button" aria-label={`Leave ${site} as it is`} title={`Leave ${site} as it is`} onClick={() => onDrop(site)} className="rounded text-muted-foreground hover:text-foreground"><X className="size-3" aria-hidden /></button>}
                            </span>
                        ))}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

/** The scores of the board and its alternatives beside each other. */
export function ScoreTable({ columns }: { columns: { name: string; score: DecouplingScore }[] }) {
    return (
        <table className="w-full tabular-nums">
            <thead className="text-muted-foreground"><tr><th className="py-1 text-left font-normal" />{columns.map((item) => <th key={item.name} className="text-right font-normal">{item.name}</th>)}</tr></thead>
            <tbody>
                <tr className="border-t">
                    <td className="py-1 text-muted-foreground">Target</td>
                    {columns.map((item) => (
                        <td key={item.name} className="text-right">
                            <span className="inline-flex items-center gap-1">
                                {item.score.met ? <CheckCircle2 className="size-3 text-success" aria-hidden /> : <XCircle className="size-3 text-destructive" aria-hidden />}
                                {item.score.met ? "Met" : "Missed"}
                            </span>
                        </td>
                    ))}
                </tr>
                {scoreRows(columns.map((item) => item.score)).map((row) => (
                    <tr key={row.key} className="border-t">
                        <td className="py-1 text-muted-foreground">{row.label}</td>
                        {row.values.map((value, k) => (
                            <td key={columns[k].name} className="text-right">
                                {value === undefined ? "–" : row.key === "worst_margin_db" ? formatDb(value) : row.key === "area_mm2" ? `${Number(value.toPrecision(3))} mm²` : Number(value.toPrecision(3))}
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

/** Proposed steps with the score after each; "Use" loads one into the what-if. */
export function StepList({ steps, setup, onUse }: { steps: DecouplingStep[]; setup: SimSetup; onUse: (changes: SiteChange[]) => void }) {
    return (
        <ol className="space-y-1">
            {steps.map((step) => {
                const [first, ...rest] = groupChanges(step.changes, setup);
                const text = step.changes.length > 3 ? `${step.changes.length} changes`
                    : [first, ...rest].map((group) => (group.text === "Remove" ? `Remove ${group.sites.join(", ")}` : `${group.sites.join(", ")}: ${group.text}`)).join("; ");
                return (
                    <li key={step.changes.map((item) => `${item.site}${item.part ?? item.like ?? ""}`).join()} className="flex items-center gap-2 rounded-md border px-2 py-1">
                        <span className="min-w-0 flex-1 break-words">{text}</span>
                        <span className="shrink-0 tabular-nums text-muted-foreground" title="Worst margin after it">
                            {step.score.worst_margin_db !== undefined ? formatDb(step.score.worst_margin_db) : ""} · {step.score.count} parts
                        </span>
                        <Button variant="outline" size="xs" className="h-6" onClick={() => onUse(step.changes)}>Use</Button>
                    </li>
                );
            })}
        </ol>
    );
}
