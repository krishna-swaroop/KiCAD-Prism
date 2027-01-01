/** The pins of a bought-in unit: pasted from a spreadsheet, read from a CSV file, copied from another unit or typed. */
import { useMemo, useRef, useState } from "react";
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
import { MAX_NAME, MAX_NUMBER, applyPinList, join, joinedTo, mergeConnectors, parsePinList, pinProblem, pinsOf, takePins, tidyJoins, usedPins, type PinAt } from "./pin-list";
import { same } from "./working-copy";

const MAX_FILE = 2_000_000;
const counted = (n: number, what: string) => `${n} ${what}${n === 1 ? "" : "s"}`;
const listed = (all: string[]) => (all.length > 6 ? `${all.slice(0, 6).join(", ")} +${all.length - 6}` : all.join(", "));

/** What a pin is joined to inside the unit; a click picks another pin of it. */
function JoinedPick({ connectors, at, disabled, onPick }: { connectors: TypedConnector[]; at: PinAt; disabled: boolean; onPick: (to: PinAt | null) => void }) {
  const [open, setOpen] = useState(false);
  const joined = joinedTo(connectors, at);
  const says = (p: PinAt) => (p.conn === at.conn ? p.number : `${p.conn}.${p.number}`);
  const text = listed(joined.map(says));
  const button = (
    <Button type="button" size="xs" variant="ghost" disabled={disabled} className="w-full justify-start font-mono font-normal" title={joined.map(says).join(", ") || undefined}
      aria-label={`Joined to pin ${at.number}`} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>
      <span className={cn("truncate", !text && "text-muted-foreground")}>{text || "—"}</span>
    </Button>
  );
  if (!open) return button;
  const taken = new Set(joined.map((p) => `${p.conn}/${p.number}`));
  const options = connectors.flatMap((c) => pinsOf(c).filter((p) => p.number.trim() && !p.noConnect && !(c.name === at.conn && p.number === at.number) && !taken.has(`${c.name}/${p.number}`))
    .map((p) => ({ value: `${c.name}/${p.number}`, code: p.number, label: p.name ?? "", group: c.name })));
  return (
    <PickList modal label={`Joined to pin ${at.number}`} options={options} clear={joined.length ? "Not joined" : undefined} onClose={() => setOpen(false)}
      onClear={() => { setOpen(false); onPick(null); }}
      onPick={(key) => { setOpen(false); const cut = key.indexOf("/"); onPick({ conn: key.slice(0, cut), number: key.slice(cut + 1) }); }}>{button}</PickList>
  );
}

