import { useRef, useState } from "react";
import { ChevronDown, Waypoints, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

import { spelt, type Mapping, type ViewConnection, type ViewPin } from "./api";
import { leaf } from "./harness/model";
import { NetList } from "./harness/net-list";
import { NetName } from "./net-name";

const unconnected = (pin: ViewPin) => !pin.net || pin.net.toLowerCase().startsWith("unconnected-");
const label = (pin: ViewPin) => (unconnected(pin) ? (pin.name === pin.number ? "" : pin.name ?? "") : leaf(pin.net));

function Cell({ pin, tone }: { pin: ViewPin; tone?: string }) {
  return (
    <span className="flex min-w-0 items-baseline gap-1.5">
      <span className="w-7 shrink-0 text-right font-mono text-muted-foreground">{pin.number}</span>
      <span className={cn("min-w-0 [overflow-wrap:anywhere]", unconnected(pin) && "text-muted-foreground", tone)} title={spelt(pin.net ?? "") || undefined}>{label(pin) || "—"}</span>
    </span>
  );
}

function PinFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <Input className="h-7" aria-label="Filter pins" placeholder="Filter pins" value={value} onChange={(event) => onChange(event.target.value)} />;
}

const matches = (filter: string, ...pins: ViewPin[]) => {
  const needle = filter.trim().toLowerCase();
  return !needle || pins.some((p) => `${p.number} ${p.name ?? ""} ${spelt(p.net ?? "")}`.toLowerCase().includes(needle));
};

