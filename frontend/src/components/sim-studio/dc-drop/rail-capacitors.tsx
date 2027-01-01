import { useState } from "react";

import { ModelEditor } from "../pi/model-editor";
import { modelLabel, withDerating, withModel, withModelSource, type Derating } from "../pi/site-models";
import type { ComponentAssignment } from "../types";

import { BOARD_ID, type CapacitorGroup } from "./board-index";
import { useFacts } from "./fact-context";
import { Choice, FACT_LIST, FactItem, FactNumber, MoreFacts, Row } from "./fact-fields";
import { PointsEditor, type PointColumn } from "./points-editor";

const LEFT: PointColumn = { label: "Capacitance left", unit: "% left", scale: 100 };

const ALL = "all";
const FIELDS = ["max_voltage_v", "max_ripple_current_a"] as const;
const keysOf = (ref: string) => [`components/${ref}/model`, `components/${ref}/model/derating`, ...FIELDS.map((field) => `part_facts/${ref}/${field}`)];

/** The capacitors between a rail and ground, like ones together: their models, derating and ratings. */
export function RailCapacitors({ net }: { net: string }) {
    const { board } = useFacts();
    const groups = board?.capacitorsOn(net) ?? [];
    if (!groups.length) return <p className="text-xs text-muted-foreground">No capacitors to ground</p>;
    return (
        <ul className={FACT_LIST}>
            {groups.map((group) => <CapacitorItem key={`${group.value}:${group.footprint}`} group={group} />)}
        </ul>
    );
}

function CapacitorItem({ group }: { group: CapacitorGroup }) {
    const { setup } = useFacts();
    const refs = group.parts.map((part) => `${BOARD_ID}:${part}`);
    const keys = new Set(refs.flatMap(keysOf));
    const labels = new Set(refs.map((ref) => stateOf(setup.components[ref])));
    return (
        <FactItem name={group.value || "No value"} detail={group.parts.length > 1 ? `×${group.parts.length}` : group.parts[0]} summary={labels.size > 1 ? "Mixed" : [...labels][0]}
            title={group.parts.join(", ")} holds={(key) => keys.has(key)}>
            <CapacitorFields group={group} refs={refs} />
        </FactItem>
    );
}

function stateOf(item: ComponentAssignment | undefined): string {
    if (item?.source === "ignored") return "Left open";
    return item?.model?.ac ? modelLabel(item.model) : "No model";
}

function CapacitorFields({ group, refs }: { group: CapacitorGroup; refs: string[] }) {
    const { projectId, setup, canEdit, onSetup } = useFacts();
    const [scope, setScope] = useState(ALL);
    const targets = scope === ALL ? refs : refs.filter((ref) => ref === scope);
    const items = targets.map((ref) => setup.components[ref]);
    const alike = items.every((item) => JSON.stringify(item?.model) === JSON.stringify(items[0]?.model));
    const model = (alike && items[0]?.model) || null;
    const source = items.every((item) => item?.source === items[0]?.source) ? items[0]?.source : undefined;
    const facts = (field: string) => targets.map((ref) => `components/${ref}/${field}`);
    return (
        <>
            {refs.length > 1 && (
                <Row label="Applies to">
                    <Choice label="Applies to" value={scope} disabled={false} onChange={setScope}
                        options={[[ALL, `All ${refs.length}`], ...refs.map((ref, index): [string, string] => [ref, group.parts[index]])]} />
                </Row>
            )}
            <div data-fact={facts("model").join(" ")} className="space-y-2">
                <ModelSource source={source} hasModel={items.some((item) => item?.model)} leaveOpen
                    onChange={(next) => onSetup((current) => withModelSource(current, targets, next))} />
                {source !== "ignored" && (
                    <ModelEditor key={`${scope}:${JSON.stringify(model?.ac)}`} projectId={projectId} model={model} value={group.value} canEdit={canEdit}
                        onModel={(next) => onSetup((current) => withModel(current, targets, next))} />
                )}
            </div>
            {source !== "ignored" && items.every((item) => item?.model?.ac) && (
                <div data-fact={facts("model/derating").join(" ")}>
                    <MoreFacts title="Derating" facts={facts("model/derating")}>
                        <PointsEditor key={`v:${scope}:${JSON.stringify(model?.derating?.dc_bias)}`} title="DC bias" columns={[{ label: "DC bias", unit: "V" }, LEFT]} points={(model?.derating?.dc_bias ?? []).map(({ v, c_ratio }) => [v, c_ratio])}
                            onSave={(points) => onSetup((current) => withDerating(current, targets, { dc_bias: points.map(([v, c_ratio]) => ({ v, c_ratio })) }))} />
                        <PointsEditor key={`t:${scope}:${JSON.stringify(model?.derating?.temperature)}`} title="Temperature" columns={[{ label: "Temperature", unit: "°C" }, LEFT]} points={(model?.derating?.temperature ?? []).map(({ t_c, c_ratio }) => [t_c, c_ratio])}
                            onSave={(points) => onSetup((current) => withDerating(current, targets, { temperature: points.map(([t_c, c_ratio]) => ({ t_c, c_ratio })) } satisfies Derating))} />
                    </MoreFacts>
                </div>
            )}
            <FactNumber label="Voltage rating" keys={targets.map((ref) => `part_facts/${ref}/max_voltage_v`)} unit="V" min={0} />
            <FactNumber label="Ripple rating" keys={targets.map((ref) => `part_facts/${ref}/max_ripple_current_a`)} unit="A rms" min={0} />
        </>
    );
}

/** Where an electrical model came from; a capacitor can also be left open in the run. */
export function ModelSource({ source, hasModel, leaveOpen, onChange }: {
    source: ComponentAssignment["source"] | undefined;
    hasModel: boolean;
    leaveOpen?: boolean;
    onChange: (source: ComponentAssignment["source"]) => void;
}) {
    const { canEdit } = useFacts();
    const options: [ComponentAssignment["source"], string][] = [
        ...(hasModel ? [["override", "Entered here"], ["component-db", "Component library"], ["assumed", "Assumed"]] as [ComponentAssignment["source"], string][] : []),
        ...(leaveOpen ? [["ignored", "Left open"]] as [ComponentAssignment["source"], string][] : []),
    ];
    if (!options.length) return null;
    return (
        <Row label="Model source">
            <Choice label="Model source" value={source} options={options} disabled={!canEdit} placeholder="No model" onChange={onChange} />
        </Row>
    );
}
