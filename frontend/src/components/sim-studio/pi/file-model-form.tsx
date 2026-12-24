import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FileInput } from "@/components/ui/file-input";

import * as api from "../api";
import { Choice, DraftText, Row } from "../dc-drop/fact-fields";
import type { ComponentAssignment } from "../types";

import { fileComponent, isTouchstone } from "./site-models";

type Mount = "series-through" | "shunt-through";
const MOUNTS: [Mount, string][] = [["series-through", "Series-through"], ["shunt-through", "Shunt-through"]];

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
    const [mount, setMount] = useState<Mount>(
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
        <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); void save(); }}>
            <FileInput accept={ACCEPT} aria-label="Model file" className="h-7 overflow-hidden rounded-md" value={file} onValueChange={setFile} disabled={!canEdit || busy} placeholder={name || undefined} />
            {twoPort && <Row label="Measured" wide><Choice label="Measured" value={mount} options={MOUNTS} disabled={!canEdit || busy} onChange={setMount} /></Row>}
            {name && !isTouchstone(name) && <Row label="Subcircuit" wide><DraftText label="Subcircuit" value={subcircuit} placeholder="First in the file" disabled={!canEdit || busy} onChange={setSubcircuit} /></Row>}
            <Button type="submit" size="xs" disabled={!canEdit || busy || !file}>Save</Button>
        </form>
    );
}
