import { useState } from "react";
import { Loader2, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { isFieldRequired } from "@/lib/catalog-field-rules";
import { useServerState } from "@/lib/server-state";
import type { CatalogComponent } from "@/types/catalog";

import { createComponent, listMetadataFields, patchComponent } from "./catalog-client";
import { activeMetadataFields } from "./library-component-metadata-form";
import { factsOf, HARNESS_TYPES, readRow, rowsOf, editText, type HarnessType } from "./library-harness-part-facts";

const EXAMPLES: Record<string, string> = { "Wire size": "28–22 AWG", "Insulation diameter": "0.8–1.4", "Fits diameter": "3–6", Temperature: "−40 to 105", "Shrink ratio": "3" };

const IDENTITY = { manufacturer: "Manufacturer", mpn: "Part number", description: "Description", datasheet_url: "Datasheet URL" } as const;

/**
 * A new harness part, or a new revision of `part`. Its type decides which fields there are; what is in
 * the fields of another type stays as it was stored.
 */
export function HarnessPartDialog({ part, wired = false, onOpenChange, onSaved }: {
  part?: CatalogComponent;
  /** It has a pinout, which says its type. */
  wired?: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (part: CatalogComponent) => void;
}) {
  const stored = part ? factsOf(part.extra_fields) : {};
  const [type, setType] = useState<HarnessType>((part?.harness_type as HarnessType) ?? "housing");
  const [identity, setIdentity] = useState({ manufacturer: part?.manufacturer ?? "", mpn: part?.mpn ?? "", description: part?.description ?? "", datasheet_url: part?.datasheet_url ?? "" });
  // What was typed in a row, by its label; a row that is not here shows what is stored.
  const [typed, setTyped] = useState<Readonly<Record<string, string>>>({});
  const [custom, setCustom] = useState<Readonly<Record<string, string>>>({});
  const [summary, setSummary] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // A field an admin made required is asked for here too, or the server refuses the part.
  const fields = useServerState(["catalog", "metadata-fields"], () => listMetadataFields());
  const asked = activeMetadataFields(fields.data?.items ?? []).filter((f) => !f.built_in && f.storage_kind === "extra" && isFieldRequired(f));
  const customValue = (key: string) => custom[key] ?? String(part?.extra_fields[key] ?? "");

  const rows = rowsOf(type);
  const shown = (label: string) => typed[label];
  const read = rows.map((row) => ({ row, fields: shown(row.label) === undefined ? {} : readRow(shown(row.label), row) }));
  // The summary says what was changed until someone writes their own.
  const changed = [...(part && type !== part.harness_type ? ["Type"] : []),
    ...(Object.keys(IDENTITY) as (keyof typeof IDENTITY)[]).flatMap((key) => (part && identity[key].trim() !== (part[key] ?? "") ? [IDENTITY[key]] : [])),
    ...asked.flatMap((f) => (customValue(f.storage_key).trim() !== String(part?.extra_fields[f.storage_key] ?? "") ? [f.label] : [])),
    ...rows.flatMap((row) => (typed[row.label] === undefined || typed[row.label] === editText(stored, row) ? [] : [row.label]))];
  const said = summary ?? (changed.length ? `Change ${changed.join(", ").toLowerCase()}` : "Edit harness part");
  const ready = Boolean(identity.manufacturer.trim() && identity.mpn.trim() && identity.description.trim() && (!part || said.trim()))
    && read.every((r) => r.fields) && asked.every((f) => customValue(f.storage_key).trim());

  const save = async () => {
    setBusy(true);
    // Value is the part number on a part made here, and follows it.
    const follows = part && (!part.value || part.value === part.mpn);
    const own = Object.fromEntries(Object.entries(identity).map(([key, value]) => [key, value.trim()]));
    const extra: Record<string, string> = {
      ...Object.fromEntries(Object.entries(part?.extra_fields ?? {}).map(([key, value]) => [key, String(value ?? "")])),
      ...Object.assign({}, ...read.map((r) => r.fields)),
      ...Object.fromEntries(asked.map((f) => [f.storage_key, customValue(f.storage_key).trim()])),
      harness_role: type,
    };
    try {
      onSaved(await (part
        ? patchComponent(part.id, { ...own, ...(follows ? { value: own.mpn } : {}), extra_fields: extra, change_summary: said.trim() }, part.revision_id)
        : createComponent({
          value: own.mpn, manufacturer: own.manufacturer, manufacturer_part_number: own.mpn, description: own.description, datasheet: own.datasheet_url,
          extra_fields: Object.fromEntries(Object.entries(extra).filter(([, value]) => value)), change_summary: "Create harness part",
        })));
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : "Could not save the part");
    } finally {
      setBusy(false);
    }
  };

  const field = (key: keyof typeof identity, label: string) => (
    <div className="space-y-2">
      <Label htmlFor={`harness-part-${key}`}>{label}</Label>
      <Input id={`harness-part-${key}`} value={identity[key]} onChange={(event) => setIdentity({ ...identity, [key]: event.target.value })} />
    </div>
  );
  return (
    <Dialog open onOpenChange={(open) => { if (!busy) onOpenChange(open); }}>
      <DialogContent aria-describedby={undefined} className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>{part ? "Edit harness part" : "New harness part"}</DialogTitle></DialogHeader>
        <form id="harness-part" className="grid gap-4 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); if (ready && !busy) void save(); }}>
          <div className="space-y-2">
            <Label htmlFor="harness-part-type">Type *</Label>
            <Select value={type} disabled={wired} onValueChange={(next) => setType(next as HarnessType)}>
              <SelectTrigger id="harness-part-type" className="w-full" title={wired ? "Its pinout sets the type" : undefined}><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(HARNESS_TYPES).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {field("manufacturer", "Manufacturer *")}
          {field("mpn", "Part number *")}
          {field("datasheet_url", "Datasheet URL")}
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="harness-part-description">Description *</Label>
            <Textarea id="harness-part-description" rows={2} value={identity.description} onChange={(event) => setIdentity({ ...identity, description: event.target.value })} />
          </div>
          {read.map(({ row, fields: found }) => {
            const id = `harness-part-${row.label.toLowerCase().replaceAll(" ", "-")}`;
            const value = shown(row.label) ?? editText(stored, row);
            const change = (next: string) => setTyped({ ...typed, [row.label]: next });
            return (
              <div key={row.label} className="space-y-2">
                <Label htmlFor={id}>{row.unit ? `${row.label} (${row.unit})` : row.label}</Label>
                {row.kind === "yes-no" ? (
                  <Select value={value || "unknown"} onValueChange={(next) => change(next === "unknown" ? "" : next)}>
                    <SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="unknown">Unknown</SelectItem><SelectItem value="Yes">Yes</SelectItem><SelectItem value="No">No</SelectItem></SelectContent>
                  </Select>
                ) : <Input id={id} value={value} placeholder={EXAMPLES[row.label]} aria-invalid={!found} aria-describedby={found ? undefined : `${id}-error`} onChange={(event) => change(event.target.value)} />}
                {found ? null : <p id={`${id}-error`} role="alert" className="text-xs text-destructive-text">{row.kind === "size" ? "Not a wire size" : row.kind === "span" ? "Not a range" : row.kind === "count" ? "Not a whole number" : "Not a number above 0"}</p>}
              </div>
            );
          })}
          {asked.map((f) => (
            <div key={f.key} className="space-y-2">
              <Label htmlFor={`harness-part-${f.key}`}>{`${f.label}${f.unit ? ` (${f.unit})` : ""} *`}</Label>
              <Input id={`harness-part-${f.key}`} value={customValue(f.storage_key)} onChange={(event) => setCustom({ ...custom, [f.storage_key]: event.target.value })} />
            </div>
          ))}
          {part ? (
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="harness-part-summary">Change summary *</Label>
              <Input id="harness-part-summary" value={said} onChange={(event) => setSummary(event.target.value)} />
            </div>
          ) : null}
        </form>
        <DialogFooter className="sticky -bottom-6 -mx-6 -mb-6 border-t bg-background px-6 py-3">
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="harness-part" disabled={!ready || busy}>{busy ? <Loader2 className="animate-spin" /> : part ? <Pencil /> : <Plus />} {part ? "Save new revision" : "Create"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
