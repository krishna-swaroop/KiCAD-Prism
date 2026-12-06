/** A wire end's place at its port in the rail: a free cavity, the backshell, or open. */
import type { ViewHarness, ViewHarnessWire } from "../api";
import { endRef, termKey } from "./ops";
import { ROW_CLASS, RailSelect, type RailOption } from "./rail-fields";

type Op = Record<string, unknown>;

/** The choices for one end: the port's free cavities and the wire's own, then the terminations. */
export function endChoices(shown: ViewHarness, wire: ViewHarnessWire, side: "a" | "b"): RailOption[] | null {
  const port = shown.ends.find((e) => e.id === wire[side].end);
  if (!port) return null;
  const cavities = port.cavities.flatMap((c): RailOption[] => (
    !c.wire || c.wire === wire.id
      ? [{ value: c.number, label: <span className="min-w-6 font-mono">{c.number}</span>, hint: (c.net ?? c.name ?? "").replace(/^.*[#/]/, "") }]
      : []
  ));
  return [
    ...cavities,
    { value: termKey("backshell"), label: "Backshell", divide: cavities.length > 0 },
    { value: termKey("open"), label: "Open" },
  ];
}

export function WireEnd({ label, port, wire, side, shown, canEdit, apply }: {
  label: string; port: string; wire: ViewHarnessWire; side: "a" | "b"; shown: ViewHarness; canEdit: boolean; apply: (op: Op) => void;
}) {
  const choices = endChoices(shown, wire, side);
  const end = wire[side];
  return (
    <div className={`${ROW_CLASS} items-start`}>
      <span className="pt-0.5 text-muted-foreground">{label}</span>
      <div className="min-w-0 space-y-1">
        <div className="truncate font-medium" title={port}>{port}</div>
        {choices ? (
          <RailSelect label={`${label} cavity`} value={end.termination ? termKey(end.termination) : end.cavity} options={choices}
            disabled={!canEdit}
            onChange={(v) => apply({ op: "set-wire", id: wire.id, [side]: endRef({ end: end.end, cavity: v }) })} />
        ) : null}
      </div>
    </div>
  );
}
