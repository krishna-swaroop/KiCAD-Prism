import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CatalogComponent, CatalogMetadataField } from "@/types/catalog";
import { listMetadataFields } from "./catalog-client";
import type { CreateComponentForm } from "./create-component-dialog";
import { ASSET_LABELS } from "./library-component-asset-dialog";
import { MetadataFieldControl } from "./library-component-metadata-fields";
import { activeMetadataFields } from "./library-component-metadata-form";

/**
 * Fields a part series shares but the create form does not show. "Create from" sends them as the
 * source's released revision has them, so the new part keeps them. The part-specific fields the
 * form does not show (vendor part number, SAP code) are not sent, so they start empty.
 */
const KEPT_FIELDS = {
  vendor: "Vendor",
  mass_g: "Mass",
  rqjc_c_w: "RθJC",
  rqjc_top_c_w: "RθJC top",
  temp_min_c: "Min temperature",
  temp_max_c: "Max temperature",
  power_dissipation_w: "Power dissipation",
  rate: "Rate",
} as const satisfies Partial<Record<keyof CatalogComponent, string>>;

/** The create form filled from a released revision: part-specific fields (MPN, datasheet) cleared. */
export function createFromForm(source: CatalogComponent): Partial<CreateComponentForm> {
  return {
    value: source.value,
    manufacturer: source.manufacturer,
    manufacturerPartNumber: "",
    description: source.description,
    datasheet: "",
    category: source.category,
    packageName: source.package_name,
    changeSummary: `Create from ${source.name} v${source.revision}`,
  };
}

/** The custom fields "Create from" starts with: the source's, editable in the dialog. */
export function createFromExtraFields(source: CatalogComponent): Record<string, string> {
  return Object.fromEntries(Object.entries(source.extra_fields ?? {}).map(([key, value]) => [key, String(value ?? "")]));
}

/** The request fields "Create from" adds to the form's: the kept fields, the custom fields as edited, and the source reference. */
export function createFromRequest(source: CatalogComponent, extraFields: Record<string, string>): Record<string, unknown> {
  const kept = Object.fromEntries(Object.keys(KEPT_FIELDS).map((key) => [key, source[key as keyof typeof KEPT_FIELDS] ?? ""]));
  const extra = Object.fromEntries(Object.entries(extraFields).flatMap(([key, value]) => (value.trim() ? [[key, value.trim()]] : [])));
  return {
    ...kept,
    extra_fields: extra,
    source: { component_id: source.id, expected_revision_id: source.revision_id },
  };
}

/**
 * The custom fields of the new part, editable: those the source fills in and those the catalog
 * requires. A part-specific one (an internal part number, say) can be changed or cleared here.
 */
export function CreateFromCustomFields({
  values,
  onChange,
}: {
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  const [fields, setFields] = useState<CatalogMetadataField[]>([]);
  useEffect(() => {
    let cancelled = false;
    listMetadataFields()
      .then((payload) => { if (!cancelled) setFields(activeMetadataFields(payload.items ?? []).filter((field) => field.storage_kind === "extra")); })
      .catch(() => { if (!cancelled) setFields([]); });
    return () => { cancelled = true; };
  }, []);
  const [initialKeys] = useState(() => Object.keys(values).filter((key) => values[key].trim()));
  const initial = new Set(initialKeys);
  const defined = fields.filter((field) => field.required || initial.has(field.storage_key));
  const definedKeys = new Set(fields.map((field) => field.storage_key));
  const undefinedKeys = initialKeys.filter((key) => !definedKeys.has(key));
  if (!defined.length && !undefinedKeys.length) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-2" aria-label="Custom fields">
      {defined.map((field) => (
        <MetadataFieldControl
          key={field.storage_key}
          field={field}
          value={values[field.storage_key] ?? ""}
          required={field.required}
          error=""
          onChange={(value) => onChange(field.storage_key, value)}
        />
      ))}
      {undefinedKeys.map((key) => (
        <div key={key} className="space-y-2">
          <Label htmlFor={`create-from-extra-${key}`}>{key}</Label>
          <Input id={`create-from-extra-${key}`} value={values[key] ?? ""} onChange={(event) => onChange(key, event.target.value)} />
        </div>
      ))}
    </div>
  );
}

/** What the new component gets from the source besides the form: linked files and kept fields. */
export function CreateFromSummary({ source }: { source: CatalogComponent }) {
  const kept = Object.entries(KEPT_FIELDS).flatMap(([key, label]) => (String(source[key as keyof typeof KEPT_FIELDS] ?? "").trim() ? [label] : []));
  return (
    <div className="space-y-2 rounded-md border bg-muted/30 p-3 text-xs" aria-label="Copied from the source">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-muted-foreground">Links v{source.revision}</span>
        {source.assets.map((asset) => (
          <Badge key={asset.id} variant="secondary" title={`${asset.target_library}:${asset.target_name}`}>{ASSET_LABELS[asset.asset_type]} · {asset.target_name || asset.name}</Badge>
        ))}
        {source.representations.length > 1 ? <Badge variant="outline">{source.representations.length} representations</Badge> : null}
      </div>
      {kept.length ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-muted-foreground">Keeps</span>
          {kept.map((label) => <Badge key={label} variant="outline">{label}</Badge>)}
        </div>
      ) : null}
    </div>
  );
}
