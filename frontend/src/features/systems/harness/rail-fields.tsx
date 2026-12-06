/** The harness rail's form rows: a heading, a text field, a length field, a select and a switch. */
import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

import { lengthMm } from "./length-expr";

export const NONE = "__none";

export function Heading({ children }: { children: React.ReactNode }) {
  return <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{children}</h3>;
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
    <label className="grid grid-cols-3 items-center gap-2 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Input key={shown} defaultValue={shown} disabled={disabled} inputMode={numeric ? "decimal" : undefined} placeholder={placeholder}
        className="col-span-2 h-7 text-xs" aria-label={label}
        onBlur={(event) => commit(event.currentTarget.value)}
        onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
    </label>
  );
}

/** A length in mm that takes a calculation (`40 + 30`, `1.2 m`, `5' 3"`); empty clears it. */
export function LengthField({ label, value, disabled, onCommit }: {
  label: string; value: number | null | undefined; disabled: boolean; onCommit: (mm: number | null) => void;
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
    <label className="grid grid-cols-3 items-center gap-2 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Input key={shown} defaultValue={shown} disabled={disabled} aria-label={label} aria-invalid={bad || undefined}
        className="col-span-2 h-7 text-xs"
        onChange={() => bad && setBad(false)}
        onBlur={(event) => commit(event.currentTarget.value)}
        onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
    </label>
  );
}

/** A select over `options` with a "—" choice for none. */
export function Choice({ label, value, options, disabled, onChange, placeholder }: {
  label: string; value: string | null | undefined; options: string[]; disabled: boolean;
  onChange: (value: string | null) => void;
  /** Shown, muted, when nothing is set: what applies instead (a default). */
  placeholder?: string;
}) {
  const all = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <label className="grid grid-cols-3 items-center gap-2 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Select value={value ?? NONE} disabled={disabled} onValueChange={(v) => onChange(v === NONE ? null : v)}>
        <SelectTrigger className="col-span-2 h-7 w-full text-xs" aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{placeholder ? <span className="text-muted-foreground">{placeholder}</span> : "—"}</SelectItem>
          {all.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
        </SelectContent>
      </Select>
    </label>
  );
}

/** A labelled switch row. */
export function Toggle({ label, checked, disabled, onChange }: {
  label: string; checked: boolean; disabled: boolean; onChange: (checked: boolean) => void;
}) {
  return (
    <label className="grid grid-cols-3 items-center gap-2 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Switch aria-label={label} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </label>
  );
}
