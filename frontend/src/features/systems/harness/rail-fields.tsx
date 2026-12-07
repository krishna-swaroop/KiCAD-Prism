/** The harness rail's form rows: a heading, a text field, a length field, a select and a switch. */
import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

import { lengthMm } from "./length-expr";

export const NONE = "__none";

export function Heading({ children }: { children: React.ReactNode }) {
  return <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{children}</h3>;
}

/** One rail row: a fixed label column, so every control lines up. */
export const ROW_CLASS = "grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-2 text-xs";

/** A group of rail rows under a heading. */
export function Group({ title, children }: { title?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-1.5">
      {title ? <Heading>{title}</Heading> : null}
      {children}
    </section>
  );
}

export interface RailOption {
  value: string;
  /** What the menu and the closed field show. */
  label: React.ReactNode;
  /** Muted text after the label, in the menu only. */
  hint?: React.ReactNode;
  /** Draw a separator above this option. */
  divide?: boolean;
}

/** The rail's select: a compact field whose menu drops below it, as wide as the field. */
export function RailSelect({ label, value, options, disabled, onChange, className }: {
  label: string; value: string; options: RailOption[]; disabled: boolean; onChange: (value: string) => void; className?: string;
}) {
  return (
    <Select value={value} disabled={disabled} onValueChange={onChange}>
      <SelectTrigger size="sm" className={`w-full min-w-0 data-[size=sm]:h-7 ${className ?? ""}`} aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" sideOffset={4} className="max-h-72 w-[var(--radix-select-trigger-width)] min-w-44">
        {options.map((o) => (
          <OptionItem key={o.value} option={o} />
        ))}
      </SelectContent>
    </Select>
  );
}

function OptionItem({ option }: { option: RailOption }) {
  return (
    <>
      {option.divide ? <SelectSeparator className="my-1" /> : null}
      <SelectItem value={option.value} className="py-1.5">
        <span className="inline-flex w-full min-w-0 items-center gap-2">
          {option.label}
          {option.hint ? <span className="ml-auto truncate pl-2 text-muted-foreground">{option.hint}</span> : null}
        </span>
      </SelectItem>
    </>
  );
}

/** A text field that applies on Enter or blur when its value changed. */
export function Field({ label, value, disabled, numeric, placeholder, onCommit }: {
  label: string; value: string | number | null | undefined; disabled: boolean; numeric?: boolean; placeholder?: string;
  onCommit: (value: string | null) => void;
}) {
  const shown = value === null || value === undefined ? "" : String(value);
  const commit = (text: string) => {
    const next = text.trim();
    if (next !== shown) onCommit(next === "" ? null : next);
  };
  return (
    <label className={ROW_CLASS}>
      <span className="text-muted-foreground">{label}</span>
      <Input key={shown} defaultValue={shown} disabled={disabled} inputMode={numeric ? "decimal" : undefined} placeholder={placeholder}
        className="h-7 text-xs" aria-label={label}
        onBlur={(event) => commit(event.currentTarget.value)}
        onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
    </label>
  );
}

/** A length in mm that takes a calculation (`40 + 30`, `1.2 m`, `5' 3"`); empty clears it. */
export function LengthField({ label, value, disabled, onCommit, fallback }: {
  label: string; value: number | null | undefined; disabled: boolean; onCommit: (mm: number | null) => void;
  /** What applies while nothing is typed (the routed length, say), shown in place of an empty field. */
  fallback?: string;
}) {
  const shown = value === null || value === undefined ? "" : String(value);
  const [bad, setBad] = useState(false);
  const commit = (text: string) => {
    const typed = text.trim();
    const mm = typed === "" ? null : lengthMm(typed);
    if (typed !== "" && mm === null) {
      setBad(true);
      return;
    }
    setBad(false);
    if ((mm === null ? "" : String(mm)) !== shown) onCommit(mm);
  };
  return (
    <label className={ROW_CLASS}>
      <span className="text-muted-foreground">{label}</span>
      <Input key={shown} defaultValue={shown} disabled={disabled} aria-label={label} aria-invalid={bad || undefined}
        placeholder={fallback}
        className="h-7 text-xs"
        onChange={() => bad && setBad(false)}
        onBlur={(event) => commit(event.currentTarget.value)}
        onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
    </label>
  );
}

/** A select over `options` with a "—" choice for none. */
export function Choice({ label, value, options, disabled, onChange, placeholder, render }: {
  label: string; value: string | null | undefined; options: string[]; disabled: boolean;
  onChange: (value: string | null) => void;
  /** Shown, muted, when nothing is set: what applies instead (a default). */
  placeholder?: string;
  /** How an option reads; the plain value by default. */
  render?: (value: string) => Omit<RailOption, "value">;
}) {
  const all = value && !options.includes(value) ? [value, ...options] : options;
  const none: RailOption = { value: NONE, label: placeholder ? <Muted>{render ? render(placeholder).label : placeholder}</Muted> : <Muted>—</Muted> };
  return (
    <label className={ROW_CLASS}>
      <span className="text-muted-foreground">{label}</span>
      <RailSelect label={label} value={value ?? NONE} disabled={disabled} onChange={(v) => onChange(v === NONE ? null : v)}
        options={[none, ...all.map((o) => ({ value: o, label: o, ...render?.(o) }))]} />
    </label>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return <span className="flex items-center gap-2 text-muted-foreground">{children}</span>;
}

/** A labelled switch row. */
export function Toggle({ label, checked, disabled, onChange }: {
  label: string; checked: boolean; disabled: boolean; onChange: (checked: boolean) => void;
}) {
  return (
    <label className={ROW_CLASS}>
      <span className="text-muted-foreground">{label}</span>
      <Switch aria-label={label} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </label>
  );
}
