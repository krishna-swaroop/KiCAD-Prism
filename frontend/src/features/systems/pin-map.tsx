import { useState } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { Mapping, ViewConnection, ViewPin } from "./api";

const leaf = (net: string | null) => (net ?? "").split("/").pop() ?? "";
const unconnected = (pin: ViewPin) => !pin.net || pin.net.toLowerCase().startsWith("unconnected-");
const label = (pin: ViewPin) => (unconnected(pin) ? pin.name ?? "" : leaf(pin.net));

function Cell({ pin, tone }: { pin: ViewPin; tone?: string }) {
  return (
    <span className="flex min-w-0 items-baseline gap-1.5">
      <span className="w-7 shrink-0 text-right font-mono text-muted-foreground">{pin.number}</span>
      <span className={cn("min-w-0 [overflow-wrap:anywhere]", unconnected(pin) && "text-muted-foreground", tone)} title={pin.net ?? undefined}>{label(pin) || "—"}</span>
    </span>
  );
}

/** The free pins of one side; a click picks one, Shift-click a run. */
function FreePins({ title, pins, picked, disabled, onPick }: {
  title: string; pins: ViewPin[]; picked: string[]; disabled: boolean; onPick: (pins: string[]) => void;
}) {
  const press = (number: string, range: boolean, add: boolean) => {
    const order = pins.map((p) => p.number);
    if (range && picked.length) {
      const [i, j] = [order.indexOf(picked[0]), order.indexOf(number)].sort((a, b) => a - b);
      onPick(order.slice(i, j + 1));
    } else if (add) onPick(picked.includes(number) ? picked.filter((n) => n !== number) : [...picked, number]);
    else onPick(picked.length === 1 && picked[0] === number ? [] : [number]);
  };
  return (
    <div className="min-w-0">
      <div className="truncate pb-1 text-muted-foreground">{title}</div>
      <ul aria-label={title}>
        {pins.map((pin) => (
          <li key={pin.number}>
            <button type="button" disabled={disabled} aria-pressed={picked.includes(pin.number)}
              onClick={(event) => press(pin.number, event.shiftKey, event.metaKey || event.ctrlKey)}
              className={cn("w-full rounded px-1 py-0.5 text-left", picked.includes(pin.number) ? "bg-primary/15" : "enabled:hover:bg-accent")}>
              <Cell pin={pin} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Which pin meets which: the joined pairs, then the free pins of each side next to each other to join. */
export function PinMap({ connection, names, canEdit, onMap }: {
  connection: ViewConnection;
  names: { a: string; b: string };
  canEdit: boolean;
  onMap: (mapping: Mapping | null) => void;
}) {
  const [picked, setPicked] = useState<{ a: string[]; b: string[] }>({ a: [], b: [] });
  const [filter, setFilter] = useState("");
  const needle = filter.trim().toLowerCase();
  const shows = (...pins: ViewPin[]) => !needle || pins.some((p) => `${p.number} ${p.name ?? ""} ${p.net ?? ""}`.toLowerCase().includes(needle));
  const current = Object.fromEntries(connection.pins.map((p) => [p.a.number, p.b.number]));
  const free = (side: "a" | "b") => connection.unpaired.filter((u) => u.side === side).map((u) => u.pin);
  const [freeA, freeB] = [free("a"), free("b")];
  const store = (pairs: Record<string, string>) => {
    setPicked({ a: [], b: [] });
    onMap(Object.keys(pairs).length ? { kind: "pin-map", pinMap: pairs } : null);
  };
  const join = (a: string[], b: string[]) => store({ ...current, ...Object.fromEntries(a.map((n, i) => [n, b[i]])) });
  const pick = (side: "a" | "b", pins: string[]) => {
    const next = { ...picked, [side]: pins };
    // One pin each side joins at once; runs wait for the button.
    if (next.a.length === 1 && next.b.length === 1) join(next.a, next.b);
    else setPicked(next);
  };
  const ready = picked.a.length > 0 && picked.a.length === picked.b.length;
  const numbers = new Set(freeB.map((p) => p.number));
  const byNumber = connection.pins.length === 0 && freeA.some((p) => numbers.has(p.number));
  const rows = connection.pins.filter((p) => shows(p.a, p.b));

  return (
    <div className="space-y-2 text-xs">
      {canEdit && (connection.proposed.length > 0 || byNumber || picked.a.length > 0 || picked.b.length > 0) ? (
        <div className="flex flex-wrap gap-1.5">
          {picked.a.length + picked.b.length > 0 ? (
            <Button size="xs" disabled={!ready} onClick={() => join(picked.a, picked.b)}>
              {`Join ${picked.a.length} to ${picked.b.length}`}
            </Button>
          ) : null}
          {connection.proposed.length > 0 ? (
            <Button size="xs" variant="outline"
              onClick={() => join(connection.proposed.map((p) => p.a.number), connection.proposed.map((p) => p.b.number))}>
              {`Join ${connection.proposed.length} by net name`}
            </Button>
          ) : null}
          {byNumber ? <Button size="xs" variant="outline" onClick={() => onMap({ kind: "by-number" })}>Join by pin number</Button> : null}
        </div>
      ) : null}
      {connection.pins.length + connection.unpaired.length > 20 ? (
        <Input className="h-7" aria-label="Filter pins" placeholder="Filter pins" value={filter} onChange={(event) => setFilter(event.target.value)} />
      ) : null}
      {rows.length > 0 ? (
        <table className="w-full table-fixed" aria-label="Joined pins">
          <thead className="text-left text-muted-foreground">
            <tr><th className="truncate pb-1 font-normal">{names.a}</th><th className="truncate pb-1 font-normal">{names.b}</th><th className="w-6" /></tr>
          </thead>
          <tbody>
            {rows.map(({ a, b }) => {
              const differs = !unconnected(a) && !unconnected(b) && leaf(a.net).toLowerCase() !== leaf(b.net).toLowerCase();
              return (
                <tr key={a.number} className="group">
                  <td className="py-0.5"><Cell pin={a} /></td>
                  <td className="py-0.5"><Cell pin={b} tone={differs ? "text-warning" : undefined} /></td>
                  <td>
                    {canEdit ? (
                      <Button variant="ghost" size="icon-xs" className="opacity-0 focus-visible:opacity-100 group-hover:opacity-100" aria-label={`Separate ${a.number}`}
                        onClick={() => store(Object.fromEntries(Object.entries(current).filter(([n]) => n !== a.number)))}><X /></Button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : null}
      {freeA.length + freeB.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 border-t pt-2">
          <FreePins title={`${names.a} · ${freeA.length} free`} pins={freeA.filter((p) => shows(p))} picked={picked.a} disabled={!canEdit} onPick={(pins) => pick("a", pins)} />
          <FreePins title={`${names.b} · ${freeB.length} free`} pins={freeB.filter((p) => shows(p))} picked={picked.b} disabled={!canEdit} onPick={(pins) => pick("b", pins)} />
        </div>
      ) : null}
    </div>
  );
}
