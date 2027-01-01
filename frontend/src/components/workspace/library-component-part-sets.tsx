import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PartSet } from "@/features/systems/api";
import { PartField, PartList, TextField } from "@/features/systems/harness/fields";
import { setParts } from "@/features/systems/harness/part-sets";
import { Row } from "@/features/systems/rail-parts";
import { cn } from "@/lib/utils";
import { invalidateServerState, useServerState } from "@/lib/server-state";
import { listPartSets, savePartSets, type PartSetPage } from "./catalog-client";
import { PanelCard } from "./library-component-chrome";

/** A name no other set has. */
const fresh = (sets: readonly PartSet[]) => {
  const names = new Set(sets.map((s) => s.name.toLowerCase()));
  let n = sets.length + 1;
  while (names.has(`set ${n}`)) n += 1;
  return `Set ${n}`;
};

const part = (value: string | null) => value ?? undefined;

function SetFields({ set, taken, onChange }: { set: PartSet; /** The other sets' names, in lower case. */ taken: ReadonlySet<string>; onChange: (patch: Partial<PartSet>) => void }) {
  return (
    <div data-fields className="space-y-1 px-3 pb-3">
      <TextField label="Name" value={set.name} disabled={false} parse={(text) => (taken.has(text.toLowerCase()) ? null : text)} refusal="Name is taken" onSave={(name) => { if (name) onChange({ name }); }} />
      <PartField label="Housing" value={set.housing ?? undefined} disabled={false} onSave={(v) => onChange({ housing: part(v) })} />
      <PartList label="Contacts" values={set.contacts ?? []} disabled={false} onSave={(contacts) => onChange({ contacts })} />
      <PartList label="Seals" values={set.seals ?? []} disabled={false} onSave={(seals) => onChange({ seals })} />
      <PartField label="Cavity plugs" value={set.plug ?? undefined} disabled={false} onSave={(v) => onChange({ plug: part(v) })} />
      <PartField label="Backshell" value={set.backshell ?? undefined} disabled={false} onSave={(v) => onChange({ backshell: part(v) })} />
      {set.default ? null : <Row label=""><Button size="xs" variant="outline" onClick={() => onChange({ default: true })}>Make default</Button></Row>}
    </div>
  );
}

type Change = (sets: PartSet[]) => PartSet[];
type Renames = readonly (readonly [from: string, to: string])[];
/** The set called `name`, or what it was called before or after a rename that `sets` may not have. */
function named(sets: readonly PartSet[], name: string, renames: Renames): PartSet | undefined {
  const byName = new Map(sets.map((s) => [s.name, s]));
  const names = new Set([name]);
  for (const at of names) {
    const found = byName.get(at);
    if (found) return found;
    for (const [from, to] of renames) { if (from === at) names.add(to); if (to === at) names.add(from); }
  }
  return undefined;
}
/** One set changed. A new default takes over from the one before. */
const changed = (name: string, patch: Partial<PartSet>, renames: Renames): Change => (sets) => { const own = named(sets, name, renames); return own ? sets.map((s) => (s === own ? { ...s, ...patch } : patch.default ? { ...s, default: false } : s)) : sets; };

interface Waiting { change: Change; /** Given the sets as they were shown, and as they are. */ onRefused: (wanted: PartSet[], there: PartSet[]) => void }

const shown = (on: PartSetPage | undefined, changes: readonly Waiting[]) => on && changes.reduce((sets, w) => w.change(sets), on.items);

/** The part's sets with the changes still on their way, which are saved one after the other. */
function usePartSets(componentId: string) {
  const key = useMemo(() => ["catalog", "component", componentId, "part-sets"] as const, [componentId]);
  const { data, error } = useServerState<PartSetPage>(key, (signal) => listPartSets(componentId, signal));
  // What the last save or refusal found, until a read brings it too.
  const [saved, setSaved] = useState<{ page: PartSetPage; over: PartSetPage | undefined } | null>(null);
  const [waiting, setWaiting] = useState<readonly Waiting[]>([]);
  const page = saved && (waiting.length || error || data === saved.over) ? saved.page : data;
  const now = useRef({ page, waiting, tail: Promise.resolve() });
  useEffect(() => { now.current.page = page; });

  const queue = (next: readonly Waiting[]) => { now.current.waiting = next; setWaiting(next); };
  const found = (next: PartSetPage) => { now.current.page = next; setSaved({ page: next, over: data }); };

  const save = (change: Change, onRefused: Waiting["onRefused"]) => {
    const own = { change, onRefused };
    queue([...now.current.waiting, own]);
    now.current.tail = now.current.tail.then(async () => {
      const from = now.current.page!;
      const wanted = change(from.items);
      try {
        // One made on a change that was refused has nothing left to change.
        if (JSON.stringify(wanted) !== JSON.stringify(from.items)) found(await savePartSets(componentId, wanted, from.updatedAt));
      } catch (refusal) {
        // Someone else may have changed them, so the next change starts from what is there now.
        const there = await listPartSets(componentId).catch(() => null);
        // After the read, which took a while: what was changed meanwhile counts too.
        const before = shown(now.current.page, now.current.waiting)!;
        if (there) found(there);
        onRefused(before, there?.items ?? now.current.page!.items);
        toast.error(refusal instanceof Error ? refusal.message : "Could not save the part sets");
      }
      queue(now.current.waiting.filter((w) => w !== own));
      if (!now.current.waiting.length) void invalidateServerState(key);
    });
  };
  return { sets: shown(page, waiting), save };
}

