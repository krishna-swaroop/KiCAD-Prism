import { useMemo, useState } from "react";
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

function SetFields({ set, onChange }: { set: PartSet; onChange: (set: PartSet) => void }) {
  const put = (patch: Partial<PartSet>) => onChange({ ...set, ...patch });
  return (
    <div data-fields className="space-y-1 px-3 pb-3">
      <TextField label="Name" value={set.name} disabled={false} parse={(text) => text || null} onSave={(name) => { if (name) put({ name }); }} />
      <PartField label="Housing" value={set.housing ?? undefined} disabled={false} onSave={(v) => put({ housing: part(v) })} />
      <PartList label="Contacts" values={set.contacts ?? []} disabled={false} onSave={(contacts) => put({ contacts })} />
      <PartList label="Seals" values={set.seals ?? []} disabled={false} onSave={(seals) => put({ seals })} />
      <PartField label="Cavity plugs" value={set.plug ?? undefined} disabled={false} onSave={(v) => put({ plug: part(v) })} />
      <PartField label="Backshell" value={set.backshell ?? undefined} disabled={false} onSave={(v) => put({ backshell: part(v) })} />
      {set.default ? null : <Row label=""><Button size="xs" variant="outline" onClick={() => put({ default: true })}>Make default</Button></Row>}
    </div>
  );
}

/** What a harness that mates this connector is usually finished with. System Builder offers the sets there. */
export function PartSetsPanel({ componentId, canMutate }: { componentId: string; canMutate: boolean }) {
  const key = useMemo(() => ["catalog", "component", componentId, "part-sets"] as const, [componentId]);
  const read = useServerState<PartSetPage>(key, (signal) => listPartSets(componentId, signal));
  const [saved, setSaved] = useState<{ id: string; page: PartSetPage } | null>(null);
  // A new set is kept here until it has a part, since one without any says nothing.
  const [draft, setDraft] = useState<PartSet | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const page = saved?.id === componentId ? saved.page : read.data;
  const sets = page?.items ?? [];

  const save = async (items: PartSet[]) => {
    setBusy(true);
    try {
      setSaved({ id: componentId, page: await savePartSets(componentId, items, page?.updatedAt ?? null) });
      setDraft(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the part sets");
      setSaved(null);
      await read.refresh();
    } finally {
      setBusy(false);
      void invalidateServerState(["catalog", "component", componentId, "part-sets"]);
    }
  };
  const change = (i: number, next: PartSet) => {
    setOpen(next.name);
    void save(sets.map((s, j) => (j === i ? next : next.default ? { ...s, default: false } : s)));
  };
  const changeDraft = (next: PartSet) => {
    setOpen(next.name);
    if (setParts(next).length) void save([...sets.map((s) => (next.default ? { ...s, default: false } : s)), next]); else setDraft(next);
  };

  if (!page || (!canMutate && !sets.length)) return null;
  const rows = [...sets, ...(draft ? [draft] : [])];
  return (
    <PanelCard title="Part sets" action={canMutate ? (
      <Button size="icon-xs" variant="ghost" title="Add a part set" aria-label="Add a part set" disabled={busy || draft !== null}
        onClick={() => { const set = { name: fresh(sets), default: !sets.length }; setDraft(set); setOpen(set.name); }}><Plus /></Button>
    ) : null}>
      {rows.length ? (
        <ul className="divide-y" aria-busy={busy}>
          {rows.map((set, i) => (
            <li key={set.name}>
              <div className="flex items-center gap-2 px-3 py-2 text-xs">
                <button type="button" className="min-w-0 flex-1 text-left disabled:cursor-default" disabled={!canMutate} aria-expanded={canMutate ? open === set.name : undefined} onClick={() => setOpen(open === set.name ? null : set.name)}>
                  <span className="flex items-center gap-2"><span className="truncate font-medium">{set.name}</span>{set.default ? <Badge variant="outline">Default</Badge> : null}</span>
                  <span className="block truncate font-mono text-muted-foreground" title={setParts(set).join(" · ")}>{setParts(set).join(" · ") || "No parts"}</span>
                </button>
                {canMutate ? (
                  <Button size="icon-xs" variant="ghost" title="Delete" aria-label={`Delete ${set.name}`} disabled={busy}
                    onClick={() => { if (set === draft) setDraft(null); else void save(sets.filter((_, j) => j !== i)); }}><Trash2 /></Button>
                ) : null}
              </div>
              {canMutate && open === set.name ? <SetFields set={set} onChange={(next) => (set === draft ? changeDraft(next) : change(i, next))} /> : null}
            </li>
          ))}
        </ul>
      ) : <p className="p-3 text-xs text-muted-foreground">None</p>}
    </PanelCard>
  );
}