export function PinListDialog({ id, document, start, canEdit = true, onOpenChange, onApply }: {
  id: string; /** Otherwise it is there to be read. */ canEdit?: boolean; document: SystemDocument; /** The connector to open on. */ start?: string; onOpenChange: (open: boolean) => void; onApply: (ops: Op[]) => void;
}) {
  const units = useMemo(() => (document.occurrences ?? []).filter((o) => o.kind === "device" && o.connectors), [document]);
  const unit = units.find((o) => o.id === id)!;
  // Someone else may change the unit while this is open.
  const [base] = useState<TypedConnector[]>(unit.connectors!);
  const [draft, setDraft] = useState(base);
  const [current, setCurrent] = useState<string | null>(start ?? unit.connectors![0]?.name ?? null);
  const [notes, setNotes] = useState<string[]>([]);
  const [also, setAlso] = useState<string[]>([]);
  const [leaving, setLeaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const at = draft.findIndex((c) => c.name === current);
  const pins = at >= 0 ? pinsOf(draft[at]) : [];
  const put = (next: TypedPin[]) => setDraft(tidyJoins(draft.map((c, i) => (i === at ? { ...c, pinCount: next.length, pins: next } : c))));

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
    take(await from.text());
  };

  const sources = units.filter((o) => o.id !== id && o.connectors!.some((c) => c.pins));
  const names = (all: TypedConnector[]) => all.map((c) => c.name).sort().join("/");
  const alike = units.filter((o) => o.id !== id && o.connectors!.length > 0 && names(o.connectors!) === names(unit.connectors!));
  const copy = (from: TypedConnector[]) => {
    const extra = from.filter((c) => c.pins && !draft.some((d) => d.name === c.name)).map(({ name, pinCount, pins: own, part }) => ({ name, pinCount, pins: own, ...(part ? { part } : {}) }));
    setDraft([...takePins(draft, from), ...extra]);
    setNotes([]);
    if (current === null) setCurrent(extra[0]?.name ?? null);
  };

  // Pins that links, sub-ports or wires are on and the list leaves out.
  const lost = [id, ...also].flatMap((o) => {
    const used = usedPins(document, o);
    return draft.flatMap((c) => {
      const own = new Set(pinsOf(c).map((p) => p.number));
      const gone = [...(used.get(c.name) ?? [])].filter((n) => !own.has(n));
      return gone.length ? [`${units.find((u) => u.id === o)!.name} ${c.name}: ${listed(gone)} in use`] : [];
    });
  });
  const problem = draft.map(pinProblem).find(Boolean) ?? null;
  const changed = JSON.stringify(draft) !== JSON.stringify(base) || also.length > 0;
  const tidy = draft.map((c) => (c.pins ? { ...c, pins: c.pins.map((p) => { const name = p.name?.trim(); return { ...(p.joined ? { joined: p.joined } : {}), ...(p.noConnect ? { noConnect: true } : {}), number: p.number.trim(), ...(name ? { name } : {}) }; }) } : c));
  const { clash, keep } = mergeConnectors(base, tidy, unit.connectors!);
  const save = (side: "mine" | "theirs") => {
    const made = keep(side);
    const ops = [id, ...also].flatMap((o): Op[] => {
      const own = units.find((u) => u.id === o)?.connectors;
      const connectors = o === id ? made : own && takePins(own, made);
      return connectors && !same(connectors, own) ? [{ op: "set-connectors", id: o, connectors }] : [];
    });
    if (ops.length) onApply(ops);
    onOpenChange(false);
  };
  const warnings = [...(problem ? [problem] : []), ...notes, ...lost];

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
                {pins.map((pin, i) => {
                  const set = (patch: Partial<TypedPin>) => put(pins.map((p, j) => (j === i ? { ...p, ...patch } : p)));
                  return (
                    <tr key={i} className="border-t">
                      <td className="px-1"><Input className="h-7 border-transparent bg-transparent font-mono shadow-none dark:bg-transparent" readOnly={!canEdit} aria-label={`Number of pin ${i + 1}`} maxLength={MAX_NUMBER} value={pin.number} onChange={(event) => set({ number: event.target.value })} /></td>
                      <td className="px-1"><Input className="h-7 border-transparent bg-transparent shadow-none dark:bg-transparent" readOnly={!canEdit} aria-label={`Name of pin ${pin.number}`} maxLength={MAX_NAME} value={pin.name ?? ""} onChange={(event) => set({ name: event.target.value })} /></td>
                      <td><JoinedPick connectors={draft} at={{ conn: current!, number: pin.number }} disabled={!canEdit || !pin.number.trim() || Boolean(pin.noConnect)} onPick={(to) => setDraft(join(draft, { conn: current!, number: pin.number }, to))} /></td>
                      <td className="whitespace-nowrap">
                        <Button size="icon-xs" variant="ghost" title="Do not connect" disabled={!canEdit} aria-label={`Do not connect pin ${pin.number}`} aria-pressed={Boolean(pin.noConnect)}
                          className={pin.noConnect ? "text-warning-text" : "text-muted-foreground/50"} onClick={() => set({ noConnect: pin.noConnect ? undefined : true })}><Ban /></Button>
                        {canEdit ? <Button size="icon-xs" variant="ghost" title="Remove" aria-label={`Remove pin ${pin.number}`} disabled={pins.length === 1} onClick={() => put(pins.filter((_, j) => j !== i))}><X /></Button> : null}
                      </td>
                    </tr>
                  );
                })}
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
                <Checkbox checked={also.includes(o.id)} onCheckedChange={(on) => setAlso(on ? [...also, o.id] : also.filter((x) => x !== o.id))} />
                <span className="min-w-0 truncate">{o.name}</span>
              </label>
            ))}
          </fieldset>
        ) : null}
        <DialogFooter className={cn("items-center")}>
          <span className="mr-auto text-xs text-muted-foreground">{counted(draft.length, "connector")} · {counted(draft.reduce((n, c) => n + pinsOf(c).filter((p) => p.name?.trim()).length, 0), "pin")} named</span>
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
