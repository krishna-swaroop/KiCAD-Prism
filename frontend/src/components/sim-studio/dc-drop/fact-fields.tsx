import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { ChevronRight, Plus } from "lucide-react";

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

const ROW = "grid grid-cols-[7rem_minmax(0,1fr)_4rem] items-center gap-x-2";

/** A label, its control, and what goes with it: the source, or a button. `wide` rows have none of these and give the control its room. */
export function Row({ label, htmlFor, facts, missing, aside, wide, children }: {
    label: ReactNode;
    htmlFor?: string;
    /** Fact keys the row holds, for a jump to it. */
    facts?: string[];
    missing?: boolean;
    aside?: ReactNode;
    wide?: boolean;
    children: ReactNode;
}) {
    return (
        <div className={ROW} data-fact={facts?.join(" ")}>
            {typeof label === "string" ? (
                <label htmlFor={htmlFor} title={label} className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="truncate">{label}</span>
                    {missing && <MissingDot />}
                </label>
            ) : label}
            <div className={cn("min-w-0", wide && "col-span-2")}>{children}</div>
            {aside}
        </div>
    );
}

export function MissingDot() {
    return <span role="img" title="Missing" aria-label="Missing" className="size-1.5 shrink-0 rounded-full bg-warning" />;
}

/** A number and, inside the field, its unit. */
function UnitField({ unit, className, ...props }: ComponentProps<typeof Input> & { unit?: string }) {
    return (
        <div className="relative min-w-0 flex-1">
            <Input type="number" step="any" className={cn("h-7 px-2 text-xs tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none", className)} style={unit ? { paddingRight: `${unit.length / 2 + 1}rem` } : undefined} {...props} />
            {unit && <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-xs text-muted-foreground">{unit}</span>}
        </div>
    );
}

export function NumberInput({ id, value, scale = 1, min, max, optional = true, disabled, placeholder, unit, label, onCommit }: {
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
    onCommit: (value: number | undefined) => void;
}) {
    const shown = value === undefined ? "" : String(+(value * scale).toPrecision(6));
    return (
        <UnitField id={id} key={shown} unit={unit} min={min} max={max} aria-label={label} disabled={disabled} placeholder={placeholder} defaultValue={shown}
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
    );
}

/** A number of a form with its own button: reports every keystroke. */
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
        <UnitField unit={unit} aria-label={label} value={text} disabled={disabled} placeholder={placeholder}
            onChange={(event) => {
                setText(event.target.value);
                const next = Number(event.target.value);
                onChange(event.target.value.trim() === "" || !Number.isFinite(next) ? undefined : next / scale);
            }} />
    );
}

/** Text of a form with its own button. */
export function DraftText({ label, value, disabled, placeholder, mono, onChange }: { label: string; value: string; disabled?: boolean; placeholder?: string; mono?: boolean; onChange: (text: string) => void }) {
    return <Input className={cn("h-7 px-2 text-xs", mono && "font-mono")} aria-label={label} value={value} disabled={disabled} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />;
}

/** Text that is saved when the field is left. */
export function TextInput({ label, value, disabled, placeholder = "Not set", mono, onCommit }: {
    label: string;
    value: string;
    disabled: boolean;
    placeholder?: string;
    /** For references and pins. */
    mono?: boolean;
    onCommit: (text: string) => void;
}) {
    return (
        <Input key={value} className={cn("h-7 px-2 text-xs", mono && "font-mono")} aria-label={label} defaultValue={value} disabled={disabled} placeholder={placeholder}
            onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
            onBlur={(event) => { const text = event.target.value.trim(); if (text !== value) onCommit(text); }} />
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
            <SelectTrigger id={id} size="sm" aria-label={label} className="w-full min-w-0 pl-2 text-xs data-[size=sm]:h-7 *:data-[slot=select-value]:!block *:data-[slot=select-value]:truncate"><SelectValue placeholder={placeholder ?? "Pick one"} /></SelectTrigger>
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
        <Row label={label} htmlFor={id} facts={keys} missing={keys.some((key) => missing.has(key))} aside={number !== undefined && <SourceTag keys={keys} />}>
            <NumberInput id={id} value={number} scale={scale} min={min} max={max} optional={optional} disabled={!canEdit} unit={unit}
                placeholder={mixed ? "Mixed" : placeholder ?? "Not set"}
                onCommit={onCommit ?? ((next) => onSetup((setup) => withFacts(setup, keys, next)))} />
        </Row>
    );
}

