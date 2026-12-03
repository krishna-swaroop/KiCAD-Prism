import { useEffect, useState } from "react";
import { Cable, Edit3, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addMate, listComponents, listMates, removeMate, setPairData } from "./catalog-client";
import { EmptyState, LoadingState, PanelCard } from "./library-component-chrome";

export type KeyRelation = "aligned" | "opposite" | "either";

/** How two parts mate, seen from the part being viewed (System Builder V4, scope D15). */
export interface PairData {
  matedGapMm?: number | null;
  matedGapTolMm?: number | null;
  keyRelation?: KeyRelation | null;
  /** This part's pin to the partner's pin. */
  pinMap?: Record<string, string> | null;
  updatedBy?: string | null;
  updatedAt?: string | null;
}

/** A change to the pair data; `null` clears a field, an omitted field stays. */
export type PairDataChange = Partial<Pick<PairData, "matedGapMm" | "matedGapTolMm" | "keyRelation" | "pinMap">>;

/** A part this part mates with, and how. */
export interface MatingPart extends PairData {
  componentId: string;
  name: string;
  mpn: string;
  manufacturer: string;
}

const UNSET = "unset";
const KEY_RELATION_LABELS: Record<KeyRelation, string> = { aligned: "Aligned", opposite: "Opposite", either: "Either" };

const label = (part: MatingPart) => part.mpn || part.name;

function gapText(part: MatingPart) {
  if (part.matedGapMm == null) return "";
  return part.matedGapTolMm == null ? `${part.matedGapMm} mm` : `${part.matedGapMm} ± ${part.matedGapTolMm} mm`;
}

/** `""` is unset; anything else must be a finite number. */
function parseMm(text: string): number | null | undefined {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : undefined;
}

