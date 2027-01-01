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
import { listPartSets, savePartSets } from "./catalog-client";
import { PanelCard } from "./library-component-chrome";
import { useComponentMates } from "./library-component-mates";

/** A set as it is edited here. Its name can change and be given again, so it is known by its key. */
type Kept = PartSet & { key: number };
interface Page { items: Kept[]; updatedBy: string | null; updatedAt: string | null }
let made = 0;
/** The sets with the keys of the `known` ones of the same name, the last of them first. Each key goes to one set. */
const keyed = (sets: readonly PartSet[], known: readonly Kept[]): Kept[] => {
  const keys = new Map(known.map((s) => [s.name, s.key]));
  const used = new Set<number>();
  return sets.map((s) => {
    const known = keys.get(s.name);
    const key = known === undefined || used.has(known) ? made += 1 : known;
    used.add(key);
    return { ...s, key };
  });
};
const plain = (sets: readonly Kept[]): PartSet[] => sets.map(({ key: _, ...s }) => s);
const same = (x: PartSet, y: PartSet) => x.name === y.name && setParts(x).join("\n") === setParts(y).join("\n");

/** A name no other set has. */
const fresh = (sets: readonly PartSet[]) => {
  const names = new Set(sets.map((s) => s.name.toLowerCase()));
  let n = sets.length + 1;
  while (names.has(`set ${n}`)) n += 1;
  return `Set ${n}`;
};
/** `set` among `others`, with another name and no default where they have those already. */
const fitted = (set: Kept, others: readonly PartSet[]): Kept => ({
  ...set, name: others.some((s) => s.name.toLowerCase() === set.name.toLowerCase()) ? fresh(others) : set.name, default: !!set.default && !others.some((s) => s.default),
});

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

type Change = (sets: Kept[]) => Kept[];
/** One set changed. A new default takes over from the one before. */
const changed = (key: number, patch: Partial<PartSet>): Change => (sets) => (sets.some((s) => s.key === key)
  ? sets.map((s) => (s.key === key ? { ...s, ...patch } : patch.default ? { ...s, default: false } : s)) : sets);

interface Waiting { change: Change; /** Given the sets as they were shown, and as they are. */ onRefused?: (wanted: Kept[], there: Kept[]) => void }

const shown = (on: Page | undefined, changes: readonly Waiting[]) => on && changes.reduce((sets, w) => w.change(sets), on.items);

/** The part's sets with the changes still on their way, which are saved one after the other. */
function usePartSets(componentId: string) {
  const key = useMemo(() => ["catalog", "component", componentId, "part-sets"] as const, [componentId]);
  const now = useRef<{ page: Page | undefined; waiting: readonly Waiting[]; tail: Promise<void> }>({ page: undefined, waiting: [], tail: Promise.resolve() });
  const read = async (signal?: AbortSignal, wanted: readonly Kept[] = []): Promise<Page> => { const page = await listPartSets(componentId, signal); return { ...page, items: keyed(page.items, [...(now.current.page?.items ?? []), ...wanted]) }; };
  const { data, error } = useServerState<Page>(key, (signal) => read(signal));
  // What the last save or refusal found, until a read brings it too.
  const [saved, setSaved] = useState<{ page: Page; over: Page | undefined } | null>(null);
  const [waiting, setWaiting] = useState<readonly Waiting[]>([]);
  const page = saved && (waiting.length || error || data === saved.over) ? saved.page : data;
  useEffect(() => { now.current.page = page; });

  const queue = (next: readonly Waiting[]) => { now.current.waiting = next; setWaiting(next); };
  const found = (next: Page) => { now.current.page = next; setSaved({ page: next, over: data }); };

  const save = (change: Change, onRefused?: Waiting["onRefused"]) => {
    const own = { change, onRefused };
    queue([...now.current.waiting, own]);
    now.current.tail = now.current.tail.then(async () => {
      const from = now.current.page!;
      const wanted = change(from.items);
      try {
        // One made on a change that was refused has nothing left to change.
        if (JSON.stringify(wanted) !== JSON.stringify(from.items)) {
          const next = await savePartSets(componentId, plain(wanted), from.updatedAt);
          found({ ...next, items: keyed(next.items, wanted) });
        }
      } catch (refusal) {
        // Someone else may have changed them, so the next change starts from what is there now.
        const there = await read(undefined, wanted).catch(() => null);
        // After the read, which took a while: what was changed meanwhile counts too.
        const before = shown(now.current.page, now.current.waiting)!;
        if (there) found(there);
        const landed = there?.items.length === wanted.length && there.items.every((s, i) => same(s, wanted[i]) && !!s.default === !!wanted[i].default);
        if (!landed) onRefused?.(before, now.current.page!.items);
        // Saved after all: only the answer was lost.
        if (!landed && there && there.updatedAt !== from.updatedAt) toast.warning(`${there.updatedBy ?? "Someone else"} changed these part sets. Your last change was not saved.`);
        else if (!landed) toast.error(refusal instanceof Error ? refusal.message : "Could not save the part sets");
      }
      queue(now.current.waiting.filter((w) => w !== own));
      if (!now.current.waiting.length) void invalidateServerState(key);
    });
  };
  return { sets: shown(page, waiting), save };
}

