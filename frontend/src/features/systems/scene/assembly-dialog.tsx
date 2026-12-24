import { useMemo, useRef, useState } from "react";
import { Check, ChevronDown, ChevronRight, FileUp, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useVirtualViewport } from "@/hooks/use-virtual-viewport";
import { useServerState } from "@/lib/server-state";
import { cn } from "@/lib/utils";

import { addAssembly, cutModels, readAssembly, type AssemblyFile, type AssemblyPlacement, type AssemblyUse, type Bounds, type Op, type SystemDocument, type SystemModel } from "../api";
import { PickList } from "../harness/pick-list";
import {
  acceptOps, changesIn, distance, lacks, nameRows, needsShape, picksOf, pinsIn, readTree, shapesToRead, takeOps, targetsFor, thingNames, USES, type Change, type Marks, type Shapes, type Targets,
} from "./assembly";

/** How many shapes one request reads. */
const BATCH = 12;
const NOTHING = "none";
const GRID = "grid grid-cols-[1.5rem_minmax(0,1fr)_minmax(0,14rem)_3rem_10rem_11rem] items-center gap-2 px-2";
const FIELD = "h-7 w-full text-xs data-[size=sm]:h-7";

interface Props {
  systemId: string; /** A file that came in since the one the system uses. */ newest: string | null; document: SystemDocument; /** The boxes of what is in the system. */ sizes: ReadonlyMap<string, Bounds | null>; /** Where the sheet ends. */ below: number;
  onOpenChange: (open: boolean) => void; onApply: (ops: Op[]) => void;
}

