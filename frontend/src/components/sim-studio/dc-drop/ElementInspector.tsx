import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Trash2, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { CheckChip } from "../signoff/check-state";
import type { SignoffCheck } from "../signoff/signoff-model";
import { RegulatorEditor } from "../pi/regulator-editor";
import { joiningKind, withModelSource } from "../pi/site-models";
import { TargetEditor } from "../pi/target-editor";
import type { ConfirmedWarning, Converter, Efficiency, PiAcAnalysis, SetupWarning, SimSetup, Source, WarningLink } from "../types";

import { BOARD_ID, type BoardIndex, netLeaf } from "./board-index";
import { partItems, pickItems, type Candidates, type PickItem } from "./candidates";
import { EfficiencyFields } from "./efficiency-fields";
import { useFactJump, useFacts } from "./fact-context";
import { Choice, FactNumber, FactSection, MissingDot, MoreFacts, NumberInput, Row, SourceTag } from "./fact-fields";
import { CurrentRating, HeatFields, SeriesFields, StepFields, VoltageRating } from "./part-facts";
import { filterItems, PickList, useListKeys } from "./pick-list";
import { ModelSource, RailCapacitors } from "./rail-capacitors";
import { dcAnalysis } from "./settings";
import { factKey, NEED_LABELS, netOf, withSense, type ElementPatch, type TreeElement } from "./power-tree-model";
import { ConfirmedWarningsSection, WarningRow } from "./WarningRow";

type Props = {
    element: TreeElement;
    setup: SimSetup;
    board: BoardIndex | null;
    candidates: Candidates;
    canEdit: boolean;
    checks: SignoffCheck[];
    warnings?: SetupWarning[];
    confirmedWarnings?: ConfirmedWarning[];
    onSecondary?: (link: WarningLink) => void;
    onCheck: (check: SignoffCheck) => void;
    onPatch: (patch: ElementPatch) => void;
    onSolved: (solved: boolean) => void;
    onRemove: () => void;
    onClose: () => void;
};

const TITLES = { source: "Source", rail: "Rail", converter: "Converter", load: "Load" } as const;
const NO_WARNINGS: SetupWarning[] = [];
const NO_CONFIRMED: ConfirmedWarning[] = [];

