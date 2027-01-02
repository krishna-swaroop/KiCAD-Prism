/** Inputs of the harness rail. Each saves when it is left; empty takes the value away and shows what is inherited. */
import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { Plus, Search, X } from "lucide-react";

import { AsyncSearchPicker } from "@/components/workspace/async-search-picker";
import { listComponents } from "@/components/workspace/catalog-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { cn } from "@/lib/utils";

import type { Fitting, OtherPart, ViewPart } from "../api";
import { AddMenu, Row, Section } from "../rail-parts";
import { WIRE_COLOURS, readNumber, readSize, sizeText } from "./model";
import { WireSwatch } from "./wire-table";

interface FieldProps<T> {
  label: string;
  value: T | undefined;
  mixed?: boolean;
  /** What it takes when empty. */
  inherited?: string;
  unit?: string;
  /** Said in the empty field when something waits for it. */
  missing?: string;
  /** The label, when it is more than text. */
  name?: ReactNode;
  /** Without a label beside it. */
  bare?: boolean;
  disabled: boolean;
  onSave: (value: T | null) => void;
}

/** Focus went to the field's own button or to the list it opened, so the text is still being worked on. */
const within = (event: FocusEvent<HTMLElement>) => event.relatedTarget instanceof Element
  && (event.currentTarget.contains(event.relatedTarget) || event.relatedTarget.closest("[data-radix-popper-content-wrapper]") !== null);

/** No border until it is pointed at or typed in. */
const INPUT = "h-7 w-full border-transparent bg-input/30 px-2.5 text-xs shadow-none hover:border-input focus-visible:border-ring aria-invalid:border-destructive disabled:cursor-default disabled:bg-transparent disabled:opacity-100 disabled:hover:border-transparent dark:bg-input/30 dark:disabled:bg-transparent";

/** A choice nobody can make looks like text; one that cannot be made yet stays a field. */
const choice = (waiting?: boolean) => cn(INPUT, "data-[size=sm]:h-7", waiting ? "disabled:bg-input/30 disabled:opacity-50 dark:disabled:bg-input/30" : "[&:disabled>svg]:hidden");

/** Marks an empty field something waits for. */
const Wanted = () => <span aria-hidden className="pointer-events-none absolute inset-y-0 left-2.5 my-auto size-1.5 rounded-full bg-warning" />;

/** On to the next field of a list of them, or out. */
function leave(input: HTMLInputElement) {
  const all = [...(input.closest("[data-fields]")?.querySelectorAll<HTMLInputElement>("input:not(:disabled)") ?? [])];
  const next = all[all.indexOf(input) + 1];
  if (next) { next.focus(); next.select(); } else input.blur();
}

export function TextField({ label, name, bare, missing, value, mixed, inherited, unit, disabled, onSave, parse, refusal, invalid = false, mono, tool, after }: FieldProps<string> & { /** What it holds clashes with another field. */ invalid?: boolean;
  /** Null refuses what was typed; `refusal` says why. */
  parse?: (text: string) => string | null; refusal?: string; mono?: boolean; /** A button inside the input, given what is typed in it. */ tool?: (text: string) => ReactNode; /** Beside the input. */ after?: ReactNode;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  // Saying why moves what is below, so a press that left the field gets to end where it began.
  const pressed = useRef(false);
  const [held, setHeld] = useState(false);
  const typing = draft !== null;
  useEffect(() => {
    if (!typing) return;
    const press = () => { pressed.current = true; };
    let after: ReturnType<typeof setTimeout>;
    const release = () => { pressed.current = false; after = setTimeout(() => setHeld(false)); };
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("pointerup", release, true);
    window.addEventListener("pointercancel", release, true);
    return () => {
      pressed.current = false;
      clearTimeout(after);
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("pointerup", release, true);
      window.removeEventListener("pointercancel", release, true);
    };
  }, [typing]);
  // Enter saves and then leaves the field, which must not save again.
  const saved = useRef(false);
  const save = (): boolean => {
    if (draft === null) return true;
    const text = draft.trim();
    const next = text && parse ? parse(text) : text;
    if (next === null) { if (!wrong) setHeld(pressed.current); setWrong(true); return false; }
    setDraft(null);
    if (next !== (value ?? "") || (mixed && next)) onSave(next || null);
    return true;
  };
  const wanted = missing && !mixed && !inherited && !(draft ?? value);
  const field = (
      <div className="w-full" onBlur={(event) => { if (!saved.current && !within(event)) save(); }}>
        <div className="relative">
        <Input className={cn(INPUT, "tabular-nums", mono && "font-mono", tool ? "pr-8" : unit && "pr-10", wanted && "pl-6 placeholder:font-sans", (wrong || invalid) && "border-destructive hover:border-destructive focus-visible:border-destructive")} aria-label={label} aria-invalid={wrong || invalid || undefined} title={wrong ? refusal : undefined} disabled={disabled} maxLength={120}
          value={draft ?? value ?? ""} placeholder={mixed ? "Mixed" : inherited ?? missing ?? (disabled ? "—" : undefined)} onChange={(event) => { setDraft(event.target.value); setWrong(false); }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && save()) { saved.current = true; leave(event.currentTarget); saved.current = false; }
            if (event.key === "Escape") { event.stopPropagation(); setDraft(null); setWrong(false); }
          }} />
        {wanted ? <Wanted /> : null}
        {tool ? <span className="absolute inset-y-0 right-0.5 flex items-center">{tool(draft ?? value ?? "")}</span>
          : unit ? <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs text-muted-foreground">{unit}</span> : null}
        </div>
        {wrong && !held && refusal ? <span role="alert" className="block py-1 pl-2.5 text-destructive-text">{refusal}</span> : null}
      </div>
  );
  return bare ? field : <Row label={name ?? label}>{field}{after ? <span className="ml-1 shrink-0">{after}</span> : null}</Row>;
}

