import { memo, useState, type ReactNode } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { ChevronRight, Cpu, Plug, TriangleAlert, Waypoints, XCircle, Zap, type LucideIcon } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import { CheckChip, STATE, StateIcon } from "../signoff/check-state";
import { QUESTIONS, type CheckState, type SignoffCheck } from "../signoff/signoff-model";

import { netLeaf } from "./board-index";
import { efficiencyText } from "./efficiency";
import { flowText, type Flow } from "./power-tree-flow";
import { foldText, SIZE } from "./power-tree-layout";
import { NEED_LABELS, type ElementKind, type TreeElement } from "./power-tree-model";
import type { NodeWarningSummary } from "./readiness";

/**
 * The power tree's elements, told apart by shape: a rail is an upright bar, a
 * converter a block with its symbol, a source a rounded tab, a load one line
 * at the end of its wire. Colour is left to verdicts and the selection.
 */

export interface ElementNodeData extends Record<string, unknown> {
    element: TreeElement;
    /** The part's value or name on the board. */
    part: string;
    flow: Flow | undefined;
    /** Which output of a part that makes several rails. */
    channel?: string;
    /** A converter's voltages, in and out. */
    volts: [number?, number?];
    /** The rail a converter feeds on another branch. */
    away?: TreeElement;
    onSelect: (node: string) => void;
    /** A rail bar's length. */
    height?: number;
    /** Facts it lacks that stop a question or leave it unjudged. */
    gaps: number;
    /** Active setup warnings/errors on this element. */
    warnings?: NodeWarningSummary;
    /** The sign-off state per question. */
    checks: SignoffCheck[];
    onCheck: (check: SignoffCheck, element: TreeElement) => void;
    canEdit: boolean;
}

/** One entry for a rail's connectors and small parts. */
export interface FoldNodeData extends Record<string, unknown> {
    loads: ElementNodeData[];
    selected: string | null;
    highlighted?: ReadonlySet<string>;
    onSelect: (node: string) => void;
}

export const ELEMENT_STYLE: Record<ElementKind, { label: string; icon: LucideIcon }> = {
    source: { label: "Source", icon: Plug },
    rail: { label: "Rail", icon: Waypoints },
    converter: { label: "Converter", icon: Zap },
    load: { label: "Load", icon: Cpu },
};

/** Which state speaks for an element whose checks differ. */
const SPEAKS: CheckState[] = ["running", "stale", "not_judged", "not_run", "pass"];

function WarningChip({ warnings, onSelect }: { warnings: NodeWarningSummary; onSelect?: () => void }) {
    const label = `${warnings.count} ${warnings.error ? "error" : "warning"}${warnings.count === 1 ? "" : "s"}`;
    const Icon = warnings.error ? XCircle : TriangleAlert;
    const tone = warnings.error
        ? "border-destructive/50 bg-destructive/10 text-destructive hover:bg-destructive/20"
        : "border-warning/50 bg-warning/10 text-warning hover:bg-warning/20";
    if (!onSelect) {
        return (
            <span
                role="img"
                title={warnings.messages.join("\n")}
                aria-label={label}
                className={cn("inline-flex h-5 items-center gap-0.5 rounded border px-1 text-[10px] font-medium leading-none tabular-nums", tone)}
            >
                <Icon className="size-3 shrink-0" aria-hidden />
                {warnings.count}
            </span>
        );
    }
    return (
        <button
            type="button"
            title={warnings.messages.join("\n")}
            aria-label={label}
            onClick={(event) => { event.stopPropagation(); onSelect(); }}
            className={cn(
                "nodrag nopan inline-flex h-5 items-center gap-0.5 rounded border px-1 text-[10px] font-medium leading-none tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                tone,
            )}
        >
            <Icon className="size-3 shrink-0" aria-hidden />
            {warnings.count}
        </button>
    );
}

