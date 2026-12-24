import { useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { LoadStep, PartBody, ThermalModel } from "../types";

import { useFacts } from "./fact-context";
import { Choice, DraftNumber, FactNumber, FactSection, MoreFacts, NumberInput, Row, SourceTag, useShared } from "./fact-fields";
import { padRefs } from "./thermal-model";
import { withFact, withFacts } from "./tree-facts";

/** Facts of a part on the tree: its current step, its heat and temperatures, its rating. */

/** A current step, of a load or a converter's input; saved once it has both a size and a rise time. */
export function StepFields({ step, factKey: key, label = "Step", rise = "ns" }: { step?: LoadStep; factKey: string; label?: string; rise?: "ns" | "µs" }) {
    const { canEdit, onSetup, missing } = useFacts();
    const [draft, setDraft] = useState<Partial<LoadStep>>(step ?? {});
    const saved = JSON.stringify(step);
    const [seen, setSeen] = useState(saved);
    if (seen !== saved) {
        setSeen(saved);
        // Emptying a field removes the step; what is left of it stays to be completed.
        if (step) setDraft(step);
    }
    const set = (field: keyof LoadStep, value: number | undefined) => {
        const { [field]: _old, ...rest } = draft;
        const next: Partial<LoadStep> = value === undefined ? rest : { ...rest, [field]: value };
        setDraft(next);
        const complete = next.amplitude_a && next.rise_time_s;
        if (complete || step) onSetup((setup) => withFact(setup, key, complete ? next : undefined));
    };
    const field = (name: keyof LoadStep, title: string, unit: string, scale = 1, min = 0) => (
        <Row label={title} facts={name === "from_a" ? [`${key}/from_a`] : [key]} missing={name !== "from_a" && draft[name] === undefined && missing.has(key)}>
            <div className="flex items-center gap-1">
                <NumberInput label={title} value={draft[name]} scale={scale} min={min} unit={unit} disabled={!canEdit} placeholder="Not set"
                    onCommit={(value) => set(name, value)} />
                <SourceTag keys={[key]} shown={name === "amplitude_a" && !!step} />
            </div>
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

/** What a part turns into heat and how hot it may get. `computed` is what the run uses while no heat is given. */
export function HeatFields({ component, computed }: { component: string; computed: string }) {
    const key = (field: string) => `part_facts/${component}/${field}`;
    return (
        <FactSection title="Heat">
            <FactNumber label="Heat" keys={[key("dissipation_w")]} unit="W" min={0} placeholder={computed} />
            <FactNumber label="Highest junction" keys={[key("max_junction_c")]} unit="°C" />
            <MoreFacts title="Case and thermal model" facts={["max_case_c", "body", "emissivity", "heat_capacity_j_per_k", "thermal"].map(key)}>
                <FactNumber label="Highest case" keys={[key("max_case_c")]} unit="°C" />
                <BodyFields factKey={key("body")} />
                <FactNumber label="Case emissivity" keys={[key("emissivity")]} unit="" min={0} max={1} />
                <FactNumber label="Heat capacity" keys={[key("heat_capacity_j_per_k")]} unit="J/K" min={0} placeholder="From its size" />
                <ThermalModelForm component={component} factKey={key("thermal")} />
            </MoreFacts>
        </FactSection>
    );
}

const SIDES: [keyof PartBody, string][] = [["x_mm", "Length"], ["y_mm", "Width"], ["height_mm", "Height"]];

/** The case's size, saved once all three sides are given. */
function BodyFields({ factKey }: { factKey: string }) {
    const { value } = useShared([factKey]);
    return <BodyEditor key={JSON.stringify(value) ?? ""} factKey={factKey} body={value as PartBody | undefined} />;
}

function BodyEditor({ factKey, body }: { factKey: string; body: PartBody | undefined }) {
    const { canEdit, onSetup, missing } = useFacts();
    const [draft, setDraft] = useState<Partial<PartBody>>(body ?? {});
    const set = (side: keyof PartBody, value: number | undefined) => {
        const next = { ...draft, [side]: value };
        setDraft(next);
        const complete = SIDES.every(([name]) => next[name]);
        if (complete || body) onSetup((setup) => withFact(setup, factKey, complete ? next : undefined));
    };
    return (
        <Row label="Case size, mm" facts={[factKey]} missing={missing.has(factKey)}>
            <div className="flex items-center gap-1">
                {SIDES.map(([side, name]) => (
                    <NumberInput key={side} label={`Case ${name.toLowerCase()}, mm`} value={draft[side]} min={0} narrow disabled={!canEdit} placeholder={name[0]} onCommit={(value) => set(side, value)} />
                ))}
                <SourceTag keys={[factKey]} shown={!!body} />
            </div>
        </Row>
    );
}

type ThermalKind = ThermalModel["kind"];
const KINDS: [ThermalKind, string][] = [["two-resistor", "Two resistances"], ["pad-resolved", "Per group of pads"]];

interface GroupDraft {
    id: number;
    pads: string;
    theta?: number;
}

const local = (ref: string) => ref.slice(ref.indexOf(":") + 1);

function ThermalModelForm({ component, factKey }: { component: string; factKey: string }) {
    const { value } = useShared([factKey]);
    return <ThermalModelEditor key={JSON.stringify(value) ?? ""} component={component} factKey={factKey} model={value as ThermalModel | undefined} />;
}

function ThermalModelEditor({ component, factKey, model }: { component: string; factKey: string; model: ThermalModel | undefined }) {
    const { board, canEdit, onSetup, missing } = useFacts();
    const part = local(component);
    const two = model?.kind === "two-resistor" ? model : undefined;
    const [kind, setKind] = useState<ThermalKind>(model?.kind ?? "two-resistor");
    const [jc, setJc] = useState(model?.theta_jc_k_per_w);
    const [jb, setJb] = useState(two?.theta_jb_k_per_w);
    const [sa, setSa] = useState(two?.theta_sa_k_per_w);
    const [groups, setGroups] = useState<GroupDraft[]>(model?.kind === "pad-resolved"
        ? model.groups.map((group, id) => ({ id, pads: group.pads.map((pad) => pad.slice(component.length + 1)).join(", "), theta: group.theta_k_per_w }))
        : [{ id: 0, pads: "" }]);
    const setGroup = (id: number, change: Partial<GroupDraft>) =>
        setGroups((current) => current.map((group) => (group.id === id ? { ...group, ...change } : group)));
    const complete = kind === "two-resistor" ? jc! > 0 && jb! > 0 && (sa === undefined || sa > 0) : (jc === undefined || jc > 0) && groups.length > 0 && groups.every((group) => group.pads.trim() && group.theta! > 0);
    const save = () => {
        try {
            const next: ThermalModel = kind === "two-resistor"
                ? { kind, theta_jc_k_per_w: jc!, theta_jb_k_per_w: jb!, ...(sa ? { theta_sa_k_per_w: sa } : {}) }
                : { kind, groups: groups.map((group) => ({ pads: padRefs(part, group.pads, board), theta_k_per_w: group.theta! })), ...(jc ? { theta_jc_k_per_w: jc } : {}) };
            onSetup((setup) => withFact(setup, factKey, next));
        } catch (error) {
            toast.error(error instanceof Error ? error.message : String(error));
        }
    };
    const resistance = (label: string, value: number | undefined, set: (value: number | undefined) => void) => (
        <Row label={label}>
            <DraftNumber label={label} value={value} unit="K/W" disabled={!canEdit} onChange={set} />
        </Row>
    );
    return (
        <form className="space-y-2 rounded-md border bg-background p-2" data-fact={factKey} onSubmit={(event) => { event.preventDefault(); if (complete) save(); }}>
            <Row label="Thermal model" missing={missing.has(factKey)}>
                <div className="flex items-center gap-1">
                    <Choice label="Thermal model" value={kind} options={KINDS} disabled={!canEdit} onChange={setKind} />
                    <SourceTag keys={[factKey]} shown={!!model} />
                </div>
            </Row>
            {resistance("Junction to case", jc, setJc)}
            {kind === "two-resistor" ? (
                <>
                    {resistance("Junction to board", jb, setJb)}
                    {resistance("Heatsink to air", sa, setSa)}
                </>
            ) : (
                <>
                    {groups.map((group) => (
                        <div key={group.id} className="flex items-center gap-1">
                            <Input className="h-7 min-w-0 flex-1 font-mono text-xs" aria-label="Pads" placeholder="Pads: 1, 2" value={group.pads} disabled={!canEdit}
                                onChange={(event) => setGroup(group.id, { pads: event.target.value })} />
                            <DraftNumber label="Resistance to these pads" value={group.theta} unit="K/W" disabled={!canEdit} placeholder=""
                                onChange={(theta) => setGroup(group.id, { theta })} />
                            <Button type="button" variant="ghost" size="icon-xs" title="Remove group" aria-label="Remove group" disabled={!canEdit}
                                onClick={() => setGroups((current) => current.filter((item) => item.id !== group.id))}>
                                <X className="size-3" aria-hidden />
                            </Button>
                        </div>
                    ))}
                    <Button type="button" variant="ghost" size="xs" disabled={!canEdit}
                        onClick={() => setGroups((current) => [...current, { id: Math.max(-1, ...current.map((item) => item.id)) + 1, pads: "" }])}>
                        <Plus aria-hidden /> Add group
                    </Button>
                </>
            )}
            <div className="flex gap-2">
                <Button type="submit" size="xs" disabled={!canEdit || !complete}>Save</Button>
                {model && <Button type="button" variant="ghost" size="xs" disabled={!canEdit}
                    onClick={() => onSetup((setup) => withFacts(setup, [factKey], undefined))}>Remove model</Button>}
            </div>
        </form>
    );
}

export function CurrentRating({ component, label = "Current rating" }: { component: string; label?: string }) {
    return <FactNumber label={label} keys={[`part_facts/${component}/max_current_a`]} unit="A" min={0} />;
}
