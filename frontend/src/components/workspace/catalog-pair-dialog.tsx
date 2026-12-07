import { useState } from "react";
import { Loader2 } from "lucide-react";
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
import { setPairData } from "./catalog-client";
import type { KeyRelation, MatingPart, PairDataChange } from "./library-component-mates";

/** How two parts' keys relate when mated, as the catalog labels it. */
export const KEY_RELATION_LABELS: Record<KeyRelation, string> = { aligned: "Aligned", opposite: "Opposite", either: "Either" };

const UNSET = "unset";

/** `""` is unset; anything else must be a finite number. */
function parseMm(text: string): number | null | undefined {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : undefined;
}

/** The catalog pair dialog (D29): a pair's mated gap, tolerance and key relation, pairing the parts if needed. */
export function PairDialog({ componentId, partner, onClose, onSaved }: {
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
          <DialogTitle>Pair with {partner.mpn || partner.name}</DialogTitle>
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