function Status({ data: { element, checks, gaps, warnings, onCheck, onSelect }, interactive = true }: { data: ElementNodeData; interactive?: boolean }) {
    // What lacks a fact has no verdict yet: the mark for that says it all.
    const asked = checks.filter((check) => check.state !== "off" && !(gaps > 0 && (check.state === "not_judged" || check.state === "not_run")));
    const bad = asked.filter((check) => check.state === "fail" || check.state === "failed");
    return (
        <span className="flex shrink-0 items-center gap-1.5">
            {warnings && warnings.count > 0 && <WarningChip warnings={warnings} onSelect={interactive ? () => onSelect(element.node) : undefined} />}
            {gaps > 0 && <span role="img" title={`${gaps} missing`} aria-label={`${gaps} missing`} className="size-1.5 rounded-full bg-warning/70" />}
            {bad.length > 0
                ? bad.map((check) => <CheckChip key={check.question} check={check} onOpen={() => onCheck(check, element)} />)
                : asked.length > 0 && <Overall checks={asked} />}
        </span>
    );
}

/** One mark for checks that did not fail; the hover lists them. */
function Overall({ checks }: { checks: SignoffCheck[] }) {
    const state = SPEAKS.find((item) => checks.some((check) => check.state === item)) ?? "pass";
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <span role="img" aria-label={checks.map((check) => `${QUESTIONS[check.question].title}: ${STATE[check.state].label}`).join(", ")}><StateIcon state={state} /></span>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="space-y-0.5">
                {checks.map((check) => <p key={check.question} className="flex items-center gap-1.5"><StateIcon state={check.state} className="size-3" /> {QUESTIONS[check.question].title}: {STATE[check.state].label.toLowerCase()}</p>)}
            </TooltipContent>
        </Tooltip>
    );
}

/** Where wires start and end; seen only while they can be drawn. */
function Wire({ side, canEdit }: { side: "in" | "out"; canEdit: boolean }) {
    return (
        <Handle type={side === "in" ? "target" : "source"} position={side === "in" ? Position.Left : Position.Right}
            className={cn("!size-2 !min-h-0 !min-w-0 !border !border-background !bg-primary !opacity-0", canEdit && "group-hover:!opacity-100")} />
    );
}

const picked = (selected: boolean) => selected && "ring-2 ring-primary";

const Need = ({ element }: { element: TreeElement }) => (element.needs[0] ? <span className="truncate text-warning">{NEED_LABELS[element.needs[0]]}</span> : null);

export const SourceNode = memo(function SourceNode({ data, selected }: NodeProps) {
    const node = data as ElementNodeData;
    const { element, part } = node;
    return (
        <div style={SIZE.source} data-kind="source"
            className={cn("group flex items-center gap-2 rounded-l-full rounded-r-md border border-foreground/50 bg-card pl-4 pr-2 text-xs text-card-foreground", element.pending && "border-dashed", picked(selected))}>
            <span className="min-w-0 flex-1">
                <span className="block truncate font-mono text-sm font-semibold leading-tight">{element.component ?? "Source"}</span>
                <span className="block truncate text-[11px] leading-tight text-muted-foreground">{element.needs.length ? <Need element={element} /> : part}</span>
            </span>
            <Status data={node} />
            <Wire side="out" canEdit={node.canEdit} />
        </div>
    );
});

/** The drawing symbol: a DC-to-DC converter's divided square, or a linear regulator's series element. */
function Symbol({ linear }: { linear: boolean }) {
    return (
        <svg viewBox="0 0 24 24" className="size-6 shrink-0 text-foreground/80" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
            {linear
                ? <path d="M1 12h5M18 12h5M6 7.5h12v9H6zM8 21 16.5 3m0 0-3.4 1.6M16.5 3l.9 3.7" />
                : <path d="M2 2h20v20H2zM22 2 2 22M5 6h6M5 9h2m2 0h2M13 16h6M13 19h2m2 0h2" />}
        </svg>
    );
}

