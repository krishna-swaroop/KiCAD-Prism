import { useState } from "react";
import { ChevronRight, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { ThermalPhase, ThermalStart } from "../types";

import { useFacts } from "./fact-context";
import { Choice, DraftNumber, FactSection, NumberInput, Row } from "./fact-fields";
import { changesOf, formatSpan, offers, overTimeOf, STARTS, withChange, withPhases } from "./phases-model";
import { slug } from "./power-tree-model";

/** Stretches of time with their own currents, heat and surroundings: a warm-up, an overload, a duty cycle. */
export function PhasesSection() {
    const { setup, canEdit, onSetup } = useFacts();
    const [adding, setAdding] = useState(false);
    if (!setup.thermal_environment) return null;
    const over = overTimeOf(setup);
    const phases = over?.phases ?? [];
    const change = (id: string, edit: (phase: ThermalPhase) => ThermalPhase) => onSetup((current) => withPhases(current, (value) => ({
        ...value, phases: value.phases.map((phase) => (phase.id === id ? edit(phase) : phase)),
    })));
    return (
        <FactSection title="Power over time" aside={canEdit && !adding && <Button variant="ghost" size="xs" onClick={() => setAdding(true)}><Plus aria-hidden /> Add phase</Button>}>
            {phases.length > 0 && (
                <>
                    <Row label="Starts">
                        <Choice<ThermalStart> label="Starts" value={over?.start ?? "ambient"} options={Object.entries(STARTS) as [ThermalStart, string][]} disabled={!canEdit}
                            onChange={(start) => onSetup((current) => withPhases(current, (value) => ({ ...value, start })))} />
                    </Row>
                    <ol className="divide-y rounded-md border">
                        {phases.map((phase) => (
                            <PhaseRow key={phase.id} phase={phase} onChange={(edit) => change(phase.id, edit)}
                                onRemove={() => onSetup((current) => withPhases(current, (value) => ({ ...value, phases: value.phases.filter((item) => item.id !== phase.id) })))} />
                        ))}
                    </ol>
                    <Row label="Times run">
                        <NumberInput label="Times run" value={over?.repeat ?? 1} min={1} optional={false} disabled={!canEdit}
                            onCommit={(repeat) => onSetup((current) => withPhases(current, (value) => ({ ...value, repeat: Math.max(1, Math.round(repeat!)) })))} />
                    </Row>
                </>
            )}
            {!phases.length && !adding && <p className="text-xs text-muted-foreground">Settled temperatures only</p>}
            {adding && <NewPhase onClose={() => setAdding(false)} />}
        </FactSection>
    );
}

function NewPhase({ onClose }: { onClose: () => void }) {
    const { onSetup } = useFacts();
    const [name, setName] = useState("");
    const [duration, setDuration] = useState<number>();
    const complete = !!name.trim() && !!duration && duration > 0;
    return (
        <form className="space-y-2 rounded-md border p-2" onSubmit={(event) => {
            event.preventDefault();
            if (!complete) return;
            onSetup((setup) => withPhases(setup, (value) => ({ ...value, phases: [...value.phases, { id: slug(name, value.phases.map((item) => item.id)), duration_s: duration }] })));
            onClose();
        }}>
            <div className="flex gap-1">
                <Input className="h-7 flex-1 text-xs" aria-label="Phase name" placeholder="Name: overload" value={name} onChange={(event) => setName(event.target.value)} />
                <DraftNumber label="Duration" unit="s" disabled={false} placeholder="Lasts" onChange={setDuration} />
            </div>
            <div className="flex gap-2">
                <Button type="submit" size="xs" disabled={!complete}>Add phase</Button>
                <Button type="button" variant="ghost" size="xs" onClick={onClose}>Cancel</Button>
            </div>
        </form>
    );
}

function PhaseRow({ phase, onChange, onRemove }: { phase: ThermalPhase; onChange: (edit: (phase: ThermalPhase) => ThermalPhase) => void; onRemove: () => void }) {
    const { setup, canEdit } = useFacts();
    const [open, setOpen] = useState(false);
    const offered = offers(setup);
    const changes = changesOf(phase, offered);
    const left = offered.filter((item) => !changes.some((change) => change.key === item.key));
    const set = (key: string, value: number | undefined) => onChange((current) => withChange(current, key, value));
    const summary = changes.map((item) => `${item.label} ${item.value} ${item.unit}`).join(" · ") || "As the power tree";
    return (
        <li>
            <Collapsible open={open} onOpenChange={setOpen}>
                <CollapsibleTrigger asChild>
                    <button type="button" className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-xs hover:bg-muted">
                        <ChevronRight className={cn("size-3 shrink-0 text-muted-foreground transition-transform", open && "rotate-90")} aria-hidden />
                        <span className="font-medium">{phase.id}</span>
                        <span className="tabular-nums text-muted-foreground">{formatSpan(phase.duration_s)}</span>
                        <span className="min-w-0 flex-1 truncate text-right text-muted-foreground" title={summary}>{summary}</span>
                    </button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-2 border-t bg-muted/30 p-2">
                    <Row label="Lasts">
                        <NumberInput label={`${phase.id} duration`} value={phase.duration_s} min={0} optional={false} unit="s" disabled={!canEdit}
                            onCommit={(duration_s) => duration_s! > 0 && onChange((current) => ({ ...current, duration_s: duration_s! }))} />
                    </Row>
                    {changes.map((item) => (
                        <Row key={item.key} label={item.label}>
                            <div className="flex items-center gap-1">
                                <NumberInput label={`${item.label} in ${phase.id}`} value={item.value} min={item.unit === "°C" ? undefined : 0} optional={false} unit={item.unit} disabled={!canEdit}
                                    onCommit={(value) => set(item.key, value)} />
                                <Button variant="ghost" size="icon-xs" title="As the power tree" aria-label={`${item.label} as the power tree`} disabled={!canEdit} onClick={() => set(item.key, undefined)}><Trash2 aria-hidden /></Button>
                            </div>
                        </Row>
                    ))}
                    {canEdit && left.length > 0 && (
                        // Its key brings the picker back to its prompt after each pick.
                        <Choice key={changes.length} label={`Change in ${phase.id}`} value={undefined} placeholder="Change a current, heat or temperature"
                            options={left.map((item): [string, string] => [item.key, item.label])} disabled={false}
                            onChange={(key) => set(key, left.find((item) => item.key === key)?.value ?? 0)} />
                    )}
                    {canEdit && <Button variant="ghost" size="xs" onClick={onRemove}><Trash2 aria-hidden /> Remove phase</Button>}
                </CollapsibleContent>
            </Collapsible>
        </li>
    );
}