/** What a harness that mates this connector is usually finished with. System Builder offers the sets there. */
export function PartSetsPanel({ componentId, canMutate, offered }: {
  componentId: string;
  canMutate: boolean;
  /** It is a connector, as far as its category says. One that mates something is too. */
  offered: boolean;
}) {
  const { sets, save } = usePartSets(componentId);
  const { items: mates } = useComponentMates(componentId);
  // A new set is kept here until it has a part, since one without any says nothing.
  const [drafts, setDrafts] = useState<readonly Kept[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const latest = useRef<readonly Kept[]>([]);
  useEffect(() => { latest.current = sets ?? []; });

  if (!sets || (!sets.length && (!canMutate || !(offered || mates?.length)))) return null;
  const rows = [...sets, ...drafts];
  const isDraft = new Set(drafts);
  /** Adds a set at `at`. Refused, it is a draft, with what was done to it since. */
  const insert = (set: Kept, at?: number) => save((all) => {
    // Its deletion was refused, so it is there.
    if (all.some((s) => s.key === set.key)) return all;
    const others = set.default && at === undefined ? all.map((s) => ({ ...s, default: false })) : all;
    return [...others.slice(0, at), fitted(set, others), ...(at === undefined ? [] : others.slice(at))];
  }, (wanted, there) => {
    const kept = wanted.find((s) => s.key === set.key);
    // Deleted meanwhile, or saved after all though the answer was lost.
    if (kept && !there.some((s) => same(s, kept))) setDrafts((all) => [...all, fitted(kept, [...there, ...all])]);
  });
  const change = (set: Kept, patch: Partial<PartSet>) => {
    if (!isDraft.has(set)) { save(changed(set.key, patch)); return; }
    const next = { ...set, ...patch };
    if (!setParts(next).length) { setDrafts(drafts.map((d) => (d === set ? next : d))); return; }
    setDrafts(drafts.filter((d) => d !== set));
    insert(next);
  };
  const remove = (set: Kept) => {
    const at = sets.indexOf(set);
    if (isDraft.has(set)) setDrafts(drafts.filter((d) => d !== set));
    else save((all) => all.filter((s) => s.key !== set.key));
    toast(`Deleted ${set.name}`, { action: { label: "Undo", onClick: () => { if (at < 0) setDrafts((all) => [...all, fitted(set, [...latest.current, ...all])]); else insert(set, at); } } });
  };
  return (
    <PanelCard title="Part sets" action={canMutate ? (
      <Button size="icon-xs" variant="ghost" title="Add a part set" aria-label="Add a part set" disabled={drafts.length > 0}
        onClick={() => { const [set] = keyed([{ name: fresh(sets), default: !sets.length }], []); setDrafts([set]); setOpen(set.key); }}><Plus /></Button>
    ) : null}>
      {rows.length ? (
        <ul className="divide-y">
          {rows.map((set) => (
            <li key={set.key}>
              <div className="flex items-center gap-2 px-3 py-2 text-xs">
                <button type="button" className="flex min-w-0 flex-1 items-center gap-2 rounded-sm text-left enabled:hover:bg-accent disabled:cursor-default" disabled={!canMutate} aria-expanded={canMutate ? open === set.key : undefined} onClick={() => setOpen(open === set.key ? null : set.key)}>
                  {canMutate ? <ChevronRight aria-hidden className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform", open === set.key && "rotate-90")} /> : null}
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
              {canMutate && open === set.key ? <SetFields set={set} taken={new Set(rows.flatMap((s) => (s === set ? [] : [s.name.toLowerCase()])))} onChange={(patch) => change(set, patch)} /> : null}
            </li>
          ))}
        </ul>
      ) : <p className="text-xs text-muted-foreground">No part sets</p>}
    </PanelCard>
  );
}
