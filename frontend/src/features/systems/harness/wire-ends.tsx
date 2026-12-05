/** A wire end's place at its port in the rail: a free cavity, the backshell, or open. */
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import type { ViewHarness, ViewHarnessWire } from "../api";
import { endRef, termKey } from "./ops";

type Op = Record<string, unknown>;

/** The choices for one end: the terminations, then the port's free cavities and the wire's own. */
export function endChoices(shown: ViewHarness, wire: ViewHarnessWire, side: "a" | "b"): [string, string][] | null {
  const port = shown.ends.find((e) => e.id === wire[side].end);
  if (!port) return null;
  const cavities = port.cavities.flatMap((c): [string, string][] => (
    !c.wire || c.wire === wire.id ? [[c.number, `${c.number} · ${(c.net ?? c.name ?? "").replace(/^.*[#/]/, "")}`]] : []
  ));
  return [[termKey("backshell"), "Backshell"], [termKey("open"), "Open"], ...cavities];
}

export function WireEnd({ label, wire, side, shown, canEdit, apply }: {
  label: string; wire: ViewHarnessWire; side: "a" | "b"; shown: ViewHarness; canEdit: boolean; apply: (op: Op) => void;
}) {
  const choices = endChoices(shown, wire, side);
  if (!choices) return null;
  const end = wire[side];
  const value = end.termination ? termKey(end.termination) : end.cavity;
  return (
    <label className="grid grid-cols-3 items-center gap-2 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Select value={value} disabled={!canEdit}
        onValueChange={(v) => v !== value && apply({ op: "set-wire", id: wire.id, [side]: endRef({ end: end.end, cavity: v }) })}>
        <SelectTrigger className="col-span-2 h-7 w-full text-xs" aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>
          {choices.map(([v, text]) => <SelectItem key={v} value={v}>{text}</SelectItem>)}
        </SelectContent>
      </Select>
    </label>
  );
}