/** The mechanical team's CAD assembly: which of its parts are things of this system, and what a newer file moves. */
export function AssemblyDialog(props: Props) {
  const { systemId, document, onOpenChange } = props;
  const [file, setFile] = useState(props.newest ?? document.assembly?.file ?? null);
  const [reading, setReading] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const etag = document.assembly?.file ?? "";
  const { data, error } = useServerState(file ? ["systems", "assembly", systemId, file, etag] : null, (signal) => readAssembly(systemId, file!, signal), { keepPrevious: true });
  const found = data?.key === file ? data : undefined;
  const bringIn = async (picked: File | undefined) => {
    if (!picked) return;
    setReading(picked.name);
    try { setFile((await addAssembly(systemId, picked)).key); } catch (failure) { toast.error(failure instanceof Error ? failure.message : "Could not read the file"); } finally {
      setReading(null);
      if (input.current) input.current.value = "";
    }
  };
  const newer = found && document.assembly && found.key !== document.assembly.file;
  return (
    <Dialog open onOpenChange={(open) => { if (!busy) onOpenChange(open); }}>
      <DialogContent aria-describedby={undefined} className="flex h-[85vh] max-w-6xl flex-col gap-3 sm:max-w-6xl">
        <DialogHeader className="flex-row items-center gap-3 pr-8">
          <DialogTitle className="shrink-0">CAD assembly</DialogTitle>
          <span className="min-w-0 truncate text-xs text-muted-foreground">{reading ?? found?.name}</span>
          <Button size="sm" variant={file ? "outline" : "default"} className="ml-auto" disabled={reading !== null || busy} onClick={() => input.current?.click()}>
            {reading ? <Loader2 className="animate-spin" /> : <FileUp />} {reading ? "Reading" : file ? "New version" : "Choose STEP file"}
          </Button>
          <input ref={input} type="file" accept=".step,.stp" hidden aria-label="STEP file" onChange={(event) => void bringIn(event.target.files?.[0])} />
        </DialogHeader>
        {found && !reading ? (newer ? <Review key={found.key} {...props} file={found} onBusy={setBusy} /> : <Parts key={found.key} {...props} file={found} onBusy={setBusy} />) : (
          <div className="flex flex-1 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
            {error ? <span className="text-destructive-text">{error.message}</span> : reading || file ? <Loader2 className="size-5 animate-spin" aria-label="Loading" /> : "No file"}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** The shapes of `paths`, a few at a time. */
async function readShapes(systemId: string, key: string, paths: string[], onDone: (n: number) => void): Promise<Shapes> {
  const out = new Map<string, { model: SystemModel | null; reason: string | null }>();
  for (let i = 0; i < paths.length; i += BATCH) {
    onDone(i);
    for (const { path, ...shape } of (await cutModels(systemId, key, paths.slice(i, i + BATCH))).items) out.set(path, shape);
  }
  return out;
}

/** Runs one long step of the dialog, with how far it is. */
function useWork(onBusy: (busy: boolean) => void) {
  const [done, setDone] = useState<number | null>(null);
  const run = async (work: (onDone: (n: number) => void) => Promise<void>) => {
    setDone(0);
    onBusy(true);
    try { await work(setDone); } catch (failure) { toast.error(failure instanceof Error ? failure.message : "Could not read the shapes"); } finally { setDone(null); onBusy(false); }
  };
  return { done, run };
}

type Step = Props & { file: AssemblyFile; onBusy: (busy: boolean) => void };

function Parts({ systemId, document, sizes, below, file, onApply, onOpenChange, onBusy }: Step) {
  const tree = useMemo(() => readTree(file.placements), [file.placements]);
  const [marks, setMarks] = useState<Marks>(document.assembly?.marks ?? {});
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  const [targets, setTargets] = useState<Targets>({});
  const [pins, setPins] = useState<Record<string, number | null>>({});
  const [filter, setFilter] = useState("");
  const [markedOnly, setMarkedOnly] = useState(false);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const work = useWork(onBusy);
  const rows = useMemo(() => nameRows(tree, marks, filter, markedOnly), [tree, marks, filter, markedOnly]);
  const picks = useMemo(() => picksOf(tree, marks, left, targets, document), [tree, marks, left, targets, document]);
  const picked = useMemo(() => new Map(picks.map((p) => [p.part.path, p])), [picks]);
  const ROW_H = 36;
  const OVERSCAN = 8;
  const { viewportRef, onScroll, height, scrollTop } = useVirtualViewport({ rowHeight: ROW_H });
  const virtualize = rows.length > 80 && open.size === 0;
  const startRow = virtualize ? Math.max(0, Math.floor(scrollTop / ROW_H) - OVERSCAN) : 0;
  const endRow = virtualize ? Math.min(rows.length, Math.ceil((scrollTop + height) / ROW_H) + OVERSCAN) : rows.length;
  const shownRows = virtualize ? rows.slice(startRow, endRow) : rows;
  const topPad = virtualize ? startRow * ROW_H : 0;
  const bottomPad = virtualize ? Math.max(0, (rows.length - endRow) * ROW_H) : 0;
  const waiting = picks.filter((p) => lacks(p, pins));
  const taken = new Map(Object.entries(document.assemblyParts ?? {}).map(([id, p]) => [p.path, id]));
  const names = thingNames(document);
  const chosen = new Set(Object.values(targets));
  const toggle = (set: ReadonlySet<string>, key: string) => { const next = new Set(set); if (!next.delete(key)) next.add(key); return next; };
  const mark = (name: string, use: string) => {
    const next = { ...marks };
    if (use === NOTHING) delete next[name]; else next[name] = use as AssemblyUse;
    setMarks(next);
    // Kept as they are made: marking a large file is an hour's work, and closing the window must not cost it.
    if (!document.assembly || document.assembly.file === file.key) onApply([{ op: "set-assembly", assembly: { file: file.key, name: file.name, marks: next } }]);
    // What it was matched to was of the other kind.
    const own = new Set(tree.rows.find((r) => r.name === name)?.parts.map((p) => p.path));
    setTargets(Object.fromEntries(Object.entries(targets).filter(([path]) => !own.has(path))));
  };
  const add = () => work.run(async (onDone) => {
    const shapes = await readShapes(systemId, file.key, picks.filter(needsShape).map((p) => p.part.path), onDone);
    const { ops, failed } = takeOps({ document, file, tree, marks, picks, pins, shapes, below, sizes });
    onApply(ops);
    if (failed.length) toast.warning(`No 3D shape for ${[...new Set(failed.map((f) => f.name))].slice(0, 5).join(", ")}${failed.length > 5 ? "…" : ""}: ${failed[0].reason}`);
    onOpenChange(false);
  });
  const target = (part: AssemblyPlacement) => {
    const mine = taken.get(part.path);
    if (mine) return <span className="flex min-w-0 items-center gap-1 px-2.5 text-xs text-muted-foreground"><Check className="size-3.5 shrink-0 text-success" /><span className="truncate">{names.get(mine)}</span></span>;
    const pick = picked.get(part.path);
    if (!pick) return null;
    return <Target key={pick.use} document={document} use={pick.use} value={pick.target} used={chosen} onPick={(id) => setTargets(id ? { ...targets, [part.path]: id } : Object.fromEntries(Object.entries(targets).filter(([k]) => k !== part.path)))} />;
  };
  const working = work.done !== null;
  return (
    <>
      <div className="flex items-center gap-2">
        <Input aria-label="Filter parts" placeholder="Filter" className="h-8 max-w-72" value={filter} onChange={(event) => setFilter(event.target.value)} />
        <Button size="sm" variant={markedOnly ? "secondary" : "ghost"} aria-pressed={markedOnly} onClick={() => setMarkedOnly(!markedOnly)}>Marked only</Button>
      </div>
      <div role="table" aria-label="Parts" className="flex min-h-0 flex-1 flex-col rounded-md border text-xs">
        <div role="row" className={cn(GRID, "h-8 shrink-0 border-b font-semibold")}>
          <span /><span role="columnheader">Part</span><span role="columnheader">In</span><span role="columnheader" className="pr-1 text-right">Count</span><span role="columnheader">Use</span><span role="columnheader">Is</span>
        </div>
        <div ref={viewportRef} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto">
          {topPad > 0 ? <div aria-hidden style={{ height: topPad }} /> : null}
          {shownRows.map((r) => {
            const many = r.parts.length > 1;
            const shown = many && open.has(r.name);
            const use = marks[r.name];
            return (
              <div key={r.name} className="border-b last:border-b-0">
                <div role="row" className={cn(GRID, "min-h-9", r.covered && "opacity-50")}>
                  {many ? <Button size="icon-xs" variant="ghost" aria-expanded={shown} aria-label={`Show each ${r.name}`} onClick={() => setOpen(toggle(open, r.name))}>{shown ? <ChevronDown /> : <ChevronRight />}</Button> : <span />}
                  <span className={cn("[overflow-wrap:anywhere]", use && !r.covered && "font-medium")}>{r.name}</span>
                  <span className="truncate text-muted-foreground" title={r.within.join(", ")}>{r.within.join(", ") || "—"}</span>
                  <span className="pr-1 text-right tabular-nums">{r.parts.length}</span>
                  <Select value={use ?? NOTHING} disabled={working || r.covered} onValueChange={(v) => mark(r.name, v)}>
                    <SelectTrigger size="sm" className={cn(FIELD, !use && "text-muted-foreground")} aria-label={`Use of ${r.name}`}><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value={NOTHING}>—</SelectItem>{Object.entries(USES).map(([key, name]) => <SelectItem key={key} value={key}>{name}</SelectItem>)}</SelectContent>
                  </Select>
                  <span className="flex min-w-0 items-center gap-1">
                    {use === "patch" && !r.covered ? <Pins name={r.name} value={pins[r.name] === undefined ? pinsIn(r.name) : pins[r.name]} disabled={working} onSave={(n) => setPins({ ...pins, [r.name]: n })} /> : null}
                    <span className="min-w-0 flex-1">{r.covered ? null : many ? <Missing picks={picks.filter((p) => p.part.name === r.name)} pins={pins} onOpen={() => setOpen(new Set([...open, r.name]))} /> : target(r.parts[0])}</span>
                  </span>
                </div>
                {shown ? r.parts.map((p) => (
                  <div key={p.path} role="row" className={cn(GRID, "min-h-8 bg-muted/30")}>
                    <span />
                    <label className="flex min-w-0 items-center gap-2">
                      <Checkbox checked={taken.has(p.path) || picked.has(p.path)} disabled={working || !use || taken.has(p.path) || r.covered} aria-label={p.path} onCheckedChange={() => setLeft(toggle(left, p.path))} />
                      <span className="truncate font-mono text-muted-foreground" title={p.path}>{p.path.split("/").slice(-1)[0]}</span>
                    </label>
                    <span className="truncate text-muted-foreground" title={p.path.split("/").slice(0, -1).join(" / ")}>{p.path.split("/").slice(-2, -1)[0] ?? "—"}</span>
                    <span className="col-span-2 truncate text-right font-mono text-muted-foreground">{p.anchor.translationMm.map((v) => v.toFixed(0)).join(", ")}</span>
                    {target(p)}
                  </div>
                )) : null}
              </div>
            );
          })}
          {bottomPad > 0 ? <div aria-hidden style={{ height: bottomPad }} /> : null}
          {rows.length ? null : <div className="p-4 text-center text-muted-foreground">No matches</div>}
        </div>
      </div>
      <DialogFooter className="items-center">
        {waiting.length ? <span className="mr-auto text-xs text-warning-text">{`${waiting[0].part.name}: ${lacks(waiting[0], pins)}`}</span> : null}
        <Button variant="outline" disabled={working} onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button disabled={working || !picks.length || waiting.length > 0} onClick={() => void add()}>
          {working ? <><Loader2 className="animate-spin" /> {`${work.done} of ${picks.filter(needsShape).length}`}</> : `Add ${picks.length}`}
        </Button>
      </DialogFooter>
    </>
  );
}

function Pins({ name, value, disabled, onSave }: { name: string; value: number | null; disabled: boolean; onSave: (n: number | null) => void }) {
  return (
    <span className="flex shrink-0 items-center gap-1 text-muted-foreground">
      <Input type="number" min={1} max={1000} className="h-7 w-14 px-2 text-xs text-foreground" aria-label={`Pins of ${name}`} aria-invalid={!value} disabled={disabled} value={value ?? ""}
        onChange={(event) => { const n = Math.floor(Number(event.target.value)); onSave(n > 0 && n <= 1000 ? n : null); }} />
      pins
    </span>
  );
}

/** How many of several still wait for a choice. */
function Missing({ picks, pins, onOpen }: { picks: ReturnType<typeof picksOf>; pins: Record<string, number | null>; onOpen: () => void }) {
  const n = picks.filter((p) => p.use === "board" && lacks(p, pins)).length;
  return n ? <Button size="xs" variant="ghost" className="text-warning-text" onClick={onOpen}>{`${n} to choose`}</Button> : picks.length ? <span className="px-2.5">{`${picks.length} to add`}</span> : null;
}

/** What a part is: something new, or something the system has. */
function Target({ document, use, value, used, onPick }: { document: SystemDocument; use: AssemblyUse; value: string | null; used: ReadonlySet<string>; onPick: (id: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const things = targetsFor(document, use).filter((t) => t.id === value || !used.has(t.id));
  const name = things.find((t) => t.id === value)?.name;
  if (use !== "board" && !things.length) return <span className="px-2.5 text-xs">New</span>;
  if (use === "board" && !things.length) return <span className="px-2.5 text-xs text-warning-text">None on the Sheet</span>;
  const button = (
    <Button size="xs" variant="outline" className={cn("h-7 w-full justify-between font-normal", !name && use === "board" && "text-warning-text")} aria-haspopup="listbox" onClick={() => setOpen(true)}>
      <span className="truncate">{name ?? (use === "board" ? "Choose" : "New")}</span><ChevronDown className="text-muted-foreground" />
    </Button>
  );
  return open ? (
    <PickList modal label={USES[use]} options={things.map((t) => ({ value: t.id, code: t.name, label: "" }))} value={value ?? undefined} clear={value ? (use === "board" ? "None" : "New") : undefined}
      onPick={(id) => { setOpen(false); onPick(id); }} onClear={() => { setOpen(false); onPick(null); }} onClose={() => setOpen(false)}>{button}</PickList>
  ) : button;
}

const STATES: Record<Change["state"], string> = { moved: "Moved", renamed: "Renamed", unclear: "Which one?", gone: "Not in CAD" };

function Review({ systemId, document, file, onApply, onBusy }: Step) {
  const [chosen, setChosen] = useState<Targets>({});
  const [asking, setAsking] = useState<string | null>(null);
  const work = useWork(onBusy);
  const names = thingNames(document);
  const byPath = new Map(file.placements.map((p) => [p.path, p]));
  const changes = changesIn(file);
  const open = changes.filter((c) => c.state === "unclear" && !chosen[c.id]).length;
  const accept = () => work.run(async (onDone) => {
    const paths = shapesToRead(document, file, chosen);
    onApply(acceptOps(document, file, chosen, await readShapes(systemId, file.key, paths, onDone)));
  });
  const detail = (c: Change) => {
    const was = document.assemblyParts?.[c.id];
    const path = c.path ?? chosen[c.id];
    if (c.state === "renamed") return <span className="truncate font-mono" title={path}>{path?.split("/").pop()}</span>;
    if (c.state === "gone") return <span className="truncate font-mono text-muted-foreground" title={was?.path}>{was?.path.split("/").pop()}</span>;
    const now = path ? byPath.get(path) : undefined;
    const by = now && was ? `${distance(was.at, now.anchor).toFixed(1)} mm` : null;
    if (c.state === "moved") return <span className="tabular-nums">{by}</span>;
    const button = <Button size="xs" variant="outline" className={cn("h-7 min-w-40 justify-between font-normal", !path && "text-warning-text")} aria-haspopup="listbox" onClick={() => setAsking(c.id)}><span className="font-mono">{path?.split("/").pop() ?? "Choose"}</span><ChevronDown className="text-muted-foreground" /></Button>;
    const taken = new Set(Object.entries(chosen).filter(([id]) => id !== c.id).map(([, p]) => p));
    return (
      <span className="flex items-center gap-2">
        {asking === c.id ? (
          <PickList modal label={names.get(c.id) ?? c.id} value={path} onClose={() => setAsking(null)} onPick={(to) => { setAsking(null); setChosen({ ...chosen, [c.id]: to }); }}
            options={c.candidates.filter((p) => !taken.has(p)).map((p) => ({ value: p, code: p.split("/").pop()!, label: p.split("/").slice(0, -1).pop() ?? "", detail: was ? `${distance(was.at, byPath.get(p)!.anchor).toFixed(1)} mm` : undefined }))}>{button}</PickList>
        ) : button}
        <span className="tabular-nums text-muted-foreground">{by}</span>
      </span>
    );
  };
  const working = work.done !== null;
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto rounded-md border text-xs">
        {changes.map((c) => (
          <div key={c.id} className="grid min-h-9 grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)] items-center gap-3 border-b px-3 last:border-b-0">
            <span className="truncate font-medium">{names.get(c.id)}</span>
            <span className={c.state === "gone" || (c.state === "unclear" && !chosen[c.id]) ? "text-warning-text" : "text-muted-foreground"}>{STATES[c.state]}</span>
            {detail(c)}
          </div>
        ))}
        {file.added.length ? <div className="flex min-h-9 items-center px-3 text-muted-foreground">{`${file.added.length} new`}</div> : null}
        {changes.length || file.added.length ? null : <div className="p-4 text-center text-muted-foreground">Nothing moved</div>}
      </div>
      <DialogFooter className="items-center">
        {open ? <span className="mr-auto text-xs text-warning-text">{`${open} to choose`}</span> : null}
        <Button disabled={working || open > 0} onClick={() => void accept()}>{working ? <Loader2 className="animate-spin" /> : null} Accept</Button>
      </DialogFooter>
    </>
  );
}