function converterText({ element: { values }, flow, volts: [from, to] }: ElementNodeData): string {
    const linear = values.converter_kind === "linear";
    const kind = linear ? "LDO" : !from || !to ? "Switching" : to > from ? "Boost" : "Buck";
    return [kind, ...(linear ? [] : [values.efficiency === undefined ? "efficiency —" : efficiencyText(values.efficiency)]), ...(flow?.lossW ? [`${+flow.lossW.toPrecision(3)} W lost`] : [])].join(" · ");
}

export const ConverterNode = memo(function ConverterNode({ data, selected }: NodeProps) {
    const node = data as ElementNodeData;
    const { element, away, channel, onSelect } = node;
    return (
        <div style={SIZE.converter} data-kind="converter"
            className={cn("group relative flex items-center gap-2.5 rounded-md border border-foreground/50 bg-card px-2.5 text-card-foreground", element.pending && "border-dashed", picked(selected))}>
            <Wire side="in" canEdit={node.canEdit} />
            <Symbol linear={element.values.converter_kind === "linear"} />
            <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1">
                    <span className="min-w-0 flex-1 truncate font-mono text-sm font-semibold leading-tight" title={channel && `${element.component}, output ${channel}`}>
                        {element.component ?? "Converter"}{channel && <span className="text-[11px] font-normal text-muted-foreground"> · {channel}</span>}
                    </span>
                    <Status data={node} />
                </span>
                <span className="block truncate text-[11px] leading-tight text-muted-foreground">{element.pending ? <Need element={element} /> : converterText(node)}</span>
            </span>
            {away && (
                <button type="button" title={`Feeds ${away.net}, drawn on another branch`} onClick={(event) => { event.stopPropagation(); onSelect(away.node); }}
                    className="absolute left-full top-1/2 flex -translate-y-1/2 items-center whitespace-nowrap pl-6 font-mono text-xs font-semibold hover:text-primary before:absolute before:left-0 before:w-5 before:border-t-2 before:border-foreground/55">
                    {netLeaf(away.net ?? away.id)}
                </button>
            )}
            <Wire side="out" canEdit={node.canEdit} />
        </div>
    );
});

function LoadLine({ node, children }: { node: ElementNodeData; children?: ReactNode }) {
    const { element, part, flow } = node;
    return (
        <>
            <span className="shrink-0 font-mono font-semibold">{element.component ?? "Load"}</span>
            <span className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">{element.pending ? <Need element={element} /> : part}</span>
            <span className={cn("shrink-0 tabular-nums", element.needs.length > 0 && "text-muted-foreground")}>{flowText(flow)}</span>
            {children ?? <Status data={node} />}
        </>
    );
}

const LINE = "flex items-center gap-2 rounded px-2 text-xs";

export const LoadNode = memo(function LoadNode({ data, selected }: NodeProps) {
    const node = data as ElementNodeData;
    return (
        <div style={SIZE.load} data-kind="load" className={cn("group bg-background text-foreground hover:bg-muted", LINE, node.element.pending && "border border-dashed", picked(selected))}>
            <Wire side="in" canEdit={node.canEdit} />
            <LoadLine node={node} />
        </div>
    );
});

