import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PartSet } from "@/features/systems/api";
import { PartField, PartList, TextField } from "@/features/systems/harness/fields";
import { setParts } from "@/features/systems/harness/part-sets";
import { Row } from "@/features/systems/rail-parts";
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
/** One set changed. A new default takes over from the one before. */
const changed = (name: string, patch: Partial<PartSet>): Change => (sets) => sets.map((s) => (s.name === name ? { ...s, ...patch } : patch.default ? { ...s, default: false } : s));

/** The part's sets with the changes still on their way, which are saved one after the other. */
function usePartSets(componentId: string) {
  const key = useMemo(() => ["catalog", "component", componentId, "part-sets"] as const, [componentId]);
  const { data } = useServerState<PartSetPage>(key, (signal) => listPartSets(componentId, signal));
  const [pending, setPending] = useState<PartSet[] | null>(null);
  const shown = useRef<PartSet[]>([]);
  const last = useRef<PartSetPage | null>(null);
  const queue = useRef<{ tail: Promise<void>; waiting: number; round: number }>({ tail: Promise.resolve(), waiting: 0, round: 0 });
  const sets = pending ?? data?.items;
  useEffect(() => { shown.current = sets ?? []; });

  const save = (change: Change, onRefused?: (after: PartSet[]) => void) => {
    const q = queue.current;
    const { round } = q;
    shown.current = change(shown.current);
    setPending(shown.current);
    q.waiting += 1;
    q.tail = q.tail.then(async () => {
      try {
        // What followed a refused change was made on top of it.
        if (q.round !== round) return;
        const from = last.current ?? data!;
        last.current = await savePartSets(componentId, change(from.items), from.updatedAt);
      } catch (error) {
        q.round += 1;
        const wanted = shown.current;
        // Someone else may have changed them, so the next change starts from what is there now.
        last.current = await listPartSets(componentId).catch(() => last.current ?? data!);
        shown.current = last.current.items;
        setPending(shown.current);
        onRefused?.(wanted);
        toast.error(error instanceof Error ? error.message : "Could not save the part sets");
      } finally {
        q.waiting -= 1;
        if (!q.waiting) {
          await invalidateServerState(key);
          if (!q.waiting) { last.current = null; setPending(null); }
        }
      }
    });
  };
  return { sets, save };
}

/** What a harness that mates this connector is usually finished with. System Builder offers the sets there. */
export function PartSetsPanel({ componentId, canMutate }: { componentId: string; canMutate: boolean }) {
  const { sets, save } = usePartSets(componentId);
  // A new set is kept here until it has a part, since one without any says nothing.
  const [draft, setDraft] = useState<PartSet | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  if (!sets || (!canMutate && !sets.length)) return null;
  const rows = [...sets, ...(draft ? [draft] : [])];
  const change = (set: PartSet, patch: Partial<PartSet>) => {
    const name = patch.name ?? set.name;
    setOpen(name);
    if (set !== draft) { save(changed(set.name, patch), () => setOpen(set.name)); return; }
    const next = { ...draft, ...patch };
    if (!setParts(next).length) { setDraft(next); return; }
    setDraft(null);
    save((all) => [...(next.default ? all.map((s) => ({ ...s, default: false })) : all), next], (after) => setDraft(after.find((s) => s.name === name) ?? next));
  };
  return (
    <PanelCard title="Part sets" action={canMutate ? (
      <Button size="icon-xs" variant="ghost" title="Add a part set" aria-label="Add a part set" disabled={draft !== null}
        onClick={() => { const set = { name: fresh(sets), default: !sets.length }; setDraft(set); setOpen(set.name); }}><Plus /></Button>
    ) : null}>
      {rows.length ? (
        <ul className="divide-y">
          {rows.map((set) => (
            <li key={set.name}>
              <div className="flex items-center gap-2 px-3 py-2 text-xs">
                <button type="button" className="min-w-0 flex-1 text-left disabled:cursor-default" disabled={!canMutate} aria-expanded={canMutate ? open === set.name : undefined} onClick={() => setOpen(open === set.name ? null : set.name)}>
                  <span className="flex items-center gap-2"><span className="truncate font-medium">{set.name}</span>{set.default ? <Badge variant="outline">Default</Badge> : null}</span>
                  <span className="block truncate font-mono text-muted-foreground" title={setParts(set).join(" · ")}>{setParts(set).join(" · ") || "No parts"}</span>
                </button>
                {canMutate ? (
                  <Button size="icon-xs" variant="ghost" title="Delete" aria-label={`Delete ${set.name}`}
                    onClick={() => { if (set === draft) setDraft(null); else save((all) => all.filter((s) => s.name !== set.name)); }}><Trash2 /></Button>
                ) : null}
              </div>
              {canMutate && open === set.name ? <SetFields set={set} taken={new Set(rows.filter((s) => s !== set).map((s) => s.name.toLowerCase()))} onChange={(patch) => change(set, patch)} /> : null}
            </li>
          ))}
        </ul>
      ) : <p className="p-3 text-xs text-muted-foreground">None</p>}
    </PanelCard>
  );
}
