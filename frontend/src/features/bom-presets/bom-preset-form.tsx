import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { BomPreset, BomPresetBody, BomPresetColumn } from "@/types/bom-presets";

/** Each column row carries a stable key, so reordering keeps focus on the right input. */
interface ColumnRow extends BomPresetColumn {
    key: number;
}

interface BomPresetFormProps {
    /** The preset being edited; absent when adding. */
    preset?: BomPreset;
    busy: boolean;
    onSubmit: (body: BomPresetBody) => void;
    onCancel: () => void;
}

let nextKey = 0;
const row = (column: BomPresetColumn): ColumnRow => ({ ...column, key: nextKey++ });

/** Fields that look like KiCad's own and the header a spreadsheet usually gives them. */
export const GENERATED_FIELD_HINT = "${ITEM_NUMBER}, ${QUANTITY}, ${DNP}, Reference, Value, Footprint, Datasheet, Description";

/** A pasted header row (tabs from a spreadsheet, or one header per line) as columns whose field is the header. */
export function columnsFromHeaders(text: string): BomPresetColumn[] {
    return text
        .split(/[\t\r\n]+/)
        .map((header) => header.trim())
        .filter(Boolean)
        .map((header) => ({ field: header, label: header }));
}

function splitList(text: string): string[] {
    return text.split(",").map((part) => part.trim()).filter(Boolean);
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-1.5">
            <Label htmlFor={id}>{label}</Label>
            {children}
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
    );
}

