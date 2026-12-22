/** Inputs of the harness rail. Each saves when it is left; empty takes the value away and shows what is inherited. */
import { useState } from "react";
import { Plus, Search, X } from "lucide-react";

import { AsyncSearchPicker } from "@/components/workspace/async-search-picker";
import { listComponents } from "@/components/workspace/catalog-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import type { Fitting, ViewPart } from "../api";
import { WIRE_COLOURS } from "./model";
import { WireSwatch } from "./wire-table";

interface FieldProps<T> {
  label: string;
  value: T | undefined;
  mixed?: boolean;
  /** What it takes when empty. */
  inherited?: string;
  disabled: boolean;
  onSave: (value: T | null) => void;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-7 items-center justify-between gap-3 text-xs">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <div className="flex min-w-0 flex-1 items-center justify-end gap-1">{children}</div>
    </div>
  );
}

const INPUT = "h-7 w-36 text-xs";

export function TextField({ label, value, mixed, inherited, disabled, onSave, parse, numeric }: FieldProps<string> & {
  /** Null refuses what was typed. */
  parse?: (text: string) => string | null; numeric?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const save = () => {
    if (draft === null) return;
    const text = draft.trim();
    const next = text && parse ? parse(text) : text;
    if (next === null) { setWrong(true); return; }
    setDraft(null);
    if (next !== (value ?? "") || (mixed && next)) onSave(next || null);
  };
  return (
    <Row label={label}>
      <Input className={numeric ? `${INPUT} text-right tabular-nums` : INPUT} aria-label={label} aria-invalid={wrong || undefined} disabled={disabled} maxLength={120}
        value={draft ?? value ?? ""} placeholder={mixed ? "Mixed" : inherited} onChange={(event) => { setDraft(event.target.value); setWrong(false); }} onBlur={save}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") { event.stopPropagation(); setDraft(null); setWrong(false); }
        }} />
    </Row>
  );
}

export function NumberField({ min = 0, max = 1_000_000, whole, onSave, value, ...rest }: FieldProps<number> & { min?: number; max?: number; whole?: boolean }) {
  return (
    <TextField {...rest} numeric value={value === undefined ? undefined : String(value)} onSave={(text) => onSave(text === null ? null : Number(text))}
      parse={(text) => { const n = Number(text); return Number.isFinite(n) && n >= min && n <= max && (!whole || Number.isInteger(n)) ? String(n) : null; }} />
  );
}

const NONE = "none";

export function ColourField({ label, value, mixed, disabled, onSave }: FieldProps<string>) {
  return (
    <Row label={label}>
      <Select value={mixed ? "" : value ?? NONE} disabled={disabled} onValueChange={(v) => onSave(v === NONE ? null : v)}>
        <SelectTrigger size="sm" className={INPUT} aria-label={label}><SelectValue placeholder="Mixed" /></SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>None</SelectItem>
          {[...new Set([...Object.keys(WIRE_COLOURS), ...(value ? [value] : [])])].map((c) => <SelectItem key={c} value={c}><WireSwatch wire={{ color: c }} /> {c}</SelectItem>)}
        </SelectContent>
      </Select>
    </Row>
  );
}

export function ChoiceField<T extends string>({ label, value, choices, disabled, onSave }: { label: string; value: T; choices: Record<T, string>; disabled: boolean; onSave: (value: T) => void }) {
  return (
    <Row label={label}>
      <Select value={value} disabled={disabled} onValueChange={(v) => onSave(v as T)}>
        <SelectTrigger size="sm" className={INPUT} aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>{(Object.entries(choices) as [T, string][]).map(([key, name]) => <SelectItem key={key} value={key}>{name}</SelectItem>)}</SelectContent>
      </Select>
    </Row>
  );
}

/** Finds a part in the Component Database. */
export function PartSearch({ id, suggest, onPick }: { id: string; suggest?: string; onPick: (mpn: string) => void }) {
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
          <span className="truncate text-xs text-muted-foreground">{[c.manufacturer, c.name].filter(Boolean).join(" · ")}</span>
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
      <div className="flex items-center gap-1">
        <div className="min-w-0 flex-1"><TextField key={props.value ?? ""} {...props} /></div>
        {props.disabled ? null : <PartSearch id={`part-${props.label}`} suggest={props.value} onPick={props.onSave} />}
      </div>
      {!props.disabled && !props.value && open.length ? (
        <div className="flex flex-wrap justify-end gap-1">
          {open.slice(0, 4).map((p) => <Button key={p.componentId} size="xs" variant="outline" title={p.name ?? undefined} onClick={() => props.onSave(p.mpn)}>{p.mpn}</Button>)}
        </div>
      ) : null}
    </>
  );
}

/** Several parts to choose from, such as an end's contacts. */
export function PartList({ label, values, disabled, onSave }: { label: string; values: string[]; disabled: boolean; onSave: (values: string[]) => void }) {
  const [text, setText] = useState("");
  const add = (mpn: string) => { const next = mpn.trim(); setText(""); if (next && !values.includes(next)) onSave([...values, next]); };
  return (
    <div className="space-y-1">
      {values.map((mpn) => (
        <Row key={mpn} label={mpn === values[0] ? label : ""}>
          <span className="truncate font-mono">{mpn}</span>
          {disabled ? null : <Button size="icon-xs" variant="ghost" aria-label={`Remove ${mpn}`} onClick={() => onSave(values.filter((v) => v !== mpn))}><X /></Button>}
        </Row>
      ))}
      {disabled && values.length ? null : (
        <Row label={values.length ? "" : label}>
          <Input className={INPUT} aria-label={`Add to ${label}`} placeholder="Part number" disabled={disabled} value={text} maxLength={120} onChange={(event) => setText(event.target.value)}
            onBlur={() => add(text)} onKeyDown={(event) => { if (event.key === "Enter") add(text); }} />
          {disabled ? null : <PartSearch id={`list-${label}`} onPick={add} />}
        </Row>
      )}
    </div>
  );
}

/** Backshells, boots, braid and the like. */
export function Fittings({ kinds, values, disabled, cut, onSave }: {
  kinds: string[]; values: Fitting[]; disabled: boolean; /** The length one takes when none is typed; absent for parts that have none. */ cut?: string; onSave: (values: Fitting[]) => void;
}) {
  const put = (i: number, patch: { [K in keyof Fitting]?: Fitting[K] | null }) => onSave(values.map((f, j) => (
    j === i ? Object.fromEntries(Object.entries({ ...f, ...patch }).filter(([, v]) => v !== null)) as unknown as Fitting : f)));
  return (
    <>
      {values.map((f, i) => (
        <div key={`${i}/${f.kind}`} className="rounded-md border px-2 py-1">
          <div className="flex items-center justify-between text-xs font-medium">
            {f.kind}
            {disabled ? null : <Button size="icon-xs" variant="ghost" aria-label={`Remove ${f.kind}`} onClick={() => onSave(values.filter((_, j) => j !== i))}><X /></Button>}
          </div>
          <PartField label="Part" value={f.part} disabled={disabled} onSave={(part) => put(i, { part })} />
          {cut === undefined ? null : <NumberField label="Length mm" value={f.lengthMm} inherited={cut} disabled={disabled} onSave={(lengthMm) => put(i, { lengthMm })} />}
        </div>
      ))}
      {disabled ? null : (
        <div className="flex flex-wrap gap-1">
          {kinds.map((kind) => <Button key={kind} size="xs" variant="outline" onClick={() => onSave([...values, { kind }])}><Plus /> {kind}</Button>)}
        </div>
      )}
    </>
  );
}