/** Where a value came from, and the way to change that. */
export function SourceTag({ keys }: { keys: string[] }) {
    const { setup, canEdit, onSetup } = useFacts();
    const provenance: Provenance | undefined = setup.provenance?.[keys[0]];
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

export function FactSection({ title, fact, aside, children }: { title: string; /** The key the whole section answers. */ fact?: string; aside?: ReactNode; children: ReactNode }) {
    return (
        <section className="space-y-2 border-t pt-3 first:border-t-0 first:pt-0" data-fact={fact}>
            <div className="flex h-6 items-center gap-2">
                <h3 className="flex-1 text-xs font-semibold">{title}</h3>
                {aside}
            </div>
            {children}
        </section>
    );
}

/** A section holding a list the user adds to. `form` is what adds one. */
export function ListSection({ title, noun, fact, empty, form, children }: {
    title: string;
    noun: string;
    fact?: string;
    empty: boolean;
    form: (close: () => void) => ReactNode;
    children: ReactNode;
}) {
    const { canEdit, missing } = useFacts();
    const [adding, setAdding] = useState(false);
    return (
        <FactSection title={title} fact={fact} aside={(
            <>
                {fact && missing.has(fact) && <MissingDot />}
                {canEdit && !adding && <Button variant="ghost" size="xs" className="-mr-2" onClick={() => setAdding(true)}><Plus aria-hidden /> Add {noun}</Button>}
            </>
        )}>
            {!empty ? children : !adding && <p className="text-xs text-muted-foreground">No {noun}s yet</p>}
            {adding && form(() => setAdding(false))}
        </FactSection>
    );
}

export const FACT_LIST = "divide-y overflow-hidden rounded-md border";

/** The form that adds one of a list. */
export function AddForm({ noun, complete, onAdd, onClose, children }: { noun: string; complete: boolean; onAdd: () => void; onClose: () => void; children: ReactNode }) {
    return (
        <form className="space-y-2 rounded-md border p-2" onSubmit={(event) => { event.preventDefault(); if (complete) onAdd(); }}>
            {children}
            <div className="flex gap-2">
                <Button type="submit" size="xs" disabled={!complete}>Add {noun}</Button>
                <Button type="button" variant="ghost" size="xs" onClick={onClose}>Cancel</Button>
            </div>
        </form>
    );
}

/** Open once the user is sent to one of the facts inside; `holds` tells which are. */
function useOpenFor(holds: (key: string) => boolean): [boolean, (open: boolean) => void] {
    const { focus } = useFacts();
    const wanted = focus && holds(focus.key) ? focus.seq : null;
    const [open, setOpen] = useState(wanted !== null);
    const [seen, setSeen] = useState(wanted);
    if (wanted !== null && wanted !== seen) {
        setSeen(wanted);
        setOpen(true);
    }
    return [open, setOpen];
}

const none = () => false;

/** One of a list: a line that says what it is, and its fields under it. */
export function FactItem({ name, detail, summary, title, holds = none, children }: {
    name: string;
    detail?: ReactNode;
    summary: string;
    title?: string;
    holds?: (key: string) => boolean;
    children: ReactNode;
}) {
    const { missing } = useFacts();
    const [open, setOpen] = useOpenFor(holds);
    return (
        <li>
            <Collapsible open={open} onOpenChange={setOpen}>
                <CollapsibleTrigger asChild>
                    <button type="button" className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-xs hover:bg-muted" title={title}>
                        <ChevronRight className={cn("size-3 shrink-0 text-muted-foreground transition-transform", open && "rotate-90")} aria-hidden />
                        <span className="max-w-[60%] shrink-0 truncate font-medium">{name}</span>
                        {detail !== undefined && <span className="shrink-0 tabular-nums text-muted-foreground">{detail}</span>}
                        <span className="min-w-0 flex-1 truncate text-right tabular-nums text-muted-foreground">{summary}</span>
                        {[...missing].some(holds) && <MissingDot />}
                    </button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-2 border-t bg-muted/30 p-2">{children}</CollapsibleContent>
            </Collapsible>
        </li>
    );
}

/** Fields most people never need; opens by itself when one of them is asked for. `facts` are key prefixes. */
export function MoreFacts({ title = "More", facts, children }: { title?: ReactNode; facts: string[]; children: ReactNode }) {
    const { missing } = useFacts();
    const holds = (key: string) => facts.some((prefix) => key.startsWith(prefix));
    const [open, setOpen] = useOpenFor(holds);
    return (
        <Collapsible open={open} onOpenChange={setOpen}>
            <CollapsibleTrigger asChild>
                <Button variant="ghost" size="xs" className="-ml-2 max-w-full justify-start font-normal text-muted-foreground aria-expanded:bg-transparent">
                    <ChevronRight className={cn("size-3 shrink-0 transition-transform", open && "rotate-90")} aria-hidden />
                    {title}
                    {!open && [...missing].some(holds) && <MissingDot />}
                </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-2 pt-2">{children}</CollapsibleContent>
        </Collapsible>
    );
}