function PairDialog({ componentId, partner, onClose, onSaved }: {
  componentId: string; partner: MatingPart; onClose: () => void; onSaved: (items: MatingPart[]) => void;
}) {
  const [gap, setGap] = useState(partner.matedGapMm == null ? "" : String(partner.matedGapMm));
  const [tolerance, setTolerance] = useState(partner.matedGapTolMm == null ? "" : String(partner.matedGapTolMm));
  const [relation, setRelation] = useState<string>(partner.keyRelation ?? UNSET);
  const [saving, setSaving] = useState(false);

  const gapMm = parseMm(gap);
  const toleranceMm = parseMm(tolerance);
  const keyRelation = relation === UNSET ? null : (relation as KeyRelation);
  const gapValid = gapMm !== undefined;
  const toleranceValid = toleranceMm !== undefined && (toleranceMm === null || toleranceMm >= 0);
  const changes: PairDataChange = {};
  if (gapValid && gapMm !== (partner.matedGapMm ?? null)) changes.matedGapMm = gapMm;
  if (toleranceValid && toleranceMm !== (partner.matedGapTolMm ?? null)) changes.matedGapTolMm = toleranceMm;
  if (keyRelation !== (partner.keyRelation ?? null)) changes.keyRelation = keyRelation;
  const canSave = gapValid && toleranceValid && Object.keys(changes).length > 0;

  const save = async () => {
    setSaving(true);
    try {
      const body = await setPairData(componentId, partner.componentId, changes);
      onSaved(body.items);
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the pair");
    } finally {
      setSaving(false);
    }
  };

  const pins = partner.pinMap ? Object.keys(partner.pinMap).length : 0;
  return (
    <Dialog open onOpenChange={(next) => { if (!next && !saving) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Pair with {label(partner)}</DialogTitle>
          <DialogDescription className="sr-only">Mated gap, tolerance and key relation for this pair</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="pair-gap">Mated gap (mm)</Label>
            <Input id="pair-gap" inputMode="decimal" value={gap} aria-invalid={!gapValid}
              onChange={(event) => setGap(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pair-tolerance">Tolerance (mm)</Label>
            <Input id="pair-tolerance" inputMode="decimal" value={tolerance} aria-invalid={!toleranceValid}
              onChange={(event) => setTolerance(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pair-key">Key relation</Label>
            <Select value={relation} onValueChange={setRelation}>
              <SelectTrigger id="pair-key" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={UNSET}>Not set</SelectItem>
                {(Object.keys(KEY_RELATION_LABELS) as KeyRelation[]).map((value) => (
                  <SelectItem key={value} value={value}>{KEY_RELATION_LABELS[value]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Pin map</Label>
            <p className="flex h-8 items-center text-sm tabular-nums text-muted-foreground">{pins ? `${pins} pins` : "—"}</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button disabled={saving || !canSave} onClick={() => void save()}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MateRow({ part, canMutate, busy, onEdit, onRemove }: {
  part: MatingPart; canMutate: boolean; busy: boolean; onEdit: () => void; onRemove: () => void;
}) {
  return (
    <div className="flex h-9 items-center gap-2 border-b px-3 text-xs last:border-b-0">
      <span className="min-w-0 flex-1 truncate" title={part.name}>
        <span className="font-medium">{label(part)}</span>
        <span className="text-muted-foreground"> · {part.manufacturer}</span>
      </span>
      <span className="w-28 shrink-0 text-right tabular-nums text-muted-foreground">{gapText(part)}</span>
      <span className="hidden w-16 shrink-0 text-muted-foreground sm:inline">
        {part.keyRelation ? KEY_RELATION_LABELS[part.keyRelation] : ""}
      </span>
      <span className="hidden w-14 shrink-0 text-right tabular-nums text-muted-foreground sm:inline">
        {part.pinMap ? `${Object.keys(part.pinMap).length} pins` : ""}
      </span>
      {canMutate ? (
        <>
          <Button size="icon-sm" variant="ghost" aria-label={`Edit pair with ${label(part)}`} title="Edit pair" disabled={busy} onClick={onEdit}>
            <Edit3 className="h-3.5 w-3.5" />
          </Button>
          <Button size="icon-sm" variant="ghost" className="hover:text-destructive" aria-label={`Remove ${label(part)}`} title="Remove" disabled={busy} onClick={onRemove}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </>
      ) : null}
    </div>
  );
}

/**
 * "Mates with" on a part's overview: the parts it plugs into, and per pair the
 * mated gap, its tolerance and how the keys line up. System Builder V4 places
 * board-to-board mates and checks harness ends from these. The pin map is set
 * through the API, SDK or MCP and only counted here.
 */
export function MatesWithPanel({ componentId, canMutate }: { componentId: string; canMutate: boolean }) {
  const [mates, setMates] = useState<{ id: string; items: MatingPart[] } | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MatingPart[]>([]);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<MatingPart | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    listMates(componentId, controller.signal)
      .then((body) => setMates({ id: componentId, items: body.items }))
      .catch(() => !controller.signal.aborted && setMates({ id: componentId, items: [] }));
    return () => controller.abort();
  }, [componentId]);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) return undefined;
    const controller = new AbortController();
    const params = new URLSearchParams({ q: text, page: "1", page_size: "8", lightweight: "true", kind: "part" });
    const timer = window.setTimeout(() => {
      listComponents(params, controller.signal)
        .then((body) => setResults(body.items.flatMap((item) => (item.id === componentId ? [] : [{
          componentId: item.id, name: item.value || item.description || item.mpn, mpn: item.mpn, manufacturer: item.manufacturer,
        }]))))
        .catch(() => undefined);
    }, 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, componentId]);

  const change = async (partner: string, add: boolean) => {
    setBusy(true);
    try {
      const body = await (add ? addMate(componentId, partner) : removeMate(componentId, partner));
      setMates({ id: componentId, items: body.items });
      if (add) {
        setQuery("");
        setResults([]);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not change the mating parts");
    } finally {
      setBusy(false);
    }
  };

  const items = mates?.id === componentId ? mates.items : null;
  const known = new Set((items ?? []).map((item) => item.componentId));
  const shown = query.trim().length < 2 ? [] : results.filter((result) => !known.has(result.componentId));

  return (
    <PanelCard title="Mates with" className="overflow-hidden [&_[data-slot=card-content]]:p-0">
      {items === null ? <LoadingState label="Loading mating parts" /> : null}
      {items?.length ? (
        <div className="flex h-8 items-center gap-2 border-b bg-muted/40 px-3 text-xs font-medium text-muted-foreground">
          <span className="flex-1">Part</span>
          <span className="w-28 shrink-0 text-right">Mated gap</span>
          <span className="hidden w-16 shrink-0 sm:inline">Keys</span>
          <span className="hidden w-14 shrink-0 text-right sm:inline">Pin map</span>
          {canMutate ? <span className="w-16 shrink-0" /> : null}
        </div>
      ) : null}
      {items?.map((part) => (
        <MateRow key={part.componentId} part={part} canMutate={canMutate} busy={busy}
          onEdit={() => setEditing(part)} onRemove={() => void change(part.componentId, false)} />
      ))}
      {items?.length === 0 ? <EmptyState icon={Cable} title="No mating parts" /> : null}
      {canMutate ? (
        <div className="border-t p-2">
          <Input aria-label="Find a mating part" placeholder="Add by MPN or name" className="h-8 text-xs" value={query}
            onChange={(event) => setQuery(event.target.value)} />
        </div>
      ) : null}
      {shown.map((result) => (
        <div key={result.componentId} className="flex h-9 items-center gap-2 border-t px-3 text-xs">
          <span className="min-w-0 flex-1 truncate" title={result.name}>
            <span className="font-medium">{label(result)}</span>
            <span className="text-muted-foreground"> · {result.manufacturer}</span>
          </span>
          <Button size="icon-sm" variant="ghost" aria-label={`Add ${label(result)}`} title="Add" disabled={busy}
            onClick={() => void change(result.componentId, true)}>
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
      {editing ? (
        <PairDialog componentId={componentId} partner={editing} onClose={() => setEditing(null)}
          onSaved={(next) => setMates({ id: componentId, items: next })} />
      ) : null}
    </PanelCard>
  );
}