export function NumberField({ min = 0, max = 1_000_000, whole, onSave, value, ...rest }: FieldProps<number> & { min?: number; max?: number; whole?: boolean; after?: ReactNode }) {
  return (
    <TextField {...rest} value={value === undefined ? undefined : String(value)} onSave={(text) => onSave(text === null ? null : Number(text))}
      refusal={max < 1_000_000 ? `${min} to ${max}` : "Not a number"}
      parse={(text) => { const n = readNumber(text, rest.unit); return n !== null && n >= min && n <= max && (!whole || Number.isInteger(n)) ? String(n) : null; }} />
  );
}

/** A wire's size in either unit, with the one it is in. */
export function SizeField({ awg, mm2, inherited, onSave, ...rest }: Omit<FieldProps<string>, "label" | "value" | "unit" | "onSave"> & { awg?: number; mm2?: number; onSave: (size: { awg: number | null; mm2: number | null }) => void }) {
  const value = sizeText(awg, mm2);
  const read = (text: string) => readSize(text, (value ?? inherited)?.endsWith("mm²"));
  return (
    <TextField {...rest} label="Size" value={value} inherited={inherited} refusal="Not a wire size"
      parse={(text) => { const size = read(text); return size ? sizeText(size.awg, size.mm2)! : null; }}
      onSave={(text) => onSave((text && readSize(text)) || { awg: null, mm2: null })} />
  );
}

const NONE = "none";
interface Waiting { /** Something else has to change before it can be set. */ waiting?: boolean }

export function ColourField({ label, bare, value, mixed, disabled, waiting, onSave }: FieldProps<string> & Waiting) {
  const field = (
      <Select value={mixed ? "" : value ?? NONE} disabled={disabled || waiting} onValueChange={(v) => onSave(v === NONE ? null : v)}>
        <SelectTrigger size="sm" className={choice(waiting)} aria-label={label}><SelectValue placeholder="Mixed" /></SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>None</SelectItem>
          {[...new Set([...Object.keys(WIRE_COLOURS), ...(value ? [value] : [])])].map((c) => <SelectItem key={c} value={c}><WireSwatch wire={{ color: c }} /> <span className="capitalize">{c}</span></SelectItem>)}
        </SelectContent>
      </Select>
  );
  return bare ? field : <Row label={label}>{field}</Row>;
}

export function ChoiceField<T extends string>({ label, value, choices, disabled, waiting, onSave }: Waiting & { label: string; value: T; choices: Record<T, string>; disabled: boolean; onSave: (value: T) => void }) {
  return (
    <Row label={label}>
      <Select value={value} disabled={disabled || waiting} onValueChange={(v) => onSave(v as T)}>
        <SelectTrigger size="sm" className={choice(waiting)} aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>{(Object.entries(choices) as [T, string][]).map(([key, name]) => <SelectItem key={key} value={key}>{name}</SelectItem>)}</SelectContent>
      </Select>
    </Row>
  );
}