export function BomPresetForm({ preset, busy, onSubmit, onCancel }: BomPresetFormProps) {
    const [name, setName] = useState(preset?.name ?? "");
    const [description, setDescription] = useState(preset?.description ?? "");
    const [columns, setColumns] = useState<ColumnRow[]>(() => (preset?.columns ?? [{ field: "Reference", label: "Reference" }]).map(row));
    const [groupBy, setGroupBy] = useState(() => (preset?.group_by ?? ["Value", "Footprint"]).join(", "));
    const [sortField, setSortField] = useState(preset?.sort_field ?? "Reference");
    const [filter, setFilter] = useState(preset?.filter ?? "");
    const [excludeDnp, setExcludeDnp] = useState(preset?.exclude_dnp ?? false);
    const [pasted, setPasted] = useState("");

    const change = (key: number, part: Partial<BomPresetColumn>) =>
        setColumns((current) => current.map((column) => (column.key === key ? { ...column, ...part } : column)));
    const move = (index: number, by: number) =>
        setColumns((current) => {
            const next = [...current];
            const [moved] = next.splice(index, 1);
            next.splice(index + by, 0, moved);
            return next;
        });

    const commaIn = columns.find((column) => column.field.includes(",") || column.label.includes(","));
    const empty = columns.some((column) => !column.field.trim());
    const invalid = !name.trim() || columns.length === 0 || empty || Boolean(commaIn);

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        if (invalid) return;
        onSubmit({
            name: name.trim(),
            description: description.trim(),
            columns: columns.map(({ field, label }) => ({ field: field.trim(), label: label.trim() || field.trim() })),
            group_by: splitList(groupBy),
            sort_field: sortField.trim() || "Reference",
            filter: filter.trim(),
            exclude_dnp: excludeDnp,
        });
    };

    return (
        <form className="flex flex-col gap-4 max-w-3xl" onSubmit={submit}>
            <Field id="bom-preset-name" label="Name" hint="Shown in Release Studio's BOM preset list on every project.">
                <Input id="bom-preset-name" value={name} onChange={(event) => setName(event.target.value)} required />
            </Field>
            <Field id="bom-preset-description" label="Description">
                <Input id="bom-preset-description" value={description} onChange={(event) => setDescription(event.target.value)} />
            </Field>

            <fieldset className="flex flex-col gap-2">
                <legend className="text-sm font-medium mb-1">Columns</legend>
                <p className="text-xs text-muted-foreground">
                    Field is the symbol field KiCad reads; Header is what the BOM prints. KiCad&apos;s generated fields: {GENERATED_FIELD_HINT}.
                </p>
                <div className="grid grid-cols-[2rem_1fr_1fr_auto] gap-2 items-center text-xs text-muted-foreground">
                    <span>#</span><span>Field</span><span>Header</span><span />
                </div>
                <ol className="flex flex-col gap-2">
                    {columns.map((column, index) => (
                        <li key={column.key} className="grid grid-cols-[2rem_1fr_1fr_auto] gap-2 items-center">
                            <span className="text-xs text-muted-foreground tabular-nums">{index + 1}</span>
                            <Input
                                aria-label={`Column ${index + 1} field`}
                                value={column.field}
                                onChange={(event) => change(column.key, { field: event.target.value })}
                            />
                            <Input
                                aria-label={`Column ${index + 1} header`}
                                value={column.label}
                                placeholder={column.field}
                                onChange={(event) => change(column.key, { label: event.target.value })}
                            />
                            <div className="flex gap-1">
                                <Button type="button" size="icon" variant="ghost" aria-label={`Move column ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)}>
                                    <ArrowUp className="h-4 w-4" />
                                </Button>
                                <Button type="button" size="icon" variant="ghost" aria-label={`Move column ${index + 1} down`} disabled={index === columns.length - 1} onClick={() => move(index, 1)}>
                                    <ArrowDown className="h-4 w-4" />
                                </Button>
                                <Button type="button" size="icon" variant="ghost" aria-label={`Remove column ${index + 1}`} onClick={() => setColumns((current) => current.filter((item) => item.key !== column.key))}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </li>
                    ))}
                </ol>
                {commaIn && <p className="text-xs text-destructive" role="alert">A field or header cannot contain a comma.</p>}
                <Button type="button" size="sm" variant="outline" className="self-start" onClick={() => setColumns((current) => [...current, row({ field: "", label: "" })])}>
                    <Plus className="mr-1 h-4 w-4" /> Add column
                </Button>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="bom-preset-paste">Paste a header row</Label>
                    <Textarea
                        id="bom-preset-paste"
                        rows={2}
                        value={pasted}
                        placeholder="Copy the header cells from a spreadsheet and paste them here"
                        onChange={(event) => setPasted(event.target.value)}
                    />
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="self-start"
                        disabled={!pasted.trim()}
                        onClick={() => {
                            setColumns(columnsFromHeaders(pasted).map(row));
                            setPasted("");
                        }}
                    >
                        Replace columns with these headers
                    </Button>
                </div>
            </fieldset>

            <Field id="bom-preset-group" label="Group lines by" hint="Comma-separated fields. Parts with equal values in all of them share a line.">
                <Input id="bom-preset-group" value={groupBy} onChange={(event) => setGroupBy(event.target.value)} />
            </Field>
            <Field id="bom-preset-sort" label="Sort by" hint="Lines sort ascending on this field.">
                <Input id="bom-preset-sort" value={sortField} onChange={(event) => setSortField(event.target.value)} />
            </Field>
            <Field id="bom-preset-filter" label="Filter" hint="Optional KiCad BOM filter; lines that match are left out.">
                <Input id="bom-preset-filter" value={filter} onChange={(event) => setFilter(event.target.value)} />
            </Field>
            <div className="flex items-center gap-2">
                <Checkbox id="bom-preset-dnp" checked={excludeDnp} onCheckedChange={(checked) => setExcludeDnp(checked === true)} />
                <Label htmlFor="bom-preset-dnp">Leave out do-not-populate parts</Label>
            </div>

            <div className="flex gap-2">
                <Button type="submit" disabled={busy || invalid}>{preset ? "Save preset" : "Add preset"}</Button>
                <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>Cancel</Button>
            </div>
        </form>
    );
}
