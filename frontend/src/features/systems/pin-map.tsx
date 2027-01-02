import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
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

const matches = (needle: string, ...pins: ViewPin[]) => !needle || pins.some((p) => `${p.number} ${p.name ?? ""} ${spelt(p.net ?? "")}`.toLowerCase().includes(needle));

const ConnectorPinRow = memo(function ConnectorPinRow({ pin, unit, taken, onTrace }: {
  pin: ViewPin; unit?: boolean; taken?: string; onTrace: (pin: string) => void;
}) {
  return (
    <li>
      <button type="button" disabled={!unit && unconnected(pin)} aria-label={`Trace ${pin.number} ${label(pin)}`} onClick={() => onTrace(pin.number)}
        className="group flex w-full items-center justify-between gap-2 rounded px-1 py-0.5 text-left enabled:hover:bg-accent">
        <Cell pin={pin} tone={unit ? "text-foreground" : undefined} />
        <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground"><Waypoints className="size-3 opacity-0 group-enabled:group-hover:opacity-100" aria-hidden /><span className="font-mono">{taken}</span></span>
      </button>
    </li>
  );
});

/** A connector's pins; a click follows that pin's net, or on a unit where the pin goes. */
export function ConnectorPins({ pins, unit, takenBy, onTrace }: { pins: ViewPin[]; unit?: boolean; /** The connections a pin is joined in, by its number. */ takenBy?: ReadonlyMap<string, string>; onTrace: (pin: string) => void }) {
  const [filter, setFilter] = useState("");
  const needle = filter.trim().toLowerCase();
  const visible = useMemo(() => (needle ? pins.filter((p) => matches(needle, p)) : pins), [pins, needle]);
  return (
    <div className="space-y-2 text-xs">
      {pins.length > 20 ? <PinFilter value={filter} onChange={setFilter} /> : null}
      <ul aria-label="Pins">
        {visible.map((pin) => (
          <ConnectorPinRow key={pin.number} pin={pin} unit={unit} taken={takenBy?.get(pin.number)} onTrace={onTrace} />
        ))}
      </ul>
    </div>
  );
}

interface PinRun { pins: ViewPin[]; numbers: string[]; span: string; joined: boolean }
/** Pins next to each other on one net, as one row; those `opened` stay single. */
function runsOf(pins: ViewPin[], joined: Map<string, string>, opened: ReadonlySet<string>): PinRun[] {
  const runs: { pins: ViewPin[]; joined: boolean }[] = [];
  for (const pin of pins) {
    const last = runs.at(-1);
    const before = last?.pins.at(-1);
    if (last && before && !unconnected(pin) && pin.net === before.net && !opened.has(pin.number) && !opened.has(before.number) && last.joined === joined.has(pin.number)) last.pins.push(pin);
    else runs.push({ pins: [pin], joined: joined.has(pin.number) });
  }
  return runs.map((r) => {
    const numbers = r.pins.map((p) => p.number);
    return { ...r, numbers, span: numbers.length > 1 ? `${numbers[0]}–${numbers.at(-1)}` : numbers[0] };
  });
}

const FreePinRow = memo(function FreePinRow({ run, met, on, disabled, onPress, onOpen }: {
  run: PinRun; met: string; on: boolean; disabled: boolean;
  onPress: (numbers: string[], range: boolean, add: boolean) => void;
  onOpen: (numbers: string[]) => void;
}) {
  const { pins: own, numbers, span, joined: done } = run;
  return (
    <li className="relative">
      <button type="button" disabled={disabled || done} aria-pressed={on} aria-label={`${span}${met ? ` joined to ${met}` : ""} ${label(own[0]) || "—"}`}
        onClick={(event) => onPress(numbers, event.shiftKey, event.metaKey || event.ctrlKey)}
        className={cn("block w-full rounded px-1 py-0.5 text-left leading-tight", done && "opacity-50", on ? "bg-primary/15" : "enabled:hover:bg-accent")}>
        <span className="flex items-baseline gap-1.5">
          <span className="shrink-0 font-mono text-muted-foreground">{span}</span>
          {done ? <span className="shrink-0 font-mono">{`→ ${numbers.length > 1 ? `${met.split(", ")[0]}–${met.split(", ").at(-1)}` : met}`}</span> : null}
          <span className="min-w-0" title={spelt(own[0].net ?? "") || undefined}><NetName>{label(own[0])}</NetName></span>
        </span>
      </button>
      {numbers.length > 1 && !done && !disabled ? (
        <Button size="icon-xs" variant="ghost" className="absolute right-0 top-0 text-muted-foreground" title="Show each pin" aria-label={`Show pins ${span}`} onClick={() => onOpen(numbers)}><ChevronDown /></Button>
      ) : null}
    </li>
  );
});

