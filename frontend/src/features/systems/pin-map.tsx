import { useRef, useState } from "react";
import { Waypoints, X } from "lucide-react";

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

function PinFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <Input className="h-7" aria-label="Filter pins" placeholder="Filter pins" value={value} onChange={(event) => onChange(event.target.value)} />;
}

const matches = (filter: string, ...pins: ViewPin[]) => {
  const needle = filter.trim().toLowerCase();
  return !needle || pins.some((p) => `${p.number} ${p.name ?? ""} ${p.net ?? ""}`.toLowerCase().includes(needle));
};

/** A connector's pins; a click follows that pin's net. */
export function ConnectorPins({ pins, onTrace }: { pins: ViewPin[]; onTrace: (pin: string) => void }) {
  const [filter, setFilter] = useState("");
  return (
    <div className="space-y-2 text-xs">
      {pins.length > 20 ? <PinFilter value={filter} onChange={setFilter} /> : null}
      <ul aria-label="Pins">
        {pins.filter((p) => matches(filter, p)).map((pin) => (
          <li key={pin.number}>
            <button type="button" disabled={unconnected(pin)} aria-label={`Trace ${pin.number} ${label(pin)}`} onClick={() => onTrace(pin.number)}
              className="group flex w-full items-center justify-between gap-2 rounded px-1 py-0.5 text-left enabled:hover:bg-accent">
              <Cell pin={pin} />
              <Waypoints className="size-3 shrink-0 text-muted-foreground opacity-0 group-enabled:group-hover:opacity-100" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The free pins of one side; a click picks one, Shift-click a run. */
function FreePins({ title, pins, picked, joined, disabled, onPick }: {
  title: string; pins: ViewPin[]; picked: string[]; /** Pins joined just now, with what they met. */ joined: Map<string, string>; disabled: boolean; onPick: (pins: string[]) => void;
}) {
  const last = useRef<string | null>(null);
  const press = (number: string, range: boolean, add: boolean) => {
    const order = pins.map((p) => p.number).filter((n) => !joined.has(n));
    const from = picked.length && last.current ? order.indexOf(last.current) : -1;
    last.current = number;
    if (range && from >= 0) {
      const [i, j] = [from, order.indexOf(number)].sort((a, b) => a - b);
      const run = order.slice(i, j + 1);
      onPick([...picked.filter((n) => !run.includes(n)), ...run]);
    } else if (add) onPick(picked.includes(number) ? picked.filter((n) => n !== number) : [...picked, number]);
    else onPick(picked.length === 1 && picked[0] === number ? [] : [number]);
  };
  return (
    <div className="min-w-0">
      <div className="truncate pb-1 text-muted-foreground">{title}</div>
      <ul aria-label={title}>
        {pins.map((pin) => (
          <li key={pin.number}>
            <button type="button" disabled={disabled || joined.has(pin.number)} aria-pressed={picked.includes(pin.number)}
              onClick={(event) => press(pin.number, event.shiftKey, event.metaKey || event.ctrlKey)}
              className={cn("relative flex w-full rounded px-1 py-0.5 text-left", joined.has(pin.number) && "opacity-50", picked.includes(pin.number) ? "bg-primary/15" : "enabled:hover:bg-accent")}>
              <Cell pin={pin} />
              {joined.has(pin.number) ? <span className="absolute right-0 top-0.5 bg-card pl-1 font-mono">{`→ ${joined.get(pin.number)}`}</span> : null}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const inOrder = (pins: ViewPin[]) => [...pins].sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));

/** Which pin meets which: the free pins of each side next to each other to join, then the joined pairs. A pin joined
 *  by hand keeps its row until the panel is left, so the list never moves between two clicks. */
export function PinMap({ connection, names, canEdit, onMap, onTrace }: {
  connection: ViewConnection;
  names: { a: string; b: string };
  canEdit: boolean;
  onMap: (mapping: Mapping | null) => void;
  /** Follow the net of the first side's pin. */
  onTrace?: (pin: string) => void;
}) {
  const [picked, setPicked] = useState<{ a: string[]; b: string[] }>({ a: [], b: [] });
  const [filter, setFilter] = useState("");
  const [kept, setKept] = useState<string[]>([]);
  const shows = (...pins: ViewPin[]) => matches(filter, ...pins);
  const current = Object.fromEntries(connection.pins.map((p) => [p.a.number, p.b.number]));
  const free = (side: "a" | "b") => connection.unpaired.filter((u) => u.side === side).map((u) => u.pin);
  const [freeA, freeB] = [free("a"), free("b")];
  const store = (pairs: Record<string, string>) => {
    setPicked({ a: [], b: [] });
    onMap(Object.keys(pairs).length ? { kind: "pin-map", pinMap: pairs } : null);
  };
  const here = connection.pins.filter((p) => kept.includes(p.a.number));
  const joined = { a: new Map(here.map((p) => [p.a.number, p.b.number])), b: new Map(here.map((p) => [p.b.number, p.a.number])) };
  const [listA, listB] = [inOrder([...freeA, ...here.map((p) => p.a)]), inOrder([...freeB, ...here.map((p) => p.b)])];
  const join = (a: string[], b: string[]) => store({ ...current, ...Object.fromEntries(a.map((n, i) => [n, b[i]])) });
  const byHand = (a: string[], b: string[]) => { setKept([...kept, ...a]); join(a, b); };
  const pick = (side: "a" | "b", pins: string[]) => {
    const next = { ...picked, [side]: pins };
    // One pin each side joins at once; runs wait for the button.
    if (next.a.length === 1 && next.b.length === 1) byHand(next.a, next.b);
    else setPicked(next);
  };
  const ready = picked.a.length > 0 && picked.a.length === picked.b.length;
  const numbers = new Set(freeB.map((p) => p.number));
  const byNumber = connection.pins.length === 0 && freeA.some((p) => numbers.has(p.number));
  // Offers that were there stay, greyed: a row of buttons that shrinks would move the list too.
  const [offered, setOffered] = useState({ byNet: false, byNumber: false });
  const byNet = connection.proposed.length > 0;
  if ((byNet && !offered.byNet) || (byNumber && !offered.byNumber)) setOffered({ byNet: offered.byNet || byNet, byNumber: offered.byNumber || byNumber });
  const rows = connection.pins.filter((p) => shows(p.a, p.b));

  return (
    <div className="space-y-2 text-xs">
      {canEdit && freeA.length > 0 && freeB.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {/* Always there: appearing on the first pick, it would push the list out from under the second click. */}
          <Button size="xs" className="min-w-24 tabular-nums" disabled={!ready} onClick={() => byHand(picked.a, picked.b)}>
            {picked.a.length + picked.b.length > 0 ? `Join ${picked.a.length} to ${picked.b.length}` : "Join"}
          </Button>
          {offered.byNet ? (
            <Button size="xs" variant="outline" className="tabular-nums" disabled={!byNet}
              onClick={() => join(connection.proposed.map((p) => p.a.number), connection.proposed.map((p) => p.b.number))}>
              {`Join ${connection.proposed.length} by net name`}
            </Button>
          ) : null}
          {offered.byNumber ? <Button size="xs" variant="outline" disabled={!byNumber} onClick={() => onMap({ kind: "by-number" })}>Join by pin number</Button> : null}
        </div>
      ) : null}
      {connection.pins.length + connection.unpaired.length > 20 ? (
        <PinFilter value={filter} onChange={setFilter} />
      ) : null}
      {listA.length + listB.length > 0 ? (
        <div className="grid grid-cols-2 gap-2">
          <FreePins title={`${names.a} · ${freeA.length} free`} pins={listA.filter((p) => shows(p))} picked={picked.a} joined={joined.a} disabled={!canEdit} onPick={(pins) => pick("a", pins)} />
          <FreePins title={`${names.b} · ${freeB.length} free`} pins={listB.filter((p) => shows(p))} picked={picked.b} joined={joined.b} disabled={!canEdit} onPick={(pins) => pick("b", pins)} />
        </div>
      ) : null}
      {rows.length > 0 ? (
        <table className={cn("w-full table-fixed", listA.length + listB.length > 0 && "border-t [&_th]:pt-2")} aria-label="Joined pins">
          <thead className="text-left text-muted-foreground">
            <tr><th className="truncate pb-1 font-normal">{names.a}</th><th className="truncate pb-1 font-normal">{names.b}</th><th className="w-12" /></tr>
          </thead>
          <tbody>
            {rows.map(({ a, b }) => {
              const differs = !unconnected(a) && !unconnected(b) && leaf(a.net).toLowerCase() !== leaf(b.net).toLowerCase();
              return (
                <tr key={a.number} className="group">
                  <td className="py-0.5"><Cell pin={a} /></td>
                  <td className="py-0.5"><Cell pin={b} tone={differs ? "text-warning" : undefined} /></td>
                  <td className="whitespace-nowrap text-right">
                    {onTrace ? (
                      <Button variant="ghost" size="icon-xs" className="opacity-0 focus-visible:opacity-100 group-hover:opacity-100" title="Trace" aria-label={`Trace ${a.number}`}
                        onClick={() => onTrace(a.number)}><Waypoints /></Button>
                    ) : null}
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
    </div>
  );
}