/** What a harness that mates this connector is usually finished with. System Builder offers the sets there. */
export function PartSetsPanel({ componentId, canMutate }: { componentId: string; canMutate: boolean }) {
  const { sets, save } = usePartSets(componentId);
  // A new set is kept here until it has a part, since one without any says nothing.
  const [drafts, setDrafts] = useState<readonly PartSet[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const renames = useRef<[string, string][]>([]);

  if (!sets || (!canMutate && !sets.length)) return null;
  const rows = [...sets, ...drafts];
  const isDraft = new Set(drafts);
  const change = (set: PartSet, patch: Partial<PartSet>) => {
    const name = patch.name ?? set.name;
    setOpen(name);
    if (name !== set.name) renames.current.push([set.name, name]);
    if (!drafts.includes(set)) { save(changed(set.name, patch, renames.current), () => setOpen(set.name)); return; }
    const next = { ...set, ...patch };
    if (!setParts(next).length) { setDrafts(drafts.map((d) => (d === set ? next : d))); return; }
    setDrafts(drafts.filter((d) => d !== set));
    // Refused, it is a draft again, with what was done to it since.
    save((all) => [...(next.default ? all.map((s) => ({ ...s, default: false })) : all), next], (wanted, there) => {
      const kept = named(wanted, name, renames.current);
      // Deleted meanwhile, or saved after all though the answer was lost.
      if (kept && !named(there, name, renames.current)) setDrafts((all) => [...all, kept]);
    });
  };
  const remove = (set: PartSet) => {
    const draft = isDraft.has(set);
    const at = sets.indexOf(set);
    if (draft) setDrafts(drafts.filter((d) => d !== set));
    else save((all) => { const own = named(all, set.name, renames.current); return all.filter((s) => s !== own); }, () => {});
    const back = () => (draft ? setDrafts((all) => [...all, set])
      : save((all) => (named(all, set.name, []) ? all : [...all.slice(0, at), all.some((s) => s.default) ? { ...set, default: false } : set, ...all.slice(at)]), () => {}));
    toast(`Deleted ${set.name}`, { action: { label: "Undo", onClick: back } });
  };
  return (
    <PanelCard title="Part sets" action={canMutate ? (
      <Button size="icon-xs" variant="ghost" title="Add a part set" aria-label="Add a part set" disabled={drafts.length > 0}
        onClick={() => { const set = { name: fresh(sets), default: !sets.length }; setDrafts([set]); setOpen(set.name); }}><Plus /></Button>
    ) : null}>
      {rows.length ? (
        <ul className="divide-y">
          {rows.map((set) => (
            <li key={set.name}>
              <div className="flex items-center gap-2 px-3 py-2 text-xs">
                <button type="button" className="flex min-w-0 flex-1 items-center gap-2 rounded-sm text-left enabled:hover:bg-accent disabled:cursor-default" disabled={!canMutate} aria-expanded={canMutate ? open === set.name : undefined} onClick={() => setOpen(open === set.name ? null : set.name)}>
                  {canMutate ? <ChevronRight aria-hidden className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform", open === set.name && "rotate-90")} /> : null}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2"><span className="truncate font-medium">{set.name}</span>{set.default ? <Badge variant="outline">Default</Badge> : null}{isDraft.has(set) ? <Badge variant="warning">Not saved</Badge> : null}</span>
                    <span className="block truncate font-mono text-muted-foreground" title={setParts(set).join(" · ")}>{setParts(set).join(" · ") || "No parts"}</span>
                  </span>
                </button>
                {canMutate ? (
                  <Button size="icon-xs" variant="ghost" title="Delete" aria-label={`Delete ${set.name}`}
                    onClick={() => remove(set)}><Trash2 /></Button>
                ) : null}
              </div>
              {canMutate && open === set.name ? <SetFields set={set} taken={new Set(rows.flatMap((s) => (s === set ? [] : [s.name.toLowerCase()])))} onChange={(patch) => change(set, patch)} /> : null}
            </li>
          ))}
        </ul>
      ) : <p className="p-3 text-xs text-muted-foreground">None</p>}
    </PanelCard>
  );
}