/** The selected element: its part, net and rails, then every fact that belongs to it. Floats over the canvas. */
export function ElementInspector({ element, setup, board, candidates, canEdit, checks, warnings = NO_WARNINGS, confirmedWarnings = NO_CONFIRMED, onSecondary, onCheck, onPatch, onSolved, onRemove, onClose }: Props) {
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

    const hasError = warnings.some((item) => item.severity === "error");

    return (
        <div ref={container} aria-label={`${TITLES[element.kind]} inspector`}
            className="nowheel pointer-events-auto flex max-h-full min-h-0 w-96 flex-col overflow-hidden rounded-lg border bg-card/95 text-card-foreground shadow-md backdrop-blur">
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
            <div className="themed-scrollbar min-h-0 flex-1 overflow-y-auto">
                {checks.length > 0 && (
                    <div className="flex flex-wrap gap-1 border-b px-3 py-2">
                        {checks.map((check) => <CheckChip key={check.question} check={check} onOpen={() => onCheck(check)} />)}
                    </div>
                )}
                {warnings.length > 0 && (
                    <ul
                        className={cn("space-y-2 border-b px-3 py-2 text-xs", hasError ? "bg-destructive/10" : "bg-warning/10")}
                        aria-label="Element warnings"
                    >
                        {warnings.map((warning) => (
                            <WarningRow
                                key={warning.key}
                                warning={warning}
                                onSecondary={warning.secondary?.node === element.node ? undefined : onSecondary}
                            />
                        ))}
                    </ul>
                )}
                <ConfirmedWarningsSection items={confirmedWarnings} compact />
                <div className="relative z-10 space-y-2 p-3">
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
                            <Row label="Type" facts={[factKey("converter", element.id, "kind")]} wide>
                                <Choice<"switching" | "linear"> label="Type" value={element.values.converter_kind ?? "switching"} disabled={!canEdit}
                                    options={[["switching", "Switching (efficiency)"], ["linear", "Linear (passes its current)"]]}
                                    onChange={(converter_kind) => onPatch({ values: { converter_kind } })} />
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
                    <div className="space-y-3 border-t p-3">
                        {element.kind === "rail" && <RailFacts element={element} onPatch={onPatch} onSolved={onSolved} />}
                        {element.kind === "load" && <LoadFacts element={element} />}
                        {element.kind === "converter" && <ConverterFacts element={element} board={board} />}
                        {element.kind === "source" && element.component && (
                            <>
                                <OutputImpedance component={`${BOARD_ID}:${element.component}`} />
                                <FactSection title="Rating">
                                    <CurrentRating component={`${BOARD_ID}:${element.component}`} />
                                    <VoltageRating component={`${BOARD_ID}:${element.component}`} />
                                </FactSection>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

/** A single number; efficiency curves have their own editor. */
const single = (value: number | Efficiency | undefined) => (typeof value === "number" ? value : undefined);

/** The values an element that is not in the setup yet can already hold. */
function PendingValues({ element, canEdit, onPatch }: { element: TreeElement; canEdit: boolean; onPatch: (patch: ElementPatch) => void }) {
    const { values, kind } = element;
    const field = (label: string, name: "voltage_v" | "current_a" | "efficiency", unit: string, scale = 1) => (
        <Row label={label} wide>
            <NumberInput label={label} value={single(values[name])} scale={scale} min={0} max={name === "efficiency" ? 100 : undefined} optional={false} unit={unit} disabled={!canEdit}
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
                    <Checkbox checked={element.solved ?? false} disabled={!canEdit} onCheckedChange={(value) => onSolved(value === true)} />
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
    let partWatts = 0;
    let loadCount = 0;
    if (component) {
        const railVolts = new Map(setup.rails.map((rail) => [rail.id, rail.voltage_v]));
        for (const item of setup.loads) {
            if (item.component !== component) continue;
            loadCount += 1;
            if (item.current_a > 0) partWatts += item.current_a * (railVolts.get(item.rail) ?? 0);
        }
    }
    const powerLabel = component && loadCount > 1 ? `Power, ${component.slice(component.indexOf(":") + 1)} total` : "Power";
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
                    <MoreFacts title="Rating" facts={[`part_facts/${component}/max_current_a`, `part_facts/${component}/max_voltage_v`]}>
                        <CurrentRating component={component} />
                        <VoltageRating component={component} />
                    </MoreFacts>
                )}
            </FactSection>
            {component && <HeatFields component={component} computed={partWatts > 0 ? String(+partWatts.toPrecision(3)) : "Not set"} powerLabel={powerLabel} />}
            {analysis && (
                <FactSection title="Impedance">
                    <MoreFacts title="Own target" facts={[]}>
                        <TargetEditor key={JSON.stringify(target)} analysis={analysis} loadId={load.id} target={target} canEdit={canEdit} onSetup={onSetup} />
                    </MoreFacts>
                </FactSection>
            )}
        </>
    );
}

function ConverterFacts({ element, board }: { element: TreeElement; board: BoardIndex | null }) {
    const { setup } = useFacts();
    const converter = setup.converters.find((item) => item.id === element.id);
    if (!converter) return null;
    const key = (field: string) => factKey("converter", converter.id, field);
    const output = setup.sources.find((item) => item.id === converter.output_source);
    // The whole output current passes through the parts its terminal stands at.
    const series = [...new Set((setup.terminals.find((item) => item.id === output?.terminal)?.positive ?? []).map((pin) => pin.slice(0, pin.indexOf("."))))]
        .filter((ref) => ref !== converter.component);
    const volts = (id?: string) => Math.abs(setup.rails.find((rail) => rail.id === id)?.voltage_v ?? 0);
    const switching = converter.kind !== "linear";
    // Its inductor and control loop then say how it holds the rail; a measured impedance goes before them.
    const stepsDown = switching && volts(converter.input_rail) > volts(output?.rail);
    if (!switching && joiningKind(converter.component)) return <JoiningFacts converter={converter} parts={[converter.component, ...series]} />;
    return (
        <>
            <FactSection title="Conversion">
                {switching
                    ? <EfficiencyFields key={converter.id} factKey={key("efficiency")} inputV={volts(converter.input_rail)} />
                    : <FactNumber label="Quiescent" keys={[key("quiescent_current_a")]} unit="mA" scale={1000} min={0} />}
                <FactNumber label="Current rating" keys={[key("max_output_current_a")]} unit="A" min={0} />
                {series.map((ref) => <CurrentRating key={ref} component={ref} label={`${ref.slice(ref.indexOf(":") + 1)} rating`} />)}
                <StepFields step={converter.input_step} factKey={key("input_step")} label="Input step" rise="µs" />
            </FactSection>
            <FactSection title="Regulation">
                {output && <SenseField source={output} board={board} />}
                {switching && <FactNumber label="Switching" keys={[key("switching_hz")]} unit="kHz" scale={1e-3} min={0} />}
                {stepsDown && (
                    <>
                        <FactNumber label="Output inductor" keys={[key("output_inductance_h")]} unit="µH" scale={1e6} min={0} />
                        <FactNumber label="Control bandwidth" keys={[key("control_bandwidth_hz")]} unit="kHz" scale={1e-3} min={0}
                            placeholder={converter.switching_hz ? String(+(converter.switching_hz * 1e-4).toPrecision(3)) : "Not set"} />
                    </>
                )}
                {switching && <FactNumber label="Loop limit" keys={[key("max_loop_inductance_h")]} unit="nH" scale={1e9} min={0} placeholder="Optional" />}
                {stepsDown && (
                    <MoreFacts title="Measured output impedance" facts={[`components/${converter.component}/model`]}><ImpedanceFields component={converter.component} /></MoreFacts>
                )}
            </FactSection>
            {!stepsDown && <OutputImpedance component={converter.component} />}
            <HeatFields component={converter.component} computed="From its loss" />
        </>
    );
}

/** A part that only joins two rails, and those beside it: a shunt, a fuse, a 0 Ω resistor. */
function JoiningFacts({ converter, parts }: { converter: Converter; parts: string[] }) {
    return (
        <>
            {parts.map((ref, k) => (
                <FactSection key={ref} title={parts.length > 1 ? ref.slice(ref.indexOf(":") + 1) : "Series part"}>
                    <SeriesFields key={ref} component={ref} />
                    {k === 0 ? <FactNumber label="Current rating" keys={[factKey("converter", converter.id, "max_output_current_a")]} unit="A" min={0} /> : <CurrentRating component={ref} />}
                </FactSection>
            ))}
            <HeatFields component={converter.component} computed="From its resistance" />
        </>
    );
}

const AT_OUTPUT = "Its output";

/** Where a converter regulates the voltage of its rail. */
function SenseField({ source, board }: { source: Source; board: BoardIndex | null }) {
    const { setup, canEdit, onSetup } = useFacts();
    const key = factKey("source", source.id, "sense_terminal");
    const net = netOf(setup.rails.find((rail) => rail.id === source.rail)?.net ?? "");
    const regulator = source.component ? netOf(source.component) : "";
    const points = useMemo(() => (board && net ? board.sensePoints(regulator, net) : []), [board, net, regulator]);
    const pin = setup.terminals.find((item) => item.id === source.sense_terminal)?.positive[0];
    const loads = new Set(setup.loads.flatMap((load) => (load.rail === source.rail && load.component ? [netOf(load.component)] : [])));
    const items = [
        { key: "output", title: AT_OUTPUT, group: "" },
        ...["Feedback divider", "Loads", "Other parts"].flatMap((group, rank) => points.flatMap((point) => ((point.feedback ? 0 : loads.has(point.part) ? 1 : 2) === rank
            ? [{ key: point.part, title: point.part, meta: board?.parts.get(point.part)?.value, group }] : []))),
    ].map((item): PickItem => ({ ...item, pick: { kind: "source" } }));
    const pick = (part: string) => {
        const point = points.find((item) => item.part === part);
        if (point || part === AT_OUTPUT) onSetup((current) => withSense(current, source.id, point ?? null));
    };
    return (
        <PickField label="Senses at" value={pin ? pin.slice(pin.indexOf(":") + 1, pin.lastIndexOf(".")) : AT_OUTPUT} items={items} disabled={!canEdit} facts={[key]}
            aside={source.sense_terminal && <SourceTag keys={[key]} />} onText={pick} onPick={(item) => pick(item.title)} />
    );
}

/** The output impedance of a regulator or an input supply. */
function OutputImpedance({ component }: { component: string }) {
    const { missing } = useFacts();
    const key = `components/${component}/model`;
    return <FactSection title="Output impedance" fact={key} aside={missing.has(key) && <MissingDot />}><ImpedanceFields component={component} /></FactSection>;
}

function ImpedanceFields({ component }: { component: string }) {
    const { setup, canEdit, onSetup } = useFacts();
    const item = setup.components[component];
    return (
        <>
            <ModelSource source={item?.source} hasModel={!!item?.model} onChange={(source) => onSetup((current) => withModelSource(current, [component], source))} />
            <RegulatorEditor key={JSON.stringify(item?.model?.ac)} part={component.slice(component.indexOf(":") + 1)} ac={item?.model?.ac} boardId={BOARD_ID}
                canEdit={canEdit} onSave={onSetup} />
        </>
    );
}

/**
 * A part or net field with the board's candidates under it (`PickList`):
 * typing filters them, arrows and Enter or a click pick one, and a value
 * typed by hand still commits on Enter or blur.
 */
function PickField({ label, value, items, disabled, facts, aside, onText, onPick }: {
    label: string;
    value?: string;
    items: PickItem[];
    disabled: boolean;
    /** The facts it holds, and what stands beside it. */
    facts?: string[];
    aside?: ReactNode;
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
        <Row label={label} htmlFor={id} facts={facts} aside={aside} wide={!aside}>
            <div className="relative">
                <Input id={id} role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list"
                    className="h-7 px-2 font-mono text-xs" value={text} disabled={disabled} autoComplete="off"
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
        <Row label={label} htmlFor={id} wide>
            <Choice id={id} label={label} value={value || undefined} options={rails.map((rail): [string, string] => [rail.id, rail.label])} disabled={disabled} placeholder="Not connected" onChange={onCommit} />
        </Row>
    );
}