/** The free pins of one side. A click picks a row, all of a net's pins side by side; Shift-click everything up to it. */
const FreePins = memo(function FreePins({ title, pins, picked, joined, disabled, onPick }: {
  title: string; pins: ViewPin[]; picked: string[]; /** Pins joined just now, with what they met. */ joined: Map<string, string>; disabled: boolean; onPick: (pins: string[]) => void;
}) {
  const last = useRef<string | null>(null);
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const pickedSet = useMemo(() => new Set(picked), [picked]);
  const runs = useMemo(() => runsOf(pins, joined, opened), [pins, joined, opened]);
  const stateRef = useRef({ pins, picked, pickedSet, joined, onPick });
  useEffect(() => { stateRef.current = { pins, picked, pickedSet, joined, onPick }; });

  const press = useCallback((run: string[], range: boolean, add: boolean) => {
    const { pins: curPins, picked: curPicked, pickedSet: curSet, joined: curJoined, onPick: notify } = stateRef.current;
    const order = curPins.map((p) => p.number).filter((n) => !curJoined.has(n));
    const from = curPicked.length && last.current ? order.indexOf(last.current) : -1;
    const all = run.every((n) => curSet.has(n));
    last.current = run.at(-1)!;
    if (range && from >= 0) {
      const at = [from, ...run.map((n) => order.indexOf(n))];
      const span = order.slice(Math.min(...at), Math.max(...at) + 1);
      const spanSet = new Set(span);
      notify([...curPicked.filter((n) => !spanSet.has(n)), ...span]);
    } else if (add) {
      const runSet = new Set(run);
      notify(all ? curPicked.filter((n) => !runSet.has(n)) : [...curPicked.filter((n) => !runSet.has(n)), ...run]);
    } else notify(all && curPicked.length === run.length ? [] : run);
  }, []);

  const openRun = useCallback((run: string[]) => setOpened((prev) => new Set([...prev, ...run])), []);

  return (
    <div className="min-w-0">
      <div className="pb-1 text-muted-foreground">{title}</div>
      <ul aria-label={title}>
        {runs.map((run) => {
          const met = run.joined ? run.numbers.map((n) => joined.get(n)!).join(", ") : "";
          const on = run.numbers.every((n) => pickedSet.has(n));
          return <FreePinRow key={run.numbers[0]} run={run} met={met} on={on} disabled={disabled} onPress={press} onOpen={openRun} />;
        })}
      </ul>
    </div>
  );
});