/** Finds a part in the Component Database. */
function PartSearch({ id, suggest, onPick }: { id: string; suggest?: string; onPick: (mpn: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <AsyncSearchPicker id={id} open={open} onOpenChange={setOpen}
      trigger={<Button size="icon-xs" variant="ghost" title="Search the Component Database" aria-label="Search the Component Database"><Search /></Button>}
      fetchPage={async (query, signal) => {
        const page = await listComponents(new URLSearchParams({ q: query, page_size: "20" }), signal);
        return { items: page.items.filter((c) => c.mpn), total: page.total };
      }}
      getKey={(c) => c.id}
      renderItem={(c) => (
        <span className="flex min-w-0 flex-col">
          <span className="truncate">{c.mpn}</span>
          <span className="truncate text-xs text-muted-foreground">{[c.manufacturer, c.description || c.name].filter(Boolean).join(" · ")}</span>
        </span>
      )}
      onSelect={(c) => { setOpen(false); onPick(c.mpn!); }}
      searchPlaceholder="Search the Component Database" listLabel="Components" emptyMessage="No component matches" suggestQuery={suggest} />
  );
}

/** An MPN, typed or found; `offered` are the ones that fit. */
export function PartField({ offered = [], ...props }: FieldProps<string> & { offered?: ViewPart[] }) {
  const open = offered.filter((p) => p.mpn !== props.value);
  return (
    <>
      <TextField key={props.value ?? ""} {...props} mono tool={props.disabled ? undefined : (text) => <PartSearch id={`part-${props.label}`} suggest={text} onPick={props.onSave} />} />
      {!props.disabled && !props.value ? <Offered parts={open} onPick={props.onSave} /> : null}
    </>
  );
}

/** Several parts to choose from, such as an end's contacts. */
export function PartList({ label, values, missing, disabled, offered = [], onSave }: { label: string; missing?: string; values: string[]; /** Ones that fit, while there are none. */ offered?: ViewPart[]; disabled: boolean; onSave: (values: string[]) => void }) {
  const [text, setText] = useState("");
  const add = (mpn: string) => { const next = mpn.trim(); setText(""); if (next && !values.includes(next)) onSave([...values, next]); };
  return (
    <>
      {values.map((mpn, i) => (
        <Row key={mpn} label={i ? "" : label}>
          <span className="min-w-0 flex-1 truncate pl-2.5 font-mono" title={mpn}>{mpn}</span>
          {disabled ? null : <Button size="icon-xs" variant="ghost" className="mr-0.5" title="Remove" aria-label={`Remove ${mpn}`} onClick={() => onSave(values.filter((v) => v !== mpn))}><X /></Button>}
        </Row>
      ))}
      {disabled && values.length ? null : (
        <Row label={values.length ? "" : label}>
          <div className="relative w-full" onBlur={(event) => { if (!within(event)) add(text); }}>
            <Input className={cn(INPUT, "pr-8 font-mono", missing && !values.length && !text && "pl-6 placeholder:font-sans")} aria-label={`Add to ${label}`} placeholder={values.length ? "Add another" : missing} disabled={disabled} value={text} maxLength={120}
              onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") add(text); }} />
            {missing && !values.length && !text ? <Wanted /> : null}
            {disabled ? null : <span className="absolute inset-y-0 right-0.5 flex items-center"><PartSearch id={`list-${label}`} suggest={text} onPick={add} /></span>}
          </div>
        </Row>
      )}
      {!disabled && !values.length ? <Offered parts={offered} onPick={add} /> : null}
    </>
  );
}

/** Parts that fit, one press away. */
export function Offered({ parts, onPick }: { parts: ViewPart[]; onPick: (mpn: string) => void }) {
  return parts.length ? (
    <div className="flex flex-wrap justify-end gap-1 py-1">
      {parts.slice(0, 4).map((p) => <Button key={p.mpn} size="xs" variant="outline" className="font-mono" title={p.name ?? undefined} onClick={() => onPick(p.mpn)}>{p.mpn}</Button>)}
    </div>
  ) : null;
}

const named = (kind: string) => kind.charAt(0).toUpperCase() + kind.slice(1);

/** Backshells, boots, braid and the like. */
export function FittingRows({ values, disabled, cut, onSave }: {
  values: Fitting[]; disabled: boolean; /** The length one takes when none is typed; absent for parts that have none. */ cut?: string; onSave: (values: Fitting[] | null) => void;
}) {
  const save = (next: Fitting[]) => onSave(next.length ? next : null);
  const put = (i: number, patch: { [K in keyof Fitting]?: Fitting[K] | null }) => save(values.map((f, j) => (
    j === i ? Object.fromEntries(Object.entries({ ...f, ...patch }).filter(([, v]) => v !== null)) as unknown as Fitting : f)));
  return values.map((f, i) => (
    <Removable key={`${i}/${f.kind}`} what={f.kind} disabled={disabled} onRemove={() => save(values.filter((_, j) => j !== i))}>
      <PartField label={named(f.kind)} inherited="Part" value={f.part} disabled={disabled} onSave={(part) => put(i, { part })} />
      {cut === undefined ? null : <NumberField label={`${named(f.kind)} length`} name="Length" unit="mm" value={f.lengthMm} inherited={cut} disabled={disabled} onSave={(lengthMm) => put(i, { lengthMm })} />}
    </Removable>
  ));
}

/** Rows that can be taken away again. */
export function Removable({ what, disabled, onRemove, children }: { what: string; disabled: boolean; onRemove: () => void; children: ReactNode }) {
  return (
    <div className="flex items-start gap-0.5">
      <div className="min-w-0 flex-1">{children}</div>
      {disabled ? null : <Button size="icon-xs" variant="ghost" className="-mr-1.5 mt-1 text-muted-foreground" title="Remove" aria-label={`Remove ${what}`} onClick={onRemove}><X /></Button>}
    </div>
  );
}

export const fittingChoices = (kinds: string[]) => kinds.map((kind) => ({ key: kind, name: named(kind) }));

export function Coverings({ kinds, values, disabled, cut, onSave }: { kinds: string[]; values: Fitting[]; disabled: boolean; cut: string; onSave: (values: Fitting[] | null) => void }) {
  if (disabled && !values.length) return null;
  return (
    <Section title="Coverings" action={disabled ? null : <AddMenu label="Add a covering" choices={fittingChoices(kinds)} onAdd={(kind) => onSave([...values, { kind }])} />}>
      <FittingRows values={values} disabled={disabled} cut={cut} onSave={onSave} />
    </Section>
  );
}

/** Ferrites, clips and whatever else is bought with an end or a bundle. */
export function OtherParts({ values, disabled, onSave }: { values: OtherPart[]; disabled: boolean; onSave: (values: OtherPart[] | null) => void }) {
  if (disabled && !values.length) return null;
  const save = (next: OtherPart[]) => onSave(next.length ? next : null);
  const put = (i: number, value: OtherPart) => save(values.map((p, j) => (j === i ? value : p)));
  return (
    <Section title="Other parts" action={disabled ? null : <AddPart onAdd={() => save([...values, {}])} />}>
      <div data-fields>
        {values.map((p, i) => (
          <Removable key={`${i}/${p.part ?? ""}`} what={p.part ?? "part"} disabled={disabled} onRemove={() => save(values.filter((_, j) => j !== i))}>
            <div className="grid min-h-8 grid-cols-[minmax(0,1fr)_5rem] items-center gap-x-1">
              <PartField bare label={`Other part ${i + 1}`} missing="Not chosen" value={p.part} disabled={disabled} onSave={(part) => put(i, { ...(part ? { part } : {}), ...(p.quantity ? { quantity: p.quantity } : {}) })} />
              <NumberField bare whole min={1} max={1000} label={`Quantity of ${p.part ?? `part ${i + 1}`}`} unit="pcs" value={p.quantity ?? 1} disabled={disabled}
                onSave={(quantity) => put(i, { ...(p.part ? { part: p.part } : {}), ...(quantity && quantity > 1 ? { quantity } : {}) })} />
            </div>
          </Removable>
        ))}
      </div>
    </Section>
  );
}

const AddPart = ({ onAdd }: { onAdd: () => void }) => <Button size="icon-xs" variant="ghost" title="Add a part" aria-label="Add a part" onClick={onAdd}><Plus /></Button>;

/** Fields that stay away until they are added or have a value. */
export function useAdded(): [(key: string) => boolean, (key: string) => void] {
  const [added, setAdded] = useState<ReadonlySet<string>>(new Set());
  return [(key) => added.has(key), (key) => setAdded(new Set([...added, key]))];
}
