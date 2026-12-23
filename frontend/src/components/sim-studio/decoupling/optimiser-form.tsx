import { useState } from "react";
import { Loader2, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

import { Choice, DraftNumber } from "../dc-drop/fact-fields";
import { MissingLinks } from "../suite/verdict";
import type { DecouplingOptimiser, DecouplingSettings } from "../suite/summaries";
import type { MissingFact, SimSetup } from "../types";

type Term = NonNullable<DecouplingOptimiser["priority"]>[number];

/** The search for a better set of capacitors: what it aims at, what it may touch and which parts it may use. */
export function OptimiserForm({ setup, settings, canEdit, busy, libraryGaps, onFact, onRun }: {
    setup: SimSetup;
    settings: DecouplingSettings;
    canEdit: boolean;
    busy: boolean;
    libraryGaps: MissingFact[];
    onFact: (fact: MissingFact) => void;
    onRun: (settings: DecouplingSettings) => void;
}) {
    const [draft, setDraft] = useState<DecouplingOptimiser>(settings.optimiser ?? {});
    const [guard, setGuard] = useState(settings.guard_db);
    const set = (change: Partial<DecouplingOptimiser>) => setDraft((current) => ({ ...current, ...change }));
    const objective = draft.objective ?? "min-cost";
    const library = setup.library ?? [];
    const allowed = new Set(draft.parts ?? library.map((item) => item.id));
    const toggle = (id: string, on: boolean) => {
        const next = library.map((item) => item.id).filter((item) => (item === id ? on : allowed.has(item)));
        set({ parts: next.length === library.length ? undefined : next });
    };
    const whole = (value: number | undefined) => (value === undefined ? undefined : Math.max(0, Math.round(value)));
    const incomplete = (objective === "min-violation" && draft.count === undefined) || (library.length > 0 && allowed.size === 0);
    const submit = () => {
        const { count, priority, ...rest } = { ...draft, objective };
        const optimiser = objective === "min-cost" ? { ...rest, ...(priority ? { priority } : {}) } : { ...rest, count };
        // an unset field is left to the engine
        onRun(JSON.parse(JSON.stringify({ ...settings, guard_db: guard, optimiser })) as DecouplingSettings);
    };
    return (
        <form className="space-y-2.5" onSubmit={(event) => { event.preventDefault(); submit(); }}>
            <Line label="Aim"><Choice label="Aim" value={objective} disabled={!canEdit} onChange={(value) => set({ objective: value })}
                options={[["min-cost", "Meet the target with the least"], ["min-violation", "Best margin with a set count"]]} /></Line>
            {objective === "min-cost" ? (
                <Line label="Least"><Choice label="Least" value={draft.priority?.[0] ?? "count"} disabled={!canEdit}
                    onChange={(value: Term) => set({ priority: value === "count" ? undefined : [value, "count"] })}
                    options={[["count", "Parts"], ["bom-lines", "Part types"], ["area", "Area"], ["cost", "Cost"]]} /></Line>
            ) : (
                <Line label="Parts"><DraftNumber label="Parts" value={draft.count} placeholder="Needed" disabled={!canEdit} onChange={(value) => set({ count: whole(value) })} /></Line>
            )}
            <Line label="Fitted parts"><Choice label="Fitted parts" value={draft.existing ?? "removable"} disabled={!canEdit} onChange={(value) => set({ existing: value })}
                options={[["removable", "May be removed"], ["swappable", "May be swapped"], ["fixed", "Stay as they are"]]} /></Line>
            <Line label="Margin to keep"><DraftNumber label="Margin to keep" unit="dB" value={guard} placeholder="0" disabled={!canEdit} onChange={setGuard} /></Line>
            <Line label="At most"><DraftNumber label="Most parts" unit="parts" value={draft.max_count} placeholder="No limit" disabled={!canEdit} onChange={(value) => set({ max_count: whole(value) })} /></Line>
            <Line label=""><DraftNumber label="Most part types" unit="types" value={draft.max_bom_lines} placeholder="No limit" disabled={!canEdit} onChange={(value) => set({ max_bom_lines: value === undefined ? undefined : Math.max(1, Math.round(value)) })} /></Line>
            {library.length > 0 ? (
                <fieldset className="space-y-1">
                    <legend className="mb-1 text-muted-foreground">Parts it may use</legend>
                    {library.map((item) => (
                        <Label key={item.id} className="flex items-center gap-2 text-xs font-normal">
                            <Checkbox checked={allowed.has(item.id)} disabled={!canEdit} onCheckedChange={(value) => toggle(item.id, value === true)} />
                            {item.part}
                        </Label>
                    ))}
                </fieldset>
            ) : <MissingLinks facts={libraryGaps} onFact={onFact} />}
            <Button type="submit" size="xs" disabled={!canEdit || busy || incomplete}>
                {busy ? <Loader2 className="size-3 animate-spin" aria-hidden /> : <Search className="size-3" aria-hidden />} Search
            </Button>
        </form>
    );
}

function Line({ label, children }: { label: string; children: React.ReactNode }) {
    return <div className="flex items-center gap-2"><span className="w-24 shrink-0 text-muted-foreground">{label}</span>{children}</div>;
}
