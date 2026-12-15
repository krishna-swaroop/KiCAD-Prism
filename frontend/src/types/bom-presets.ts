/** One column of an organization BOM preset: a symbol field and the header printed for it. */
export interface BomPresetColumn {
    field: string;
    label: string;
}

/** What an administrator edits. Lines always sort ascending (KiCad 10.0 cannot sort descending from the CLI). */
export interface BomPresetBody {
    name: string;
    description: string;
    columns: BomPresetColumn[];
    group_by: string[];
    sort_field: string;
    filter: string;
    exclude_dnp: boolean;
}

export interface BomPreset extends BomPresetBody {
    created_at: string | null;
    updated_at: string | null;
    updated_by: string;
    etag: string;
}

export interface BomPresetList {
    presets: BomPreset[];
}
