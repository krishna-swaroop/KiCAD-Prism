import { useId, useState, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

import type { FactSource, Provenance } from "../types";

import { useFacts } from "./fact-context";
import { FACT_SOURCES, factAt, withFacts, withSourceOf } from "./tree-facts";

/** The rows the inspector and the Board panel are made of: a label, a value with its unit, and where it came from. */

const SOURCES = Object.entries(FACT_SOURCES) as [FactSource, string][];

export function Row({ label, htmlFor, facts, missing, children }: {
    label: string;
    htmlFor?: string;
    /** Fact keys the row holds, for a jump to it. */
    facts?: string[];
    missing?: boolean;
    children: ReactNode;
}) {
    return (
        <div className="grid grid-cols-[7.5rem_1fr] items-center gap-2" data-fact={facts?.join(" ")}>
            <label htmlFor={htmlFor} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {label}
                {missing && <MissingDot />}
            </label>
            {children}
        </div>
    );
}

export function MissingDot() {
    return <span role="img" title="Missing" aria-label="Missing" className="size-1.5 shrink-0 rounded-full bg-warning" />;
}

export function NumberInput({ id, value, scale = 1, min, max, optional = true, disabled, placeholder, unit, label, narrow, onCommit }: {
    id?: string;
    value?: number;
    /** Shown value = stored value × scale. */
    scale?: number;
    min?: number;
    max?: number;
    /** An emptied field removes the value; otherwise it is left as it was. */
    optional?: boolean;
    disabled: boolean;
    placeholder?: string;
    unit?: string;
    label?: string;
    /** One of several side by side: no room for the step arrows. */
    narrow?: boolean;
    onCommit: (value: number | undefined) => void;
}) {
    const shown = value === undefined ? "" : String(+(value * scale).toPrecision(6));
    return (
        <div className="flex min-w-0 flex-1 items-center gap-1">
            <Input id={id} key={shown} type="number" step="any" min={min} max={max} aria-label={label} disabled={disabled} placeholder={placeholder}
                className={cn("h-7 min-w-0 flex-1 text-right text-xs tabular-nums", narrow && "px-1.5 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none")} defaultValue={shown}
                onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
                onBlur={(event) => {
                    const input = event.currentTarget;
                    const text = input.value.trim();
                    if (text === shown) return;
                    if (text === "") {
                        if (optional) onCommit(undefined);
                        else input.value = shown;
                        return;
                    }
                    if (!input.checkValidity()) { input.reportValidity(); return; }
                    onCommit(Number(text) / scale);
                }} />
            {unit !== undefined && <span className="w-9 shrink-0 text-xs text-muted-foreground">{unit}</span>}
        </div>
    );
}

/** A number of a form with its own Save button: reports every keystroke. */
export function DraftNumber({ value, scale = 1, unit, label, disabled, placeholder = "Not set", onChange }: {
    value?: number;
    scale?: number;
    unit?: string;
    label: string;
    disabled: boolean;
    placeholder?: string;
    onChange: (value: number | undefined) => void;
}) {
    const [text, setText] = useState(value === undefined ? "" : String(+(value * scale).toPrecision(6)));
    return (
        <div className="flex min-w-0 flex-1 items-center gap-1">
            <Input type="number" step="any" aria-label={label} className="h-7 min-w-0 flex-1 text-right text-xs tabular-nums" value={text} disabled={disabled} placeholder={placeholder}
                onChange={(event) => {
                    setText(event.target.value);
                    const next = Number(event.target.value);
                    onChange(event.target.value.trim() === "" || !Number.isFinite(next) ? undefined : next / scale);
                }} />
            {unit !== undefined && <span className="w-9 shrink-0 text-xs text-muted-foreground">{unit}</span>}
        </div>
    );
}

export function Choice<T extends string>({ id, label, value, options, disabled, placeholder, onChange }: {
    id?: string;
    label?: string;
    value: T | undefined;
    options: [T, string][];
    disabled: boolean;
    placeholder?: string;
    onChange: (value: T) => void;
}) {
    return (
        <Select value={value ?? ""} onValueChange={(next) => onChange(next as T)} disabled={disabled}>
            <SelectTrigger id={id} size="sm" aria-label={label} className="h-7 w-full min-w-0 text-xs"><SelectValue placeholder={placeholder ?? "Pick one"} /></SelectTrigger>
            <SelectContent>
                {options.map(([key, text]) => <SelectItem key={key} value={key} className="text-xs">{text}</SelectItem>)}
            </SelectContent>
        </Select>
    );
}

/** The value all of `keys` share, or undefined; `mixed` when they differ. */
export function useShared(keys: string[]): { value: unknown; mixed: boolean } {
    const { setup } = useFacts();
    const values = keys.map((key) => factAt(setup, key));
    const first = JSON.stringify(values[0]);
    const same = values.every((value) => JSON.stringify(value) === first);
    return { value: same ? values[0] : undefined, mixed: !same };
}

/** One number on the tree, with its unit and source; several keys are like parts given the same value. */
export function FactNumber({ label, keys, unit, scale, min, max, optional = true, placeholder, unset, onCommit }: {
    label: string;
    keys: string[];
    unit: string;
    scale?: number;
    min?: number;
    max?: number;
    optional?: boolean;
    placeholder?: string;
    /** The stored value stands for "not given" (a new load's 0 A). */
    unset?: boolean;
    /** Another way to store it than setting the fact. */
    onCommit?: (value: number | undefined) => void;
}) {
    const id = useId();
    const { canEdit, onSetup, missing } = useFacts();
    const { value, mixed } = useShared(keys);
    const number = typeof value === "number" && !unset ? value : undefined;
    return (
        <Row label={label} htmlFor={id} facts={keys} missing={keys.some((key) => missing.has(key))}>
            <div className="flex items-center gap-1">
                <NumberInput id={id} value={number} scale={scale} min={min} max={max} optional={optional} disabled={!canEdit} unit={unit}
                    placeholder={mixed ? "Mixed" : placeholder ?? "Not set"}
                    onCommit={onCommit ?? ((next) => onSetup((setup) => withFacts(setup, keys, next)))} />
                <SourceTag keys={keys} shown={number !== undefined} />
            </div>
        </Row>
    );
}

/** Where a value came from, and the way to change that. */
export function SourceTag({ keys, shown = true }: { keys: string[]; shown?: boolean }) {
    const { setup, canEdit, onSetup } = useFacts();
    const provenance: Provenance | undefined = setup.provenance?.[keys[0]];
    if (!shown) return <span className="w-16 shrink-0" />;
    const label = provenance ? FACT_SOURCES[provenance.source] : "No source";
    const look = cn("w-16 shrink-0 truncate px-1 text-left text-[11px]", provenance?.source === "assumed" ? "text-warning" : "text-muted-foreground");
    if (!canEdit) return <span className={look} title={provenance?.note}>{label}</span>;
    const save = (next: Provenance) => onSetup((current) => withSourceOf(current, keys, next));
    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="xs" className={cn(look, "justify-start font-normal")} title={provenance?.note ?? "Source"} aria-label={`Source: ${label}`}>
                    <span className="truncate">{label}</span>
                </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-60 space-y-2 p-3">
                <Label className="flex-col items-start gap-1 text-xs font-normal">Source
                    <Choice label="Source" value={provenance?.source} options={SOURCES} disabled={false}
                        onChange={(source) => save({ ...provenance, source })} />
                </Label>
                <Label className="flex-col items-start gap-1 text-xs font-normal">Note
                    <Input className="h-7 text-xs" defaultValue={provenance?.note ?? ""} placeholder="Page, table or test"
                        onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
                        onBlur={(event) => {
                            const note = event.target.value.trim();
                            if (note !== (provenance?.note ?? "")) save({ source: provenance?.source ?? "user", ...(note ? { note } : {}) });
                        }} />
                </Label>
            </PopoverContent>
        </Popover>
    );
}

