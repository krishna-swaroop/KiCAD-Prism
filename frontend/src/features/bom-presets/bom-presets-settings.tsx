import { useCallback, useState } from "react";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog, useConfirmTarget } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
    BOM_PRESETS_KEY,
    createBomPreset,
    deleteBomPreset,
    listBomPresets,
    updateBomPreset,
} from "@/lib/bom-presets-client";
import { useServerState } from "@/lib/server-state";
import type { BomPreset, BomPresetBody } from "@/types/bom-presets";

import { BomPresetForm } from "./bom-preset-form";

type View = { kind: "list" } | { kind: "add" } | { kind: "edit"; preset: BomPreset };

function messageOf(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
}

/** Organization BOM presets: defined once here, offered first on every project's Release Studio Source stage. */
export function BomPresetsSettings() {
    const read = useServerState(BOM_PRESETS_KEY, (signal) => listBomPresets(signal));
    const presets = read.data?.presets ?? null;
    const [view, setView] = useState<View>({ kind: "list" });
    const [busy, setBusy] = useState(false);
    const confirm = useConfirmTarget<BomPreset>();

    const run = useCallback(
        async (action: () => Promise<unknown>, failure: string, success: string): Promise<boolean> => {
            setBusy(true);
            try {
                await action();
                toast.success(success);
                return true;
            } catch (caught) {
                toast.error(messageOf(caught, failure));
                return false;
            } finally {
                // A write refused because the preset changed elsewhere: show what it is now.
                try {
                    await read.refresh();
                } catch {
                    // The list keeps what it last read.
                } finally {
                    setBusy(false);
                }
            }
        },
        [read],
    );

    const save = async (body: BomPresetBody) => {
        const editing = view.kind === "edit" ? view.preset : null;
        const saved = await run(
            () => (editing ? updateBomPreset(editing, body) : createBomPreset(body)),
            "Failed to save the BOM preset",
            editing ? `Saved ${body.name}` : `Added ${body.name}`,
        );
        if (saved) setView({ kind: "list" });
    };

    if (view.kind !== "list") {
        return (
            <section className="flex flex-col gap-4">
                <Button variant="ghost" size="sm" className="self-start" onClick={() => setView({ kind: "list" })}>
                    <ArrowLeft className="mr-1 h-4 w-4" /> BOM presets
                </Button>
                <h3 className="text-lg font-semibold">{view.kind === "edit" ? `Edit ${view.preset.name}` : "Add a BOM preset"}</h3>
                <BomPresetForm
                    preset={view.kind === "edit" ? view.preset : undefined}
                    busy={busy}
                    onSubmit={(body) => void save(body)}
                    onCancel={() => setView({ kind: "list" })}
                />
            </section>
        );
    }

    return (
        <section className="flex flex-col gap-4">
            <div className="flex flex-col items-start gap-3">
                <div>
                    <h3 className="text-lg font-semibold">BOM presets</h3>
                    <p className="text-sm text-muted-foreground max-w-xl">
                        BOM layouts for every project. Release Studio lists them first and picks the first one unless a project chose
                        another. A release keeps the layout it was built with, even if the preset changes later.
                    </p>
                </div>
                <Button size="sm" onClick={() => setView({ kind: "add" })}>
                    <Plus className="mr-1 h-4 w-4" /> Add preset
                </Button>
            </div>

            {read.error && !presets && <p className="text-sm text-destructive" role="alert">{read.error.message}</p>}
            {!presets && !read.error && <Skeleton className="h-24 w-full" />}
            {presets && presets.length === 0 && (
                <p className="text-sm text-muted-foreground">No BOM presets yet. Releases use the presets saved in each project.</p>
            )}
            {presets && presets.length > 0 && (
                <ul className="flex flex-col gap-3">
                    {presets.map((preset) => (
                        <li key={preset.name} className="rounded-md border p-3 flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <p className="font-medium">{preset.name}</p>
                                {preset.description && <p className="text-sm text-muted-foreground">{preset.description}</p>}
                                <p className="text-xs text-muted-foreground mt-1 break-words">
                                    {preset.columns.length} columns: {preset.columns.map((column) => column.label || column.field).join(" · ")}
                                </p>
                                {preset.updated_by && <p className="text-xs text-muted-foreground mt-1">Last changed by {preset.updated_by}</p>}
                            </div>
                            <div className="flex gap-1 shrink-0">
                                <Button size="icon" variant="ghost" aria-label={`Edit ${preset.name}`} disabled={busy} onClick={() => setView({ kind: "edit", preset })}>
                                    <Pencil className="h-4 w-4" />
                                </Button>
                                <Button size="icon" variant="ghost" aria-label={`Delete ${preset.name}`} disabled={busy} onClick={() => confirm.request(preset)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <ConfirmDialog
                open={confirm.open}
                onOpenChange={(next) => { if (!next) confirm.clear(); }}
                title="Delete BOM preset"
                destructive
                description={`${confirm.target?.name ?? ""} leaves Release Studio's list. Releases already built keep their BOM.`}
                confirmLabel="Delete preset"
                busy={busy}
                onConfirm={() => {
                    const target = confirm.target;
                    if (!target) return;
                    void run(() => deleteBomPreset(target), "Failed to delete the BOM preset", `Deleted ${target.name}`).then(confirm.clear);
                }}
            />
        </section>
    );
}
