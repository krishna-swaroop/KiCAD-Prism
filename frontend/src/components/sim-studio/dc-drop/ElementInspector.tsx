import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Trash2, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { RegulatorEditor } from "../pi/regulator-editor";
import { withModelSource } from "../pi/site-models";
import { TargetEditor } from "../pi/target-editor";
import type { PiAcAnalysis, SimSetup } from "../types";

import { BOARD_ID, type BoardIndex, netLeaf } from "./board-index";
import { partItems, pickItems, type Candidates, type PickItem } from "./candidates";
import { useFactJump, useFacts } from "./fact-context";
import { FactNumber, FactSection, MissingDot, MoreFacts, NumberInput, Row } from "./fact-fields";
import { CurrentRating, HeatFields, StepFields } from "./part-facts";
import { filterItems, PickList, useListKeys } from "./pick-list";
import { ModelSource, RailCapacitors } from "./rail-capacitors";
import { dcAnalysis } from "./settings";
import { factKey, NEED_LABELS, type ElementPatch, type TreeElement } from "./power-tree-model";

type Props = {
    element: TreeElement;
    setup: SimSetup;
    board: BoardIndex | null;
    candidates: Candidates;
    canEdit: boolean;
    onPatch: (patch: ElementPatch) => void;
    onSolved: (solved: boolean) => void;
    onRemove: () => void;
    onClose: () => void;
};

const TITLES = { source: "Source", rail: "Rail", converter: "Converter", load: "Load" } as const;

