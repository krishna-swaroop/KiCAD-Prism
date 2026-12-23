import { useState } from "react";
import { ChevronRight, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

import { ModelEditor } from "../pi/model-editor";
import { modelLabel, withDerating, withModel, withModelSource, type Derating } from "../pi/site-models";
import type { ComponentAssignment } from "../types";

import { BOARD_ID, type CapacitorGroup } from "./board-index";
import { useFacts } from "./fact-context";
import { Choice, DraftNumber, FactNumber, MissingDot, MoreFacts, Row } from "./fact-fields";

const ALL = "all";
const FIELDS = ["max_voltage_v", "max_ripple_current_a"] as const;
const keysOf = (ref: string) => [`components/${ref}/model`, `components/${ref}/model/derating`, ...FIELDS.map((field) => `part_facts/${ref}/${field}`)];

/** The capacitors between a rail and ground, like ones together: their models, derating and ratings. */
export function RailCapacitors({ net }: { net: string }) {
    const { board } = useFacts();
    const groups = board?.capacitorsOn(net) ?? [];
    if (!groups.length) return <p className="text-xs text-muted-foreground">No capacitors to ground</p>;
    return (
        <ul className="divide-y rounded-md border">
            {groups.map((group) => <CapacitorRow key={`${group.value}:${group.footprint}`} group={group} />)}
        </ul>
    );
}

function CapacitorRow({ group }: { group: CapacitorGroup }) {
    const { setup, focus, missing } = useFacts();
    const refs = group.parts.map((part) => `${BOARD_ID}:${part}`);
    const keys = new Set(refs.flatMap(keysOf));
    const holds = (key: string) => keys.has(key);
    const wanted = focus && holds(focus.key) ? focus.seq : null;
    const [open, setOpen] = useState(wanted !== null);
    const [seen, setSeen] = useState(wanted);
    if (wanted !== null && wanted !== seen) {
        setSeen(wanted);
        setOpen(true);
    }
    const labels = new Set(refs.map((ref) => stateOf(setup.components[ref])));
    return (
        <li>
            <Collapsible open={open} onOpenChange={setOpen}>
                <CollapsibleTrigger asChild>
                    <button type="button" className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-xs hover:bg-muted" title={group.parts.join(", ")}>
                        <ChevronRight className={cn("size-3 shrink-0 text-muted-foreground transition-transform", open && "rotate-90")} aria-hidden />
                        <span className="shrink-0 font-medium">{group.value || "No value"}</span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">{group.parts.length > 1 ? `×${group.parts.length}` : group.parts[0]}</span>
                        <span className="min-w-0 flex-1 truncate text-right text-muted-foreground">{labels.size > 1 ? "Mixed" : [...labels][0]}</span>
                        {[...missing].some(holds) && <MissingDot />}
                    </button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-2 border-t bg-muted/30 p-2">
                    <CapacitorFields group={group} refs={refs} />
                </CollapsibleContent>
            </Collapsible>
        </li>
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
                        <DeratingPoints key={`v:${scope}:${JSON.stringify(model?.derating?.dc_bias)}`} title="DC bias" unit="V" points={(model?.derating?.dc_bias ?? []).map(({ v, c_ratio }) => [v, c_ratio])}
                            onSave={(points) => onSetup((current) => withDerating(current, targets, { dc_bias: points.map(([v, c_ratio]) => ({ v, c_ratio })) }))} />
                        <DeratingPoints key={`t:${scope}:${JSON.stringify(model?.derating?.temperature)}`} title="Temperature" unit="°C" points={(model?.derating?.temperature ?? []).map(({ t_c, c_ratio }) => [t_c, c_ratio])}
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

interface PointDraft {
    id: number;
    at?: number;
    ratio?: number;
}

/** A curve of capacitance left: pairs of the bias or temperature and a share. */
function DeratingPoints({ title, unit, points, onSave }: {
    title: string;
    unit: string;
    points: [number, number][];
    onSave: (points: [number, number][]) => void;
}) {
    const { canEdit } = useFacts();
    const [rows, setRows] = useState<PointDraft[]>(() => points.map(([at, ratio], id) => ({ id, at, ratio })));
    const set = (id: number, change: Partial<PointDraft>) => setRows((current) => current.map((row) => (row.id === id ? { ...row, ...change } : row)));
    const complete = rows.every((row) => row.at !== undefined && row.ratio !== undefined && row.ratio > 0);
    const next = rows.map((row): [number, number] => [row.at!, row.ratio!]).sort((a, b) => a[0] - b[0]);
    const changed = JSON.stringify(next) !== JSON.stringify(points);
    return (
        <form className="space-y-1" onSubmit={(event) => { event.preventDefault(); if (complete && changed) onSave(next); }}>
            <div className="flex items-center gap-2 text-xs">
                <span className="flex-1 text-muted-foreground">{title}</span>
                <Button type="button" variant="ghost" size="xs" disabled={!canEdit}
                    onClick={() => setRows((current) => [...current, { id: Math.max(-1, ...current.map((row) => row.id)) + 1 }])}>
                    <Plus aria-hidden /> Point
                </Button>
                {(changed || rows.length > 0) && <Button type="submit" size="xs" disabled={!canEdit || !complete || !changed}>Save</Button>}
            </div>
            {rows.map((row) => (
                <div key={row.id} className="flex items-center gap-1">
                    <DraftNumber label={title} value={row.at} unit={unit} disabled={!canEdit} placeholder="" onChange={(at) => set(row.id, { at })} />
                    <DraftNumber label="Capacitance left" value={row.ratio} scale={100} unit="% left" disabled={!canEdit} placeholder="" onChange={(ratio) => set(row.id, { ratio })} />
                    <Button type="button" variant="ghost" size="icon-xs" title="Remove point" aria-label="Remove point" disabled={!canEdit}
                        onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))}>
                        <X className="size-3" aria-hidden />
                    </Button>
                </div>
            ))}
        </form>
    );
}
