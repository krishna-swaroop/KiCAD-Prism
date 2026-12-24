import { useState, type ReactNode } from "react";
import { Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";

import { pastedRows } from "./efficiency";
import { useFacts } from "./fact-context";
import { DraftNumber } from "./fact-fields";

export interface PointColumn { label: string; unit: string; scale?: number }
interface PointDraft { id: number; at?: number; value?: number }

const drafts = (points: [number, number][], from = 0): PointDraft[] => points.map(([at, value], k) => ({ id: from + k, at, value }));

/** A curve as rows of two numbers, kept by rising first number. A table pasted into any field fills the rows, in the units shown. */
export function PointsEditor({ title, columns, points, least = 0, blank = 0, valid = () => true, action, onSave }: {
    title: string;
    columns: [PointColumn, PointColumn];
    points: [number, number][];
    /** Fewest points that can be saved, and empty rows to start with. */
    least?: number;
    blank?: number;
    valid?: (points: [number, number][]) => boolean;
    /** Stands before the buttons. */
    action?: ReactNode;
    onSave: (points: [number, number][]) => void;
}) {
    const { canEdit } = useFacts();
    const [rows, setRows] = useState<PointDraft[]>(() => (points.length ? drafts(points) : Array.from({ length: blank }, (_, id) => ({ id }))));
    const set = (id: number, change: Partial<PointDraft>) => setRows((current) => current.map((row) => (row.id === id ? { ...row, ...change } : row)));
    const fresh = Math.max(-1, ...rows.map((row) => row.id)) + 1;
    const filled = rows.filter((row) => row.at !== undefined || row.value !== undefined);
    const next = filled.map((row): [number, number] => [row.at!, row.value!]).sort((a, b) => a[0] - b[0]);
    const complete = filled.every((row) => row.at !== undefined && row.value !== undefined && row.value > 0) && next.length >= least && valid(next);
    const changed = JSON.stringify(next) !== JSON.stringify(points);
    const [first, second] = columns;
    return (
        <form className="space-y-1" onSubmit={(event) => { event.preventDefault(); if (complete && changed) onSave(next); }}
            onPaste={(event) => {
                const pasted = canEdit ? pastedRows(event.clipboardData.getData("text")) : null;
                if (!pasted) return;
                event.preventDefault();
                // Shares may come as fractions instead of the percent shown.
                const shares = second.scale === 100 && pasted.every(([, value]) => value <= 1) ? 1 : second.scale ?? 1;
                setRows(drafts(pasted.map(([a, b]) => [a / (first.scale ?? 1), b / shares]), fresh));
            }}>
            <div className="flex items-center gap-2 text-xs">
                <span className="flex-1 text-muted-foreground">{title}</span>
                {action}
                <Button type="button" variant="ghost" size="xs" disabled={!canEdit} onClick={() => setRows((current) => [...current, { id: fresh }])}>
                    <Plus aria-hidden /> Point
                </Button>
                {(changed || rows.length > 0) && <Button type="submit" size="xs" disabled={!canEdit || !complete || !changed}>Save</Button>}
            </div>
            {rows.map((row) => (
                <div key={row.id} className="flex items-center gap-1">
                    <DraftNumber label={first.label} value={row.at} scale={first.scale} unit={first.unit} disabled={!canEdit} placeholder="" onChange={(at) => set(row.id, { at })} />
                    <DraftNumber label={second.label} value={row.value} scale={second.scale} unit={second.unit} disabled={!canEdit} placeholder="" onChange={(value) => set(row.id, { value })} />
                    <Button type="button" variant="ghost" size="icon-xs" title="Remove point" aria-label="Remove point" disabled={!canEdit}
                        onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))}>
                        <X className="size-3" aria-hidden />
                    </Button>
                </div>
            ))}
        </form>
    );
}