/** A connector's pins; a click follows that pin's net, or on a unit where the pin goes. */
export function ConnectorPins({ pins, unit, takenBy, onTrace }: { pins: ViewPin[]; unit?: boolean; /** The connections a pin is joined in, by its number. */ takenBy?: ReadonlyMap<string, string>; onTrace: (pin: string) => void }) {
  const [filter, setFilter] = useState("");
  return (
    <div className="space-y-2 text-xs">
      {pins.length > 20 ? <PinFilter value={filter} onChange={setFilter} /> : null}
      <ul aria-label="Pins">
        {pins.filter((p) => matches(filter, p)).map((pin) => (
          <li key={pin.number}>
            <button type="button" disabled={!unit && unconnected(pin)} aria-label={`Trace ${pin.number} ${label(pin)}`} onClick={() => onTrace(pin.number)}
              className="group flex w-full items-center justify-between gap-2 rounded px-1 py-0.5 text-left enabled:hover:bg-accent">
              <Cell pin={pin} tone={unit ? "text-foreground" : undefined} />
              <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground"><Waypoints className="size-3 opacity-0 group-enabled:group-hover:opacity-100" aria-hidden /><span className="font-mono">{takenBy?.get(pin.number)}</span></span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface PinRun { pins: ViewPin[]; joined: boolean }
/** Pins next to each other on one net, as one row; those `opened` stay single. */
function runsOf(pins: ViewPin[], joined: Map<string, string>, opened: ReadonlySet<string>): PinRun[] {
  const runs: PinRun[] = [];
  for (const pin of pins) {
    const last = runs.at(-1);
    const before = last?.pins.at(-1);
    if (last && before && !unconnected(pin) && pin.net === before.net && !opened.has(pin.number) && !opened.has(before.number) && last.joined === joined.has(pin.number)) last.pins.push(pin);
    else runs.push({ pins: [pin], joined: joined.has(pin.number) });
  }
  return runs;
}

/** The free pins of one side. A click picks a row, all of a net's pins side by side; Shift-click everything up to it. */
function FreePins({ title, pins, picked, joined, disabled, onPick }: {
  title: string; pins: ViewPin[]; picked: string[]; /** Pins joined just now, with what they met. */ joined: Map<string, string>; disabled: boolean; onPick: (pins: string[]) => void;
}) {
  const last = useRef<string | null>(null);
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const press = (run: string[], range: boolean, add: boolean) => {
    const order = pins.map((p) => p.number).filter((n) => !joined.has(n));
    const from = picked.length && last.current ? order.indexOf(last.current) : -1;
    const all = run.every((n) => picked.includes(n));
    last.current = run.at(-1)!;
    if (range && from >= 0) {
      const at = [from, ...run.map((n) => order.indexOf(n))];
      const span = order.slice(Math.min(...at), Math.max(...at) + 1);
      onPick([...picked.filter((n) => !span.includes(n)), ...span]);
    } else if (add) onPick(all ? picked.filter((n) => !run.includes(n)) : [...picked.filter((n) => !run.includes(n)), ...run]);
    else onPick(all && picked.length === run.length ? [] : run);
  };
  return (
    <div className="min-w-0">
      <div className="pb-1 text-muted-foreground">{title}</div>
      <ul aria-label={title}>
        {runsOf(pins, joined, opened).map(({ pins: own, joined: done }) => {
          const run = own.map((p) => p.number);
          const span = run.length > 1 ? `${run[0]}–${run.at(-1)}` : run[0];
          const met = done ? run.map((n) => joined.get(n)!) : [];
          const on = run.every((n) => picked.includes(n));
          return (
            <li key={run[0]} className="relative">
              <button type="button" disabled={disabled || done} aria-pressed={on} aria-label={`${span}${met.length ? ` joined to ${met.join(", ")}` : ""} ${label(own[0]) || "—"}`} onClick={(event) => press(run, event.shiftKey, event.metaKey || event.ctrlKey)}
                className={cn("block w-full rounded px-1 py-0.5 text-left leading-tight", done && "opacity-50", on ? "bg-primary/15" : "enabled:hover:bg-accent")}>
                <span className="flex items-baseline gap-1.5">
                  <span className="shrink-0 font-mono text-muted-foreground">{span}</span>
                  {done ? <span className="shrink-0 font-mono">{`→ ${met.length > 1 ? `${met[0]}–${met.at(-1)}` : met[0]}`}</span> : null}
                  <span className="min-w-0" title={spelt(own[0].net ?? "") || undefined}><NetName>{label(own[0])}</NetName></span>
                </span>
              </button>
              {run.length > 1 && !done && !disabled ? (
                <Button size="icon-xs" variant="ghost" className="absolute right-0 top-0 text-muted-foreground" title="Show each pin" aria-label={`Show pins ${span}`} onClick={() => setOpened(new Set([...opened, ...run]))}><ChevronDown /></Button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Picked pins as the list shows them, whatever order they were clicked in. */
const asListed = (list: ViewPin[], picked: string[]) => list.map((p) => p.number).filter((n) => picked.includes(n));
const inOrder = (pins: ViewPin[]) => [...pins].sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));

/** Which pin meets which: the joined pairs by net, and the free pins of each side next to each other to join. A pin joined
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
  const [tab, setTab] = useState<string | null>(null);
  const shows = (...pins: ViewPin[]) => matches(filter, ...pins);
  const current = Object.fromEntries(connection.pins.map((p) => [p.a.number, p.b.number]));
  const free = (side: "a" | "b") => connection.unpaired.filter((u) => u.side === side).map((u) => u.pin);
  const [freeA, freeB] = [free("a"), free("b")];
  const store = (pairs: Record<string, string>) => {
    setPicked({ a: [], b: [] });
    // On a mate nothing said means the catalog's pins: none joined has to be said. A link then takes its wires'.
    onMap(Object.keys(pairs).length || connection.kind === "mate" ? { kind: "pin-map", pinMap: pairs } : null);
  };
  const here = connection.pins.filter((p) => kept.includes(p.a.number));
  const joined = { a: new Map(here.map((p) => [p.a.number, p.b.number])), b: new Map(here.map((p) => [p.b.number, p.a.number])) };
  const [listA, listB] = [inOrder([...freeA, ...here.map((p) => p.a)]), inOrder([...freeB, ...here.map((p) => p.b)])];
  const join = (a: string[], b: string[]) => store({ ...current, ...Object.fromEntries(a.map((n, i) => [n, b[i]])) });
  const byHand = (a: string[], b: string[]) => { setKept([...kept, ...a]); join(asListed(listA, a), asListed(listB, b)); };
  const pick = (side: "a" | "b", pins: string[]) => {
    // The first join must not turn the page.
    setTab("free");
    const next = { ...picked, [side]: pins };
    // One pin each side joins at once; more wait for the button.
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

  const loose = listA.length + listB.length > 0;
  const shown = tab ?? (connection.pins.length || !loose ? "joined" : "free");
  const lines = rows.map(({ a, b }) => {
    const [near, far] = [label(a), label(b)];
    // Units have no nets to tell their pins apart by; then the names do, else the numbers.
    const nets = [a, b].map((p) => (unconnected(p) ? "" : spelt(p.net ?? "")));
    return { id: a.number, whole: nets.some(Boolean) ? nets.join(" → ") : near || far ? undefined : a.number, net: near && far && near.toLowerCase() !== far.toLowerCase() ? `${near} → ${far}` : near || far, look: "", stops: [{ pin: a.number }, { pin: b.number }] };
  });

  return (
    <Tabs value={shown} onValueChange={setTab} className="gap-2 text-xs">
      <TabsList className="w-full">
        <TabsTrigger value="joined" className="flex-1 text-xs">{`Joined ${connection.pins.length}`}</TabsTrigger>
        <TabsTrigger value="free" disabled={!loose} className="flex-1 text-xs">Free</TabsTrigger>
      </TabsList>
      {connection.pins.length + connection.unpaired.length > 20 ? (
        <PinFilter value={filter} onChange={setFilter} />
      ) : null}
      <TabsContent value="free" className="space-y-2">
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
      {listA.length + listB.length > 0 ? (
        <div className="grid grid-cols-2 gap-2">
          <FreePins title={`${names.a} · ${freeA.length} free`} pins={listA.filter((p) => shows(p))} picked={picked.a} joined={joined.a} disabled={!canEdit} onPick={(pins) => pick("a", pins)} />
          <FreePins title={`${names.b} · ${freeB.length} free`} pins={listB.filter((p) => shows(p))} picked={picked.b} joined={joined.b} disabled={!canEdit} onPick={(pins) => pick("b", pins)} />
        </div>
      ) : null}
      </TabsContent>
      <TabsContent value="joined">
        <NetList label="Joined pins" lines={lines} onPick={onTrace && ((ids) => onTrace(ids[0]))} tools={(run) => {
          const own = run.map((l) => l.id);
          return [
            ...(onTrace ? [{ name: "Trace", icon: Waypoints, run: () => onTrace(own[0]) }] : []),
            ...(canEdit && connection.basis !== "wires" ? [{ name: "Separate", icon: X, run: () => store(Object.fromEntries(Object.entries(current).filter(([n]) => !own.includes(n)))) }] : []),
          ];
        }} />
      </TabsContent>
    </Tabs>
  );
}