/** Picked pins as the list shows them, whatever order they were clicked in. */
const asListed = (list: ViewPin[], picked: string[]) => {
  const wanted = new Set(picked);
  return list.map((p) => p.number).filter((n) => wanted.has(n));
};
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
  const needle = filter.trim().toLowerCase();

  const current = useMemo(() => Object.fromEntries(connection.pins.map((p) => [p.a.number, p.b.number])), [connection.pins]);
  const [freeA, freeB] = useMemo(() => {
    const a: ViewPin[] = [];
    const b: ViewPin[] = [];
    for (let i = 0; i < connection.unpaired.length; i += 1) {
      const u = connection.unpaired[i];
      if (u.side === "a") a.push(u.pin); else b.push(u.pin);
    }
    return [a, b];
  }, [connection.unpaired]);

  const { joinedA, joinedB, listA, listB } = useMemo(() => {
    const keptSet = new Set(kept);
    const here = kept.length ? connection.pins.filter((p) => keptSet.has(p.a.number)) : [];
    const jA = new Map(here.map((p) => [p.a.number, p.b.number]));
    const jB = new Map(here.map((p) => [p.b.number, p.a.number]));
    return {
      joinedA: jA,
      joinedB: jB,
      listA: inOrder([...freeA, ...here.map((p) => p.a)]),
      listB: inOrder([...freeB, ...here.map((p) => p.b)]),
    };
  }, [connection.pins, freeA, freeB, kept]);

  const shownA = useMemo(() => (needle ? listA.filter((p) => matches(needle, p)) : listA), [listA, needle]);
  const shownB = useMemo(() => (needle ? listB.filter((p) => matches(needle, p)) : listB), [listB, needle]);

  const store = useCallback((pairs: Record<string, string>) => {
    setPicked({ a: [], b: [] });
    // On a mate nothing said means the catalog's pins: none joined has to be said. A link then takes its wires'.
    onMap(Object.keys(pairs).length || connection.kind === "mate" ? { kind: "pin-map", pinMap: pairs } : null);
  }, [onMap, connection.kind]);
  const join = useCallback((a: string[], b: string[]) => store({ ...current, ...Object.fromEntries(a.map((n, i) => [n, b[i]])) }), [store, current]);
  const byHand = useCallback((a: string[], b: string[]) => {
    setKept((prev) => [...prev, ...a]);
    join(asListed(listA, a), asListed(listB, b));
  }, [join, listA, listB]);

  const pickRef = useRef({ picked, byHand });
  useEffect(() => { pickRef.current = { picked, byHand }; });
  const pickSide = useCallback((side: "a" | "b", pins: string[]) => {
    // The first join must not turn the page.
    setTab("free");
    const next = { ...pickRef.current.picked, [side]: pins };
    // One pin each side joins at once; more wait for the button.
    if (next.a.length === 1 && next.b.length === 1) pickRef.current.byHand(next.a, next.b);
    else setPicked(next);
  }, []);
  const pickA = useCallback((pins: string[]) => pickSide("a", pins), [pickSide]);
  const pickB = useCallback((pins: string[]) => pickSide("b", pins), [pickSide]);

  const ready = picked.a.length > 0 && picked.a.length === picked.b.length;
  const byNumber = useMemo(() => {
    if (connection.pins.length > 0) return false;
    const numbers = new Set(freeB.map((p) => p.number));
    return freeA.some((p) => numbers.has(p.number));
  }, [connection.pins.length, freeA, freeB]);

  // Offers that were there stay, greyed: a row of buttons that shrinks would move the list too.
  const [offered, setOffered] = useState({ byNet: false, byNumber: false });
  const byNet = connection.proposed.length > 0;
  if ((byNet && !offered.byNet) || (byNumber && !offered.byNumber)) setOffered({ byNet: offered.byNet || byNet, byNumber: offered.byNumber || byNumber });

  const loose = listA.length + listB.length > 0;
  const shown = tab ?? (connection.pins.length || !loose ? "joined" : "free");
  const lines = useMemo(() => {
    if (shown !== "joined") return [];
    const rows = needle ? connection.pins.filter((p) => matches(needle, p.a, p.b)) : connection.pins;
    return rows.map(({ a, b }) => {
      const [near, far] = [label(a), label(b)];
      // Units have no nets to tell their pins apart by; then the names do, else the numbers.
      const nets = [a, b].map((p) => (unconnected(p) ? "" : spelt(p.net ?? "")));
      return { id: a.number, whole: nets.some(Boolean) ? nets.join(" → ") : near || far ? undefined : a.number, net: near && far && near.toLowerCase() !== far.toLowerCase() ? `${near} → ${far}` : near || far, look: "", stops: [{ pin: a.number }, { pin: b.number }] };
    });
  }, [shown, connection.pins, needle]);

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
          <FreePins title={`${names.a} · ${freeA.length} free`} pins={shownA} picked={picked.a} joined={joinedA} disabled={!canEdit} onPick={pickA} />
          <FreePins title={`${names.b} · ${freeB.length} free`} pins={shownB} picked={picked.b} joined={joinedB} disabled={!canEdit} onPick={pickB} />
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