export function FactSection({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
    return (
        <section className="space-y-2 border-t pt-3 first:border-t-0 first:pt-0">
            <div className="flex min-h-5 items-center gap-2">
                <h3 className="flex-1 text-xs font-semibold">{title}</h3>
                {aside}
            </div>
            {children}
        </section>
    );
}

/** Fields most people never need; opens by itself when one of them is asked for. `facts` are key prefixes. */
export function MoreFacts({ title = "More", facts, children }: { title?: ReactNode; facts: string[]; children: ReactNode }) {
    const { focus, missing } = useFacts();
    const holds = (key: string) => facts.some((prefix) => key.startsWith(prefix));
    const wanted = focus && holds(focus.key) ? focus.seq : null;
    const [open, setOpen] = useState(wanted !== null);
    const [seen, setSeen] = useState(wanted);
    if (wanted !== null && wanted !== seen) {
        setSeen(wanted);
        setOpen(true);
    }
    return (
        <Collapsible open={open} onOpenChange={setOpen}>
            <CollapsibleTrigger asChild>
                <Button variant="ghost" size="xs" className="-ml-2 max-w-full justify-start font-normal text-muted-foreground">
                    <ChevronRight className={cn("size-3 shrink-0 transition-transform", open && "rotate-90")} aria-hidden />
                    {title}
                    {!open && [...missing].some(holds) && <MissingDot />}
                </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-2 pt-2">{children}</CollapsibleContent>
        </Collapsible>
    );
}
