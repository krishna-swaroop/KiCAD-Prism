/** The pins of a bought-in unit: pasted from a spreadsheet, read from a CSV file, copied from another unit or typed. */
import { createContext, memo, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { Ban, FileUp, Plus, TriangleAlert, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

import type { Op, SystemDocument, TypedConnector, TypedPin } from "./api";
import { PickList } from "./harness/pick-list";
import { MAX_NAME, MAX_NUMBER, applyPinList, join, joinIndex, mergeConnectors, parsePinList, pinProblem, pinsOf, takePins, tidyJoins, usedPins, type PinAt } from "./pin-list";
import { same } from "./working-copy";

const MAX_FILE = 2_000_000;
const EMPTY_PINS: PinAt[] = [];
const counted = (n: number, what: string) => `${n} ${what}${n === 1 ? "" : "s"}`;
const listed = (all: string[]) => (all.length > 6 ? `${all.slice(0, 6).join(", ")} +${all.length - 6}` : all.join(", "));
const connectorSignature = (all: TypedConnector[]) => all.map((c) => c.name).sort().join("/");

/** The unit as it is being written. Only an open list reads it, so the rows are not drawn again for it. */
const Draft = createContext<TypedConnector[]>([]);

/** What a pin is joined to inside the unit; a click picks another pin of it. */
function JoinedPick({ joined, at, disabled, onPick }: {
  joined: readonly PinAt[]; at: PinAt; disabled: boolean; onPick: (to: PinAt | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const says = (p: PinAt) => (p.conn === at.conn ? p.number : `${p.conn}.${p.number}`);
  const text = listed(joined.map(says));
  const button = (
    <Button type="button" size="xs" variant="ghost" disabled={disabled} className="w-full justify-start font-mono font-normal" title={joined.map(says).join(", ") || undefined}
      aria-label={`Joined to pin ${at.number}`} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>
      <span className={cn("truncate", !text && "text-muted-foreground")}>{text || "—"}</span>
    </Button>
  );
  if (!open) return button;
  return <JoinedList joined={joined} at={at} onClose={() => setOpen(false)} onPick={(to) => { setOpen(false); onPick(to); }}>{button}</JoinedList>;
}

function JoinedList({ joined, at, children, onClose, onPick }: {
  joined: readonly PinAt[]; at: PinAt; children: ReactNode; onClose: () => void; onPick: (to: PinAt | null) => void;
}) {
  const connectors = useContext(Draft);
  const taken = new Set(joined.map((p) => `${p.conn}/${p.number}`));
  const options = connectors.flatMap((c) => pinsOf(c).filter((p) => p.number.trim() && !p.noConnect && !(c.name === at.conn && p.number === at.number) && !taken.has(`${c.name}/${p.number}`))
    .map((p) => ({ value: `${c.name}/${p.number}`, code: p.number, label: p.name ?? "", group: c.name })));
  return (
    <PickList modal label={`Joined to pin ${at.number}`} options={options} clear={joined.length ? "Not joined" : undefined} onClose={onClose}
      onClear={() => onPick(null)}
      onPick={(key) => { const cut = key.indexOf("/"); onPick({ conn: key.slice(0, cut), number: key.slice(cut + 1) }); }}>{children}</PickList>
  );
}

const PinRow = memo(function PinRow({ index, pin, conn, joined, canEdit, sole, onPatch, onJoin, onRemove }: {
  index: number; pin: TypedPin; conn: string; joined: readonly PinAt[]; canEdit: boolean; sole: boolean;
  onPatch: (index: number, patch: Partial<TypedPin>) => void;
  onJoin: (at: PinAt, to: PinAt | null) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <tr className="border-t">
      <td className="px-1"><Input className="h-7 border-transparent bg-transparent font-mono shadow-none dark:bg-transparent" readOnly={!canEdit} aria-label={`Number of pin ${index + 1}`} maxLength={MAX_NUMBER} value={pin.number} onChange={(event) => onPatch(index, { number: event.target.value })} /></td>
      <td className="px-1"><Input className="h-7 border-transparent bg-transparent shadow-none dark:bg-transparent" readOnly={!canEdit} aria-label={`Name of pin ${pin.number}`} maxLength={MAX_NAME} value={pin.name ?? ""} onChange={(event) => onPatch(index, { name: event.target.value })} /></td>
      <td><JoinedPick joined={joined} at={{ conn, number: pin.number }} disabled={!canEdit || !pin.number.trim() || Boolean(pin.noConnect)} onPick={(to) => onJoin({ conn, number: pin.number }, to)} /></td>
      <td className="whitespace-nowrap">
        <Button size="icon-xs" variant="ghost" title="Do not connect" disabled={!canEdit} aria-label={`Do not connect pin ${pin.number}`} aria-pressed={Boolean(pin.noConnect)}
          className={pin.noConnect ? "text-warning-text" : "text-muted-foreground/50"} onClick={() => onPatch(index, { noConnect: pin.noConnect ? undefined : true })}><Ban /></Button>
        {canEdit ? <Button size="icon-xs" variant="ghost" title="Remove" aria-label={`Remove pin ${pin.number}`} disabled={sole} onClick={() => onRemove(index)}><X /></Button> : null}
      </td>
    </tr>
  );
});

export function PinListDialog({ id, document, start, canEdit = true, onOpenChange, onApply }: {
  id: string; /** Otherwise it is there to be read. */ canEdit?: boolean; document: SystemDocument; /** The connector to open on. */ start?: string; onOpenChange: (open: boolean) => void; onApply: (ops: Op[]) => void;
}) {
  const units = useMemo(() => (document.occurrences ?? []).filter((o) => o.kind === "device" && o.connectors), [document]);
  const unitById = useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);
  const unit = unitById.get(id)!;
  // Someone else may change this unit or any "Also for" copy while the dialog is open.
  const [base] = useState<TypedConnector[]>(unit.connectors!);
  const [otherBases, setOtherBases] = useState<Map<string, TypedConnector[]>>(() => new Map(units.map((u) => [u.id, u.connectors!])));
  const [draft, setDraft] = useState(base);
  const [current, setCurrent] = useState<string | null>(start ?? unit.connectors![0]?.name ?? null);
  const [notes, setNotes] = useState<string[]>([]);
  const [also, setAlso] = useState<string[]>([]);
  const [leaving, setLeaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const at = draft.findIndex((c) => c.name === current);
  const pins = useMemo(() => (at >= 0 ? pinsOf(draft[at]) : []), [draft, at]);
  const put = useCallback((next: TypedPin[]) => {
    setDraft((prev) => {
      const idx = prev.findIndex((c) => c.name === current);
      if (idx < 0) return prev;
      return tidyJoins(prev.map((c, i) => (i === idx ? { ...c, pinCount: next.length, pins: next } : c)));
    });
  }, [current]);
  const patchPin = useCallback((index: number, patch: Partial<TypedPin>) => {
    setDraft((prev) => {
      const idx = prev.findIndex((c) => c.name === current);
      if (idx < 0) return prev;
      const own = pinsOf(prev[idx]);
      const next = own.map((p, j) => (j === index ? { ...p, ...patch } : p));
      return tidyJoins(prev.map((c, i) => (i === idx ? { ...c, pinCount: next.length, pins: next } : c)));
    });
  }, [current]);
  const removePin = useCallback((index: number) => {
    setDraft((prev) => {
      const idx = prev.findIndex((c) => c.name === current);
      if (idx < 0) return prev;
      const own = pinsOf(prev[idx]).filter((_, j) => j !== index);
      return tidyJoins(prev.map((c, i) => (i === idx ? { ...c, pinCount: own.length, pins: own } : c)));
    });
  }, [current]);
  const joinPin = useCallback((from: PinAt, to: PinAt | null) => {
    setDraft((prev) => join(prev, from, to));
  }, []);

  const take = (text: string) => {
    const list = parsePinList(text, draft.map((c) => c.name));
    if (!list.length) { toast.warning("No pins found"); return; }
    const made = applyPinList(draft, current, list);
    setDraft(made.connectors);
    setNotes(made.problems);
    if (made.first && made.connectors.some((c) => c.name === made.first)) setCurrent(made.first);
  };
  const read = async (from: File | undefined) => {
    if (!from) return;
    if (from.size > MAX_FILE) { toast.warning(`${from.name} is over 2 MB`); return; }
    try { take(await from.text()); } catch { toast.warning(`Could not read ${from.name}`); }
  };

  const sources = useMemo(() => units.filter((o) => o.id !== id && o.connectors!.some((c) => c.pins)), [units, id]);
  const alike = useMemo(() => {
    const ownNames = connectorSignature(unit.connectors!);
    return units.filter((o) => o.id !== id && o.connectors!.length > 0 && connectorSignature(o.connectors!) === ownNames);
  }, [units, id, unit]);
  const copy = (from: TypedConnector[]) => {
    const extra = from.filter((c) => c.pins && !draft.some((d) => d.name === c.name)).map(({ name, pinCount, pins: own, part }) => ({ name, pinCount, pins: own, ...(part ? { part } : {}) }));
    setDraft([...takePins(draft, from), ...extra]);
    setNotes([]);
    if (current === null) setCurrent(extra[0]?.name ?? null);
  };

  // Precompute used pins per checked occurrence only when the document or selection changes, not per keystroke.
  const usedByUnit = useMemo(() => [id, ...also].map((o) => ({
    id: o,
    name: unitById.get(o)?.name ?? o,
    used: usedPins(document, o),
  })), [document, unitById, id, also]);

  // Pins that links, sub-ports or wires are on and the list leaves out.
  const lost = useMemo(() => usedByUnit.flatMap(({ name, used }) => draft.flatMap((c) => {
    const taken = used.get(c.name);
    if (!taken?.size) return [];
    const own = new Set(pinsOf(c).map((p) => p.number));
    const gone = [...taken].filter((n) => !own.has(n));
    return gone.length ? [`${name} ${c.name}: ${listed(gone)} in use`] : [];
  })), [usedByUnit, draft]);

  const joinMap = useMemo(() => joinIndex(draft), [draft]);
  const joinedPerPin = useMemo(() => pins.map((pin) => {
    if (!pin.joined || current === null) return EMPTY_PINS;
    const group = joinMap.get(pin.joined);
    if (!group || group.length <= 1) return EMPTY_PINS;
    return group.filter((p) => !(p.conn === current && p.number === pin.number));
  }), [pins, joinMap, current]);

  const problem = useMemo(() => draft.map(pinProblem).find(Boolean) ?? null, [draft]);
  const changed = useMemo(() => !same(draft, base) || also.length > 0, [draft, base, also]);
  const tidy = useMemo(() => draft.map((c) => (c.pins ? {
    ...c,
    pins: c.pins.map((p) => {
      const name = p.name?.trim();
      return { ...(p.joined ? { joined: p.joined } : {}), ...(p.noConnect ? { noConnect: true } : {}), number: p.number.trim(), ...(name ? { name } : {}) };
    }),
  } : c)), [draft]);

  const { clash, resolve } = useMemo(() => {
    const primary = mergeConnectors(base, tidy, unit.connectors!);
    const previewMine = primary.keep("mine");
    const clashes = [...primary.clash];
    for (const otherId of also) {
      const other = unitById.get(otherId);
      if (!other?.connectors) continue;
      const otherBase = otherBases.get(otherId) ?? other.connectors;
      const merged = mergeConnectors(otherBase, takePins(otherBase, previewMine), other.connectors);
      for (const name of merged.clash) clashes.push(`${other.name} ${name}`);
    }
    const resolveFor = (side: "mine" | "theirs"): Op[] => {
      const made = primary.keep(side);
      const ops: Op[] = [];
      if (!same(made, unit.connectors)) ops.push({ op: "set-connectors", id, connectors: made });
      for (const otherId of also) {
        const other = unitById.get(otherId);
        if (!other?.connectors) continue;
        const otherBase = otherBases.get(otherId) ?? other.connectors;
        const connectors = mergeConnectors(otherBase, takePins(otherBase, made), other.connectors).keep(side);
        if (!same(connectors, other.connectors)) ops.push({ op: "set-connectors", id: otherId, connectors });
      }
      return ops;
    };
    return { clash: clashes, resolve: resolveFor };
  }, [base, tidy, unit, unitById, id, also, otherBases]);

  const save = (side: "mine" | "theirs") => {
    const ops = resolve(side);
    if (ops.length) onApply(ops);
    onOpenChange(false);
  };
  const warnings = [...(problem ? [problem] : []), ...notes, ...lost];
  const namedCount = useMemo(() => draft.reduce((n, c) => n + pinsOf(c).filter((p) => p.name?.trim()).length, 0), [draft]);

  return (
    <Dialog open onOpenChange={(open) => { if (!open && changed && !leaving) setLeaving(true); else onOpenChange(open); }}>
      <DialogContent aria-describedby={undefined} className="max-h-[100dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{unit.name} pins</DialogTitle></DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          {draft.length ? (
            <Select value={current ?? undefined} onValueChange={setCurrent}>
              <SelectTrigger size="sm" className="w-36" aria-label="Connector"><SelectValue /></SelectTrigger>
              <SelectContent>{draft.map((c) => <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          ) : null}
          {canEdit ? <>
          <Input className="h-8 min-w-0 flex-1" aria-label="Paste pins" placeholder="Paste from a spreadsheet" value="" onChange={() => undefined}
            onPaste={(event) => { event.preventDefault(); take(event.clipboardData.getData("text/plain")); }} />
          <Button size="sm" variant="outline" onClick={() => file.current?.click()}><FileUp /> CSV</Button>
          <input ref={file} type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values" className="hidden" aria-label="Pin list file"
            onChange={(event) => { void read(event.target.files?.[0]); event.target.value = ""; }} />
          {sources.length ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button size="sm" variant="outline">Copy from</Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-h-72 overflow-y-auto">
                {sources.map((o) => <DropdownMenuItem key={o.id} onSelect={() => copy(o.connectors!)}>{o.name}</DropdownMenuItem>)}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
          </> : null}
        </div>
        {at >= 0 ? (
          <div className="max-h-[50vh] overflow-y-auto rounded-md border">
            <table className="w-full text-sm" aria-label={`Pins of ${current}`}>
              <thead className="sticky top-0 z-sticky bg-card text-left text-xs text-muted-foreground">
                <tr><th className="w-24 px-3 py-1.5 font-medium">Pin</th><th className="px-3 py-1.5 font-medium">Name</th><th className="w-32 px-2 py-1.5 font-medium">Joined to</th><th className="w-16" /></tr>
              </thead>
              <tbody>
                <Draft.Provider value={draft}>{pins.map((pin, i) => (
                  <PinRow key={i} index={i} pin={pin} conn={current!} joined={joinedPerPin[i]} canEdit={canEdit} sole={pins.length === 1}
                    onPatch={patchPin} onJoin={joinPin} onRemove={removePin} />
                ))}</Draft.Provider>
              </tbody>
            </table>
            {canEdit ? <Button size="xs" variant="ghost" className="m-1" onClick={() => { let n = pins.length + 1; while (pins.some((p) => p.number === String(n))) n += 1; put([...pins, { number: String(n) }]); }}><Plus /> Pin</Button> : null}
          </div>
        ) : null}
        {warnings.length ? (
          <ul aria-label="Problems" className="max-h-24 space-y-0.5 overflow-y-auto text-xs">
            {warnings.map((text) => <li key={text} className="flex items-start gap-1.5"><TriangleAlert className="mt-0.5 size-3 shrink-0 text-warning-text" aria-hidden />{text}</li>)}
          </ul>
        ) : null}
        {canEdit && alike.length ? (
          <fieldset className="max-h-32 overflow-y-auto">
            <legend className="mb-1 text-xs font-medium">Also for</legend>
            {alike.map((o) => (
              <label key={o.id} className="flex items-center gap-2 rounded-md px-1 py-1 text-sm hover:bg-accent">
                <Checkbox checked={also.includes(o.id)} onCheckedChange={(on) => {
                  if (on && !otherBases.has(o.id)) setOtherBases((prev) => new Map(prev).set(o.id, o.connectors!));
                  setAlso(on ? [...also, o.id] : also.filter((x) => x !== o.id));
                }} />
                <span className="min-w-0 truncate">{o.name}</span>
              </label>
            ))}
          </fieldset>
        ) : null}
        <DialogFooter className={cn("items-center")}>
          <span className="mr-auto text-xs text-muted-foreground">{counted(draft.length, "connector")} · {counted(namedCount, "pin")} named</span>
          {asking && clash.length ? (
            <>
              <span role="alert" className="text-xs text-destructive-text">{`Someone else changed ${listed(clash)}`}</span>
              <Button variant="outline" disabled={problem !== null} onClick={() => save("mine")}>Keep mine</Button>
              <Button variant="outline" disabled={problem !== null} onClick={() => save("theirs")}>Keep theirs</Button>
            </>
          ) : leaving ? (
            <>
              <Button variant="outline" onClick={() => setLeaving(false)}>Keep editing</Button>
              <Button variant="destructive" onClick={() => onOpenChange(false)}>Discard changes</Button>
            </>
          ) : <Button variant="outline" onClick={() => onOpenChange(false)}>{canEdit ? "Cancel" : "Close"}</Button>}
          {!canEdit || (asking && clash.length) ? null : <Button disabled={!changed || problem !== null} onClick={() => { if (clash.length) setAsking(true); else save("mine"); }}>Save</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