export const FoldNode = memo(function FoldNode({ data }: NodeProps) {
    const { loads, selected, highlighted, onSelect } = data as FoldNodeData;
    const isPicked = (nodeId: string) => nodeId === selected || Boolean(highlighted?.has(nodeId));
    const [open, setOpen] = useState(false);
    const flow = loads.reduce<Flow>((sum, { flow: own }) => ({ amps: sum.amps + (own?.amps ?? 0), known: sum.known && !!own?.known }), { amps: 0, known: true });
    // Per question the load that fares worst.
    const worst = new Map<string, SignoffCheck>();
    for (const check of loads.flatMap((load) => load.checks)) {
        const held = worst.get(check.question);
        if (!held || weight(check) > weight(held)) worst.set(check.question, check);
    }
    const foldWarnings = loads.reduce<NodeWarningSummary | undefined>((acc, load) => {
        if (!load.warnings?.count) return acc;
        if (!acc) return { count: load.warnings.count, error: load.warnings.error, messages: [...load.warnings.messages] };
        return { count: acc.count + load.warnings.count, error: acc.error || load.warnings.error, messages: [...acc.messages, ...load.warnings.messages] };
    }, undefined);
    const owner = (check: SignoffCheck) => loads.find((load) => load.checks.includes(check))!;
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button type="button" style={SIZE.load} data-kind="fold"
                    className={cn("bg-background text-left text-foreground hover:bg-muted", LINE, picked(loads.some((load) => isPicked(load.element.node))))}>
                    <Handle type="target" position={Position.Left} isConnectable={false} className="!opacity-0" />
                    <span className="flex min-w-0 flex-1 items-center gap-0.5 text-muted-foreground"><span className="truncate">{foldText(loads.map((load) => load.element))}</span> <ChevronRight className="size-3.5 shrink-0" aria-hidden /></span>
                    <span className={cn("shrink-0 tabular-nums", !flow.known && !flow.amps && "text-muted-foreground")}>{flowText(flow)}</span>
                    <Status
                        interactive={false}
                        data={{
                            ...loads[0],
                            gaps: loads.reduce((sum, load) => sum + load.gaps, 0),
                            warnings: foldWarnings,
                            checks: [...worst.values()],
                            onCheck: (check) => loads[0].onCheck(check, owner(check).element),
                        }}
                    />
                </button>
            </PopoverTrigger>
            <PopoverContent side="right" align="start" className="nowheel max-h-96 w-72 gap-0 overflow-y-auto p-1">
                {loads.map((load) => (
                    <button key={load.element.node} type="button" onClick={() => { setOpen(false); onSelect(load.element.node); }}
                        className={cn("h-7 w-full text-left hover:bg-muted", LINE, isPicked(load.element.node) && "bg-muted")}>
                        <LoadLine node={load} />
                    </button>
                ))}
            </PopoverContent>
        </Popover>
    );
});

const weight = (check: SignoffCheck) => (check.state === "fail" || check.state === "failed" ? SPEAKS.length + 1 : check.state === "off" ? -1 : SPEAKS.length - SPEAKS.indexOf(check.state));

/** The bar's whole length takes and gives wires. */
const BAR = "!top-0 !h-full !w-4 !min-h-0 !min-w-0 !transform-none !rounded-none !border-0 !bg-transparent";

export const RailNode = memo(function RailNode({ data, selected }: NodeProps) {
    const node = data as ElementNodeData;
    const { element, flow, height, canEdit } = node;
    const volts = element.values.voltage_v ? `${element.values.voltage_v} V` : "? V";
    return (
        <div style={{ width: SIZE.rail.width, height: height ?? SIZE.rail.height }} data-kind="rail"
            className={cn("relative rounded-sm", selected ? "bg-primary" : "bg-foreground/80", element.solved === false && "opacity-50")}>
            <Handle type="target" position={Position.Left} isConnectable={canEdit} className={cn(BAR, "!-left-2")} />
            <Handle type="source" position={Position.Right} isConnectable={canEdit} className={cn(BAR, "!-right-2")} />
            <div className="absolute bottom-full left-0 flex h-6 cursor-pointer items-center gap-2 whitespace-nowrap pb-1 text-xs">
                <span className={cn("font-mono text-sm font-semibold", selected && "text-primary")}>{element.net ? netLeaf(element.net) : "Rail"}</span>
                <span className="tabular-nums text-muted-foreground">
                    {element.needs.length ? <Need element={element} /> : [volts, ...(flow?.amps ? [flowText(flow)] : []), ...(element.solved === false && !element.pending ? ["not solved"] : [])].join(" · ")}
                </span>
                <Status data={node} />
            </div>
        </div>
    );
});

export const NODE_TYPES = { source: SourceNode, converter: ConverterNode, load: LoadNode, rail: RailNode, fold: FoldNode };
