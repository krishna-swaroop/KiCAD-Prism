import { useEffect, useState } from "react";
import { Crosshair, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listFootprintDatums, setFootprintDatums } from "./catalog-client";
import { EmptyState, LoadingState, PanelCard } from "./library-component-chrome";

/** A connector datum in the footprint's library frame, in the part datum's grammar. */
export interface FootprintDatumText {
  origin: string;
  normal: string;
  key: string;
}

/** The part's datum for one footprint (System Builder V4, D61). */
export interface FootprintDatum extends FootprintDatumText {
  footprint: string;
  updatedBy?: string;
  updatedAt?: string;
}

const EMPTY = { footprint: "", origin: "", normal: "", key: "" };
const FIELDS = [
  { name: "origin", label: "Origin", placeholder: "x y z" },
  { name: "normal", label: "Normal", placeholder: "+Z" },
  { name: "key", label: "Key", placeholder: "+X" },
] as const;

/**
 * "Footprint datums" on a part's overview: a connector datum per footprint, for a
 * part drawn with footprints whose origins differ. Each wins over the part datum
 * for a board connector with that footprint (full `Lib:Name` first, then the name).
 */
export function FootprintDatumsPanel({ componentId, canMutate }: { componentId: string; canMutate: boolean }) {
  const [datums, setDatums] = useState<{ id: string; items: FootprintDatum[] } | null>(null);
  const [draft, setDraft] = useState(EMPTY);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    listFootprintDatums(componentId, controller.signal)
      .then((body) => setDatums({ id: componentId, items: body.items }))
      .catch(() => !controller.signal.aborted && setDatums({ id: componentId, items: [] }));
    return () => controller.abort();
  }, [componentId]);

  const save = async (changes: Record<string, FootprintDatumText | null>) => {
    setBusy(true);
    try {
      const body = await setFootprintDatums(componentId, changes);
      setDatums({ id: componentId, items: body.items });
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not change the footprint datums");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const items = datums?.id === componentId ? datums.items : null;
  const complete = Object.values(draft).every((value) => value.trim());
  const add = async () => {
    const { footprint, ...datum } = draft;
    if (await save({ [footprint.trim()]: datum })) setDraft(EMPTY);
  };

  return (
    <PanelCard title="Footprint datums" className="overflow-hidden [&_[data-slot=card-content]]:p-0">
      {items === null ? <LoadingState label="Loading footprint datums" /> : null}
      {items?.length ? (
        <div className="flex h-8 items-center gap-2 border-b bg-muted/40 px-3 text-xs font-medium text-muted-foreground">
          <span className="flex-1">Footprint</span>
          {FIELDS.map((field) => <span key={field.name} className="w-24 shrink-0">{field.label}</span>)}
          {canMutate ? <span className="w-8 shrink-0" /> : null}
        </div>
      ) : null}
      {items?.map((item) => (
        <div key={item.footprint} className="flex h-9 items-center gap-2 border-b px-3 text-xs last:border-b-0">
          <span className="min-w-0 flex-1 truncate font-mono" title={item.footprint}>{item.footprint}</span>
          {FIELDS.map((field) => (
            <span key={field.name} className="w-24 shrink-0 truncate tabular-nums text-muted-foreground" title={item[field.name]}>
              {item[field.name]}
            </span>
          ))}
          {canMutate ? (
            <Button size="icon-sm" variant="ghost" className="hover:text-destructive" aria-label={`Remove ${item.footprint}`}
              title="Remove" disabled={busy} onClick={() => void save({ [item.footprint]: null })}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          ) : null}
        </div>
      ))}
      {items?.length === 0 ? <EmptyState icon={Crosshair} title="No footprint datums" /> : null}
      {canMutate ? (
        <div className="flex items-center gap-2 border-t p-2">
          <Input aria-label="Footprint" placeholder="Lib:Name" className="h-8 min-w-0 flex-1 font-mono text-xs"
            value={draft.footprint} onChange={(event) => setDraft({ ...draft, footprint: event.target.value })} />
          {FIELDS.map((field) => (
            <Input key={field.name} aria-label={field.label} placeholder={field.placeholder} className="h-8 w-24 shrink-0 text-xs"
              value={draft[field.name]} onChange={(event) => setDraft({ ...draft, [field.name]: event.target.value })} />
          ))}
          <Button size="icon-sm" variant="ghost" aria-label="Set footprint datum" title="Set" disabled={busy || !complete}
            onClick={() => void add()}>
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) : null}
    </PanelCard>
  );
}
