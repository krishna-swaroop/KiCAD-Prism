import { useState, type ReactNode } from "react";

import { Input } from "@/components/ui/input";

import type { ViewPin } from "./api";

export type Apply = (ops: Record<string, unknown>[]) => Promise<boolean>;

export function Heading({ children }: { children: ReactNode }) {
  return <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{children}</h3>;
}

export function PinTable({ pins, onTrace }: { pins: ViewPin[]; onTrace?: (number: string) => void }) {
  return (
    <table className="w-full table-fixed text-xs">
      <thead className="text-left text-muted-foreground">
        <tr>
          <th className="w-12 font-medium">Pin</th>
          <th className="w-24 font-medium">Name</th>
          <th className="font-medium">Net</th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {pins.map((pin) => (
          <tr key={pin.number}>
            <td className="py-1 font-mono"><PinNumber number={pin.number} onTrace={onTrace} /></td>
            <td className="truncate py-1" title={pin.name ?? ""}>{pin.name ?? ""}</td>
            <td className="truncate py-1" title={pin.net ?? ""}>{pin.net ?? ""}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A pin number; with `onTrace`, a button that traces the pin. */
export function PinNumber({ number, onTrace }: { number: string; onTrace?: (number: string) => void }) {
  if (!onTrace || !number) return <>{number}</>;
  return (
    <button type="button" className="hover:underline" title="Trace" onClick={() => onTrace(number)}>{number}</button>
  );
}

/** A name that saves on Enter or when it loses focus. */
export function NameField({ value, disabled, onSave }: { value: string; disabled: boolean; onSave: (name: string) => void }) {
  const [draft, setDraft] = useState(value);
  const save = () => {
    const name = draft.trim();
    if (name && name !== value) onSave(name);
    else setDraft(value);
  };
  return (
    <Input aria-label="Name" value={draft} disabled={disabled} maxLength={120} className="h-7 text-xs"
      onChange={(event) => setDraft(event.target.value)} onBlur={save}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") setDraft(value);
      }} />
  );
}

export function LinkList({ items, onSelect }: { items: { id: string; label: string; detail?: string }[]; onSelect: (id: string) => void }) {
  return (
    <ul className="space-y-0.5 text-xs">
      {items.map((item) => (
        <li key={item.id}>
          <button type="button" onClick={() => onSelect(item.id)}
            className="flex w-full items-center gap-2 rounded px-1 py-1 text-left hover:bg-accent">
            <span className="font-medium">{item.label}</span>
            {item.detail ? <span className="min-w-0 truncate text-muted-foreground">{item.detail}</span> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}
