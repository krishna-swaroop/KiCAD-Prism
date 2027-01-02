import { useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { bodyInductance, seriesComponent, type SeriesInput } from "../pi/site-models";
import type { ComponentAssignment, LoadStep, PartBody, ThermalModel } from "../types";

import { useFacts } from "./fact-context";
import { Choice, FactNumber, FactSection, MoreFacts, NumberInput, Row, SourceTag, TextInput, useShared } from "./fact-fields";
import { partModelDraft, partModelOf, type PartModelDraft } from "./thermal-model";
import { isSteady, putFact, putProvenance, withFact, withSteadyCurrent } from "./tree-facts";

/** Facts of a part on the tree: its current step, its heat and temperatures, its rating. */

/** What is typed for a fact of several fields. Emptying one removes the fact; the others stay to be completed. */
function useDraft<T, D>(saved: T | undefined, draftOf: (saved: T | undefined) => D): [D, (draft: D) => void] {
    const [draft, setDraft] = useState(() => draftOf(saved));
    const text = JSON.stringify(saved);
    const [seen, setSeen] = useState(text);
    if (seen !== text) {
        setSeen(text);
        if (saved) setDraft(draftOf(saved));
    }
    return [draft, setDraft];
}

/** A current step, of a load or a converter's input; saved once it has both a size and a rise time, or a size of 0: a steady current. */
export function StepFields({ step, factKey: key, label = "Step", rise = "ns" }: { step?: LoadStep; factKey: string; label?: string; rise?: "ns" | "µs" }) {
    const { canEdit, setup, onSetup, missing } = useFacts();
    const steady = isSteady(setup, key);
    const [draft, setDraft] = useDraft<Partial<LoadStep>, Partial<LoadStep>>(step ?? (steady ? { amplitude_a: 0 } : undefined), (value) => value ?? {});
    const set = (field: keyof LoadStep, value: number | undefined) => {
        const { [field]: _old, ...rest } = draft;
        const next: Partial<LoadStep> = value === undefined ? rest : { ...rest, [field]: value };
        setDraft(next);
        if (next.amplitude_a === 0) {
            onSetup((current) => withSteadyCurrent(current, key));
            return;
        }
        const complete = next.amplitude_a && next.rise_time_s;
        if (complete || step || steady) onSetup((setup) => withFact(setup, key, complete ? next : undefined));
    };
    const field = (name: keyof LoadStep, title: string, unit: string, scale = 1, min = 0) => (
        <Row label={title} facts={name === "from_a" ? [`${key}/from_a`] : [key]} missing={name !== "from_a" && draft[name] === undefined && missing.has(key)}
            aside={name === "amplitude_a" && (step || steady) && <SourceTag keys={[key]} />}>
            <NumberInput label={title} value={draft[name]} scale={scale} min={min} unit={unit} disabled={!canEdit} placeholder="Not set"
                onCommit={(value) => set(name, value)} />
        </Row>
    );
    return (
        <>
            {field("amplitude_a", label, "A")}
            {field("rise_time_s", "Rise time", rise, rise === "ns" ? 1e9 : 1e6)}
            <MoreFacts facts={[`${key}/from_a`]}>{field("from_a", "Before the step", "A")}</MoreFacts>
        </>
    );
}

/** The resistance and inductance of a part that joins two rails; saved once both are known. */
export function SeriesFields({ component }: { component: string }) {
    const { setup, canEdit, onSetup, missing } = useFacts();
    const key = `components/${component}/model`;
    const ac = setup.components[component]?.model?.ac;
    const saved = ac?.kind === "series" ? { resistance_ohm: Number(ac.resistance_ohm), inductance_h: Number(ac.inductance_h) } : undefined;
    const [draft, setDraft] = useDraft<SeriesInput, Partial<SeriesInput>>(saved, (value) => value ?? { inductance_h: bodyInductance(component) });
    const set = (field: keyof SeriesInput, value: number | undefined) => {
        const next = { ...draft, [field]: value };
        setDraft(next);
        const { resistance_ohm, inductance_h } = next;
        const whole = resistance_ohm !== undefined && inductance_h !== undefined;
        if (!whole && !saved) return;
        onSetup((current) => {
            const changed = structuredClone(current);
            const item: ComponentAssignment | undefined = whole ? seriesComponent(component, { resistance_ohm, inductance_h }) : undefined;
            putFact(changed, `components/${component}`, item);
            putProvenance(changed, `components/${component}`, undefined);
            putProvenance(changed, key, item && { source: "user" });
            return changed;
        });
    };
    const field = (name: keyof SeriesInput, title: string, unit: string, scale: number) => (
        <Row label={title} facts={[key]} missing={draft[name] === undefined && missing.has(key)} aside={name === "resistance_ohm" && saved && <SourceTag keys={[key]} />}>
            <NumberInput label={title} value={draft[name]} scale={scale} min={0} unit={unit} disabled={!canEdit} placeholder="Not set" onCommit={(value) => set(name, value)} />
        </Row>
    );
    return <>{field("resistance_ohm", "Resistance", "mΩ", 1e3)}{field("inductance_h", "Inductance", "nH", 1e9)}</>;
}

/** What a part turns into heat and how hot it may get. `computed` is what the run uses while no heat is given. */
export function HeatFields({ component, computed, powerLabel = "Power" }: { component: string; computed: string; powerLabel?: string }) {
    const key = (field: string) => `part_facts/${component}/${field}`;
    return (
        <FactSection title="Heat">
            <FactNumber label={powerLabel} keys={[key("dissipation_w")]} unit="W" min={0} placeholder={computed} />
            <FactNumber label="Highest junction" keys={[key("max_junction_c")]} unit="°C" />
            <MoreFacts title="Case and thermal model" facts={["max_case_c", "body", "emissivity", "heat_capacity_j_per_k", "thermal"].map(key)}>
                <FactNumber label="Highest case" keys={[key("max_case_c")]} unit="°C" />
                <BodyFields key={`${component}:body`} factKey={key("body")} />
                <FactNumber label="Case emissivity" keys={[key("emissivity")]} unit="0–1" min={0} max={1} />
                <FactNumber label="Heat capacity" keys={[key("heat_capacity_j_per_k")]} unit="J/K" min={0} placeholder="From its size" />
                <ThermalModelFields key={`${component}:thermal`} component={component} factKey={key("thermal")} />
            </MoreFacts>
        </FactSection>
    );
}

const SIDES: [keyof PartBody, string][] = [["x_mm", "Length"], ["y_mm", "Width"], ["height_mm", "Height"]];

/** The case's size, saved once all three sides are given. */
function BodyFields({ factKey }: { factKey: string }) {
    const { canEdit, onSetup, missing } = useFacts();
    const body = useShared([factKey]).value as PartBody | undefined;
    const [draft, setDraft] = useDraft<PartBody, Partial<PartBody>>(body, (value) => value ?? {});
    const set = (side: keyof PartBody, value: number | undefined) => {
        const next = { ...draft, [side]: value };
        setDraft(next);
        const complete = SIDES.every(([name]) => next[name]);
        if (complete || body) onSetup((setup) => withFact(setup, factKey, complete ? next : undefined));
    };
    return SIDES.map(([side, name], k) => (
        <Row key={side} label={`Case ${name.toLowerCase()}`} facts={[factKey]} missing={draft[side] === undefined && missing.has(factKey)} aside={k === 0 && body && <SourceTag keys={[factKey]} />}>
            <NumberInput label={`Case ${name.toLowerCase()}`} value={draft[side]} min={0} unit="mm" disabled={!canEdit} placeholder="Not set" onCommit={(value) => set(side, value)} />
        </Row>
    ));
}

const KINDS: [ThermalModel["kind"], string][] = [["two-resistor", "Two resistances"], ["pad-resolved", "Per group of pads"]];

/** How far the junction is above the case and the board, saved once it is complete. */
function ThermalModelFields({ component, factKey }: { component: string; factKey: string }) {
    const { board, canEdit, onSetup, missing } = useFacts();
    const model = useShared([factKey]).value as ThermalModel | undefined;
    const [draft, setDraft] = useDraft(model, partModelDraft);
    const change = (part: Partial<PartModelDraft>) => {
        const next = { ...draft, ...part };
        setDraft(next);
        try {
            const value = partModelOf(next, component.slice(component.indexOf(":") + 1), board);
            // Another kind replaces the saved model only once it is complete.
            if (value || model?.kind === next.kind) onSetup((setup) => withFact(setup, factKey, value ?? undefined));
        } catch (error) {
            toast.error(error instanceof Error ? error.message : String(error));
        }
    };
    const resistance = (label: string, field: "jc" | "jb" | "sa", placeholder = "Not set") => (
        <Row label={label}>
            <NumberInput label={label} value={draft[field]} min={0} unit="K/W" disabled={!canEdit} placeholder={placeholder} onCommit={(value) => change({ [field]: value })} />
        </Row>
    );
    const setGroup = (at: number, part: Partial<PartModelDraft["groups"][number]>) => change({ groups: draft.groups.map((group, k) => (k === at ? { ...group, ...part } : group)) });
    return (
        <>
            <Row label="Thermal model" facts={[factKey]} missing={missing.has(factKey)} aside={model && <SourceTag keys={[factKey]} />}>
                <Choice label="Thermal model" value={draft.kind} options={KINDS} disabled={!canEdit}
                    onChange={(kind) => change({ kind, groups: kind === "pad-resolved" && !draft.groups.length ? [{ pads: "" }] : draft.groups })} />
            </Row>
            {draft.kind === "two-resistor" ? (
                <>
                    {resistance("Junction to case", "jc")}
                    {resistance("Junction to board", "jb")}
                    {resistance("Heatsink to air", "sa", "No heatsink")}
                </>
            ) : (
                <>
                    {draft.groups.map((group, k) => (
                        <Row key={k} label={<TextInput label="Pads" value={group.pads} disabled={!canEdit} placeholder="Pads: 1, 2" mono onCommit={(pads) => setGroup(k, { pads })} />} aside={(
                            <Button variant="ghost" size="icon-xs" title="Remove group" aria-label={`Remove group ${group.pads}`} disabled={!canEdit} onClick={() => change({ groups: draft.groups.filter((_group, at) => at !== k) })}>
                                <X aria-hidden />
                            </Button>
                        )}>
                            <NumberInput label={`Junction to pads ${group.pads}`} value={group.theta} min={0} unit="K/W" disabled={!canEdit} placeholder="Not set" onCommit={(theta) => setGroup(k, { theta })} />
                        </Row>
                    ))}
                    {canEdit && <Button variant="ghost" size="xs" className="-ml-2" onClick={() => setDraft({ ...draft, groups: [...draft.groups, { pads: "" }] })}><Plus aria-hidden /> Add group</Button>}
                    {resistance("Junction to case", "jc", "Optional")}
                </>
            )}
        </>
    );
}

export function CurrentRating({ component, label = "Current rating" }: { component: string; label?: string }) {
    return <FactNumber label={label} keys={[`part_facts/${component}/max_current_a`]} unit="A" min={0} />;
}

export function VoltageRating({ component, label = "Voltage rating" }: { component: string; label?: string }) {
    return <FactNumber label={label} keys={[`part_facts/${component}/max_voltage_v`]} unit="V" min={0} />;
}