/** The selected element: its part, net and rails, then every fact that belongs to it. Floats over the canvas. */
export function ElementInspector({ element, setup, board, candidates, canEdit, onPatch, onSolved, onRemove, onClose }: Props) {
    const rails = setup.rails.map((rail) => ({ id: rail.id, label: `${netLeaf(rail.net.slice(rail.net.indexOf(":") + 1))} · ${rail.voltage_v} V` }));
    // The kind's candidates, those on the element's rail first, then every part or net.
    const partRows = useMemo(() => partItems(element.kind, candidates, board, setup, element), [element, candidates, board, setup]);
    const netRows = useMemo(() => pickItems("rail", candidates, board, setup), [candidates, board, setup]);
    const railIdOf = (net?: string) => (net ? setup.rails.find((rail) => rail.net.slice(rail.net.indexOf(":") + 1) === net)?.id : undefined);
    // A picked part brings the rails it was offered with, where the element has none and the canvas has them.
    const pickPart = (item: PickItem) => {
        const { pick } = item;
        const patch: ElementPatch = { component: pick.component };
        if (element.kind === "converter") {
            if (!element.input_rail && railIdOf(pick.input_net)) patch.input_rail = railIdOf(pick.input_net);
            if (!element.output_rail && railIdOf(pick.output_net)) patch.output_rail = railIdOf(pick.output_net);
            if (pick.converter_kind) patch.values = { converter_kind: pick.converter_kind };
        } else if (!element.rail && railIdOf(pick.rail_net)) {
            patch.rail = railIdOf(pick.rail_net);
        }
        onPatch(patch);
    };

    const container = useRef<HTMLDivElement>(null);
    useFactJump(container, useFacts().focus);

    return (
        <div ref={container} aria-label={`${TITLES[element.kind]} inspector`}
            className="nowheel pointer-events-auto flex min-h-0 w-96 flex-col rounded-lg border bg-card/95 text-card-foreground shadow-md backdrop-blur">
            <header className="flex shrink-0 items-center gap-2 border-b px-3 py-2">
                <span className="text-sm font-semibold">{TITLES[element.kind]}</span>
                {element.pending && <Badge variant="warning" className="h-5 px-1.5 text-[10px]">Incomplete</Badge>}
                <span className="ml-auto" />
                {canEdit && (
                    <Button size="icon" variant="ghost" className="size-7" title="Remove (Delete)" aria-label="Remove element" onClick={onRemove}>
                        <Trash2 className="size-4" aria-hidden />
                    </Button>
                )}
                <Button size="icon" variant="ghost" className="size-7" title="Close (Esc)" aria-label="Close inspector" onClick={onClose}>
                    <X className="size-4" aria-hidden />
                </Button>
            </header>
            {/* Outside the scrolling part, so an open pick list is not clipped. */}
            <div className="relative z-10 shrink-0 space-y-2 p-3">
                {element.needs.length > 0 && (
                    <ul className="space-y-0.5 border border-warning/30 bg-warning/10 px-2 py-1.5 text-xs text-warning">
                        {element.needs.map((need) => <li key={need}>{NEED_LABELS[need]}</li>)}
                    </ul>
                )}
                {element.kind === "rail" ? (
                    <PickField label="Net" value={element.net} items={netRows} disabled={!canEdit}
                        onText={(net) => onPatch({ net })}
                        onPick={(item) => onPatch({ net: item.pick.net, ...(item.pick.voltage_v && element.values.voltage_v === undefined ? { values: { voltage_v: item.pick.voltage_v } } : {}) })} />
                ) : (
                    <PickField label="Part" value={element.component} items={partRows} disabled={!canEdit}
                        onText={(component) => onPatch({ component })} onPick={pickPart} />
                )}
                {element.kind === "converter" && (
                    <>
                        <RailField label="Input rail" value={element.input_rail} rails={rails} disabled={!canEdit} onCommit={(input_rail) => onPatch({ input_rail })} />
                        <RailField label="Output rail" value={element.output_rail} rails={rails} disabled={!canEdit} onCommit={(output_rail) => onPatch({ output_rail })} />
                        <Row label="Type">
                            <select aria-label="Type" className="h-7 w-full rounded-md border bg-background px-2 text-xs" disabled={!canEdit}
                                value={element.values.converter_kind ?? "switching"}
                                onChange={(event) => onPatch({ values: { converter_kind: event.target.value as "switching" | "linear" } })}>
                                <option value="switching">Switching (efficiency)</option>
                                <option value="linear">Linear (passes its current)</option>
                            </select>
                        </Row>
                    </>
                )}
                {(element.kind === "source" || element.kind === "load") && (
                    <RailField label="Rail" value={element.rail} rails={rails} disabled={!canEdit} onCommit={(rail) => onPatch({ rail })} />
                )}
                {element.pins.length > 0 && (
                    <p className="text-xs text-muted-foreground" title={element.pins.join(", ")} data-fact={`terminals/${element.id}/reference`}>
                        {element.pins.length} pad{element.pins.length === 1 ? "" : "s"}: {element.pins.slice(0, 6).map((pin) => pin.slice(pin.indexOf(":") + 1)).join(", ")}
                        {element.pins.length > 6 ? ", …" : ""}
                    </p>
                )}
                {element.pending && <PendingValues element={element} canEdit={canEdit} onPatch={onPatch} />}
            </div>
            {!element.pending && (
                <div className="themed-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto border-t p-3">
                    {element.kind === "rail" && <RailFacts element={element} onPatch={onPatch} onSolved={onSolved} />}
                    {element.kind === "load" && <LoadFacts element={element} />}
                    {element.kind === "converter" && <ConverterFacts element={element} />}
                    {element.kind === "source" && element.component && (
                        <>
                            <OutputImpedance component={`${BOARD_ID}:${element.component}`} />
                            <FactSection title="Rating"><CurrentRating component={`${BOARD_ID}:${element.component}`} /></FactSection>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

/** The values an element that is not in the setup yet can already hold. */
function PendingValues({ element, canEdit, onPatch }: { element: TreeElement; canEdit: boolean; onPatch: (patch: ElementPatch) => void }) {
    const { values, kind } = element;
    const field = (label: string, name: "voltage_v" | "current_a" | "efficiency", unit: string, scale = 1) => (
        <Row label={label}>
            <NumberInput label={label} value={values[name]} scale={scale} min={0} max={name === "efficiency" ? 100 : undefined} optional={false} unit={unit} disabled={!canEdit}
                onCommit={(value) => onPatch({ values: { [name]: value } })} />
        </Row>
    );
    if (kind === "rail") return field("Voltage", "voltage_v", "V");
    if (kind === "load") return field("Current", "current_a", "A");
    return kind === "converter" && values.converter_kind !== "linear" ? field("Efficiency", "efficiency", "%", 100) : null;
}

function RailFacts({ element, onPatch, onSolved }: { element: TreeElement; onPatch: (patch: ElementPatch) => void; onSolved: (solved: boolean) => void }) {
    const { setup, canEdit, missing } = useFacts();
    const key = (field: string) => factKey("rail", element.id, field);
    const solve = `analyses/${dcAnalysis(setup)?.id ?? "dc"}/rails/${element.id}`;
    return (
        <>
            <FactSection title="Voltage">
                <FactNumber label="Voltage" keys={[key("voltage_v")]} unit="V" min={0} optional={false} onCommit={(voltage_v) => onPatch({ values: { voltage_v } })} />
                <FactNumber label="Tolerance" keys={[key("tolerance_pct")]} unit="± %" min={0} />
                <FactNumber label="Ripple limit" keys={[key("limits/ripple_pct")]} unit="%" min={0} />
                <MoreFacts title="Drop and range" facts={["dc_drop_pct", "min_v", "max_v"].map((field) => key(`limits/${field}`))}>
                    <FactNumber label="DC drop limit" keys={[key("limits/dc_drop_pct")]} unit="%" min={0} placeholder={dropShare(element)} />
                    <FactNumber label="Lowest voltage" keys={[key("limits/min_v")]} unit="V" min={0} />
                    <FactNumber label="Highest voltage" keys={[key("limits/max_v")]} unit="V" min={0} />
                </MoreFacts>
                <label className="flex items-center gap-2 text-xs" data-fact={solve}>
                    <input type="checkbox" checked={element.solved ?? false} disabled={!canEdit} onChange={(event) => onSolved(event.target.checked)} />
                    Solve this rail
                    {missing.has(solve) && <MissingDot />}
                </label>
            </FactSection>
            <FactSection title="Capacitors">{element.net && <RailCapacitors key={element.net} net={element.net} />}</FactSection>
        </>
    );
}

/** The drop allowed while no share is given: what the tolerance leaves after the ripple. */
function dropShare({ values }: TreeElement): string {
    if (values.tolerance_pct === undefined) return "Not set";
    return String(+Math.max(values.tolerance_pct - (values.ripple_pct ?? 0), 0).toPrecision(4));
}

function LoadFacts({ element }: { element: TreeElement }) {
    const { setup, canEdit, onSetup } = useFacts();
    const load = setup.loads.find((item) => item.id === element.id);
    if (!load) return null;
    const component = load.component;
    const current = factKey("load", load.id, "current_a");
    const volts = setup.rails.find((rail) => rail.id === load.rail)?.voltage_v;
    const analysis = setup.analyses.find((item): item is PiAcAnalysis => item.kind === "pi-ac" && item.loads.some((entry) => entry.id === load.id));
    const own = analysis?.loads.find((entry) => entry.id === load.id)?.target;
    const target = setup.targets?.find((item) => item.id === own) ?? null;
    return (
        <>
            <FactSection title="Current">
                {/* 0 A is a placeholder until someone says it is so. */}
                <FactNumber label="Steady" keys={[current]} unit="A" min={0} optional={false} unset={load.current_a === 0 && !setup.provenance?.[current]} />
                <StepFields step={load.step} factKey={factKey("load", load.id, "step")} />
                {component && (
                    <MoreFacts title="Rating" facts={[`part_facts/${component}/max_current_a`]}><CurrentRating component={component} /></MoreFacts>
                )}
            </FactSection>
            {component && <HeatFields component={component} computed={load.current_a > 0 && volts ? String(+(volts * load.current_a).toPrecision(3)) : "Not set"} />}
            {analysis && (
                <MoreFacts title="Own impedance target" facts={[]}>
                    <TargetEditor key={JSON.stringify(target)} analysis={analysis} loadId={load.id} target={target} canEdit={canEdit} onSetup={onSetup} />
                </MoreFacts>
            )}
        </>
    );
}

function ConverterFacts({ element }: { element: TreeElement }) {
    const { setup } = useFacts();
    const converter = setup.converters.find((item) => item.id === element.id);
    if (!converter) return null;
    const key = (field: string) => factKey("converter", converter.id, field);
    const output = setup.sources.find((item) => item.id === converter.output_source);
    // The whole output current passes through the parts its terminal stands at.
    const series = [...new Set((setup.terminals.find((item) => item.id === output?.terminal)?.positive ?? []).map((pin) => pin.slice(0, pin.indexOf("."))))]
        .filter((ref) => ref !== converter.component);
    return (
        <>
            <FactSection title="Conversion">
                {converter.kind === "linear" ? (
                    <FactNumber label="Quiescent" keys={[key("quiescent_current_a")]} unit="mA" scale={1000} min={0} />
                ) : (
                    <>
                        <FactNumber label="Efficiency" keys={[key("efficiency")]} unit="%" scale={100} min={1} max={100} />
                        <FactNumber label="Switching" keys={[key("switching_hz")]} unit="kHz" scale={1e-3} min={0} />
                        <FactNumber label="Loop limit" keys={[key("max_loop_inductance_h")]} unit="nH" scale={1e9} min={0} placeholder="Optional" />
                    </>
                )}
                <StepFields step={converter.input_step} factKey={key("input_step")} label="Input step" rise="µs" />
                {series.map((ref) => <CurrentRating key={ref} component={ref} label={`${ref.slice(ref.indexOf(":") + 1)} rating`} />)}
            </FactSection>
            <OutputImpedance component={converter.component} />
            <HeatFields component={converter.component} computed="From its loss" />
        </>
    );
}

/** The output impedance of a regulator or an input supply. */
function OutputImpedance({ component }: { component: string }) {
    const { setup, canEdit, onSetup, missing } = useFacts();
    const item = setup.components[component];
    const key = `components/${component}/model`;
    return (
        <div data-fact={key}>
            <FactSection title="Output impedance" aside={missing.has(key) && <MissingDot />}>
                <ModelSource source={item?.source} hasModel={!!item?.model} onChange={(source) => onSetup((current) => withModelSource(current, [component], source))} />
                <RegulatorEditor key={JSON.stringify(item?.model?.ac)} part={component.slice(component.indexOf(":") + 1)} ac={item?.model?.ac} boardId={BOARD_ID}
                    canEdit={canEdit} onSave={onSetup} />
            </FactSection>
        </div>
    );
}

/**
 * A part or net field with the board's candidates under it (`PickList`):
 * typing filters them, arrows and Enter or a click pick one, and a value
 * typed by hand still commits on Enter or blur.
 */
function PickField({ label, value, items, disabled, onText, onPick }: {
    label: string;
    value?: string;
    items: PickItem[];
    disabled: boolean;
    onText: (value: string) => void;
    onPick: (item: PickItem) => void;
}) {
    const id = useId();
    const [text, setText] = useState(value ?? "");
    const [open, setOpen] = useState(false);
    useEffect(() => { setText(value ?? ""); }, [value]);
    // Unfiltered while the field still shows its value.
    const shown = useMemo(() => filterItems(items, text.trim() === (value ?? "") ? "" : text), [items, text, value]);
    const commitText = () => {
        const next = text.trim();
        setOpen(false);
        if (next && next !== value) onText(next);
        else setText(value ?? "");
    };
    const pick = (item: PickItem) => {
        setOpen(false);
        setText(item.title);
        onPick(item);
    };
    const keys = useListKeys(shown.length, (index) => pick(shown[index]), () => { setOpen(false); setText(value ?? ""); });
    return (
        <Row label={label} htmlFor={id}>
            <div className="relative">
                <Input id={id} role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list"
                    className="h-7 font-mono text-xs" value={text} disabled={disabled} autoComplete="off"
                    placeholder={`Pick a ${label.toLowerCase()}`}
                    onFocus={() => setOpen(true)}
                    onChange={(event) => { setText(event.target.value); setOpen(true); }}
                    onKeyDown={(event) => {
                        if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) { setOpen(true); return; }
                        if (event.key === "Enter" && (!open || !shown.length)) { event.preventDefault(); commitText(); return; }
                        if (open) keys.onKeyDown(event);
                    }}
                    onBlur={() => { if (open) commitText(); }} />
                {open && (
                    <PickList id={`${id}-list`} items={shown} active={keys.active} onActive={keys.setActive} onPick={pick}
                        className="absolute right-0 top-full z-popover mt-1 w-72" />
                )}
            </div>
        </Row>
    );
}

function RailField({ label, value, rails, disabled, onCommit }: {
    label: string;
    value?: string;
    rails: { id: string; label: string }[];
    disabled: boolean;
    onCommit: (value: string) => void;
}) {
    const id = useId();
    return (
        <Row label={label} htmlFor={id}>
            <select id={id} className="h-7 w-full rounded-md border bg-background px-2 text-xs" disabled={disabled}
                value={value ?? ""} onChange={(event) => event.target.value && onCommit(event.target.value)}>
                <option value="">Not connected</option>
                {rails.map((rail) => <option key={rail.id} value={rail.id}>{rail.label}</option>)}
            </select>
        </Row>
    );
}
