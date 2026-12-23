import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import * as api from "../api";
import type { ComponentAssignment } from "../types";

import { fileComponent, isTouchstone } from "./site-models";

const ACCEPT = ".s1p,.s2p,.ts,.cir,.ckt,.sp,.spi,.lib,.mod,.sub";

/** A site's model from a vendor file: Touchstone or a SPICE R/L/C subcircuit, stored and pinned by hash. */
export function FileModelForm({ projectId, model: before, canEdit, onModel }: {
    projectId: string;
    model: ComponentAssignment["model"] | null;
    canEdit: boolean;
    onModel: (model: NonNullable<ComponentAssignment["model"]>) => void;
}) {
    const current = before?.ac?.kind === "touchstone" || before?.ac?.kind === "spice" ? before.ac : null;
    const [file, setFile] = useState<File | null>(null);
    const [mount, setMount] = useState<"series-through" | "shunt-through">(
        current?.mount === "shunt-through" ? "shunt-through" : "series-through");
    const [subcircuit, setSubcircuit] = useState(String(current?.subcircuit ?? ""));
    const [busy, setBusy] = useState(false);
    const name = file?.name ?? (current ? String(current.file) : "");
    const twoPort = /\.s2p$/i.test(name);
    const save = async () => {
        if (!file) return;
        setBusy(true);
        try {
            const stored = await api.uploadModelFile(projectId, file, file.name);
            onModel(fileComponent({
                name: stored.name, sha256: stored.sha256,
                mount: twoPort ? mount : undefined,
                subcircuit: !isTouchstone(stored.name) && subcircuit ? subcircuit : undefined,
            }).model!);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : String(error));
        } finally {
            setBusy(false);
        }
    };
    return (
        <form className="grid grid-cols-2 gap-x-3 gap-y-2" onSubmit={(event) => { event.preventDefault(); void save(); }}>
            <Label className="col-span-2 flex-col items-start gap-1 text-xs font-normal">File
                <Input type="file" accept={ACCEPT} className="h-7 text-xs" disabled={!canEdit || busy}
                    onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
            </Label>
            {current && !file && <div className="col-span-2 truncate font-mono text-muted-foreground">{String(current.file)}</div>}
            {twoPort && (
                <Label className="flex-col items-start gap-1 text-xs font-normal">Measured
                    <Select value={mount} onValueChange={(v) => setMount(v as typeof mount)} disabled={!canEdit || busy}>
                        <SelectTrigger size="sm" className="h-7 w-full text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="series-through" className="text-xs">Series-through</SelectItem>
                            <SelectItem value="shunt-through" className="text-xs">Shunt-through</SelectItem>
                        </SelectContent>
                    </Select>
                </Label>
            )}
            {name && !isTouchstone(name) && (
                <Label className="flex-col items-start gap-1 text-xs font-normal">Subcircuit
                    <Input className="h-7 text-xs" value={subcircuit} placeholder="first" disabled={!canEdit || busy}
                        onChange={(event) => setSubcircuit(event.target.value)} />
                </Label>
            )}
            <div className="col-span-2">
                <Button type="submit" size="xs" disabled={!canEdit || busy || !file}>Save</Button>
            </div>
        </form>
    );
}
