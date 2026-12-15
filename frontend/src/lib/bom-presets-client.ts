import { fetchChecked, fetchJson } from "@/lib/api";
import type { BomPreset, BomPresetBody, BomPresetList } from "@/types/bom-presets";

const ROOT = "/api/settings/bom-presets";
const JSON_HEADERS = { "Content-Type": "application/json" };

export const BOM_PRESETS_KEY = ["bom-presets"] as const;

function at(preset: Pick<BomPreset, "name">): string {
    return `${ROOT}/${encodeURIComponent(preset.name)}`;
}

export function listBomPresets(signal?: AbortSignal): Promise<BomPresetList> {
    return fetchJson<BomPresetList>(ROOT, { signal }, "Failed to load the BOM presets");
}

export function createBomPreset(body: BomPresetBody): Promise<BomPreset> {
    return fetchJson<BomPreset>(
        ROOT,
        { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(body) },
        "Failed to add the BOM preset",
    );
}

/** Guarded by the ETag the list gave, so a change made elsewhere is refused rather than overwritten. */
export function updateBomPreset(preset: BomPreset, body: BomPresetBody): Promise<BomPreset> {
    return fetchJson<BomPreset>(
        at(preset),
        { method: "PUT", headers: { ...JSON_HEADERS, "If-Match": preset.etag }, body: JSON.stringify(body) },
        "Failed to save the BOM preset",
    );
}

export async function deleteBomPreset(preset: BomPreset): Promise<void> {
    await fetchChecked(at(preset), { method: "DELETE", headers: { "If-Match": preset.etag } }, "Failed to delete the BOM preset");
}
