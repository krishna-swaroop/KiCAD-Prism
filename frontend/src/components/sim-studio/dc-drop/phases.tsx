import { useState } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { ThermalPhase, ThermalStart } from "../types";

import { useFacts } from "./fact-context";
import { AddForm, Choice, DraftNumber, DraftText, FACT_LIST, FactItem, ListSection, NumberInput, Row } from "./fact-fields";
import { changesOf, formatSpan, offers, overTimeOf, STARTS, withChange, withPhases } from "./phases-model";
import { slug } from "./power-tree-model";

/** Stretches of time with their own currents, heat and surroundings: a warm-up, an overload, a duty cycle. */
export function PhasesSection() {
    const { setup, canEdit, onSetup } = useFacts();
    if (!setup.thermal_environment) return null;
    const over = overTimeOf(setup);
    const phases = over?.phases ?? [];
    const change = (id: string, edit: (phase: ThermalPhase) => ThermalPhase) => onSetup((current) => withPhases(current, (value) => ({
        ...value, phases: value.phases.map((phase) => (phase.id === id ? edit(phase) : phase)),
    })));
    return (
        <ListSection title="Power over time" noun="phase" empty={!phases.length} form={(close) => <NewPhase onClose={close} />}>
            <Row label="Starts">
                <Choice<ThermalStart> label="Starts" value={over?.start ?? "ambient"} options={Object.entries(STARTS) as [ThermalStart, string][]} disabled={!canEdit}
                    onChange={(start) => onSetup((current) => withPhases(current, (value) => ({ ...value, start })))} />
            </Row>
            <Row label="Runs">
                <NumberInput label="Times the phases run" value={over?.repeat ?? 1} min={1} optional={false} unit="times" disabled={!canEdit}
                    onCommit={(repeat) => onSetup((current) => withPhases(current, (value) => ({ ...value, repeat: Math.max(1, Math.round(repeat!)) })))} />
            </Row>
            <ol className={FACT_LIST}>
                {phases.map((phase) => (
                    <PhaseItem key={phase.id} phase={phase} onChange={(edit) => change(phase.id, edit)}
                        onRemove={() => onSetup((current) => withPhases(current, (value) => ({ ...value, phases: value.phases.filter((item) => item.id !== phase.id) })))} />
                ))}
            </ol>
        </ListSection>
    );
}

function NewPhase({ onClose }: { onClose: () => void }) {
    const { onSetup } = useFacts();
    const [name, setName] = useState("");
    const [duration, setDuration] = useState<number>();
    return (
        <AddForm noun="phase" complete={!!name.trim() && !!duration && duration > 0} onClose={onClose} onAdd={() => {
            onSetup((setup) => withPhases(setup, (value) => ({ ...value, phases: [...value.phases, { id: slug(name, value.phases.map((item) => item.id)), duration_s: duration! }] })));
            onClose();
        }}>
            <Row label="Name" wide><DraftText label="Phase name" placeholder="overload" value={name} onChange={setName} /></Row>
            <Row label="Lasts" wide><DraftNumber label="Duration" unit="s" disabled={false} onChange={setDuration} /></Row>
        </AddForm>
    );
}

function PhaseItem({ phase, onChange, onRemove }: { phase: ThermalPhase; onChange: (edit: (phase: ThermalPhase) => ThermalPhase) => void; onRemove: () => void }) {
    const { setup, canEdit } = useFacts();
    const offered = offers(setup);
    const changes = changesOf(phase, offered);
    const left = offered.filter((item) => !changes.some((change) => change.key === item.key));
    const set = (key: string, value: number | undefined) => onChange((current) => withChange(current, key, value));
    const summary = changes.map((item) => `${item.label} ${item.value} ${item.unit}`).join(" · ") || "As the power tree";
    return (
        <FactItem name={phase.id} detail={formatSpan(phase.duration_s)} summary={summary} title={summary}>
            <Row label="Lasts">
                <NumberInput label={`${phase.id} duration`} value={phase.duration_s} min={0} optional={false} unit="s" disabled={!canEdit}
                    onCommit={(duration_s) => duration_s! > 0 && onChange((current) => ({ ...current, duration_s: duration_s! }))} />
            </Row>
            {changes.map((item) => (
                <Row key={item.key} label={item.label} aside={(
                    <Button variant="ghost" size="icon-xs" title="As the power tree" aria-label={`${item.label} as the power tree`} disabled={!canEdit} onClick={() => set(item.key, undefined)}><Trash2 aria-hidden /></Button>
                )}>
                    <NumberInput label={`${item.label} in ${phase.id}`} value={item.value} min={item.unit === "°C" ? undefined : 0} optional={false} unit={item.unit} disabled={!canEdit}
                        onCommit={(value) => set(item.key, value)} />
                </Row>
            ))}
            {canEdit && left.length > 0 && (
                <Row label="Change">
                    {/* Its key brings the picker back to its prompt after each pick. */}
                    <Choice key={changes.length} label={`Change in ${phase.id}`} value={undefined}
                        options={left.map((item): [string, string] => [item.key, item.label])} disabled={false}
                        onChange={(key) => set(key, left.find((item) => item.key === key)?.value ?? 0)} />
                </Row>
            )}
            {canEdit && <Button variant="ghost" size="xs" className="-ml-2" onClick={onRemove}><Trash2 aria-hidden /> Remove phase</Button>}
        </FactItem>
    );
}
