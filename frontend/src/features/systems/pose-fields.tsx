import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { FreePose, Placement } from "./api";

const FIELDS: { key: keyof FreePose; label: string }[] = [
  { key: "x", label: "X" }, { key: "y", label: "Y" }, { key: "z", label: "Z" },
  { key: "rx", label: "RX" }, { key: "ry", label: "RY" }, { key: "rz", label: "RZ" },
];

function PoseField({ label, value, disabled, onCommit }: {
  label: string; value: number; disabled: boolean; onCommit: (value: number) => void;
}) {
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    if (text === null) return;
    const next = Number(text);
    setText(null);
    if (text.trim() !== "" && Number.isFinite(next) && next !== value) onCommit(next);
  };
  return (
    <label className="flex items-center gap-1 text-xs">
      <span className="w-5 shrink-0 text-muted-foreground">{label}</span>
      <Input value={text ?? String(value)} disabled={disabled} inputMode="decimal" aria-label={label}
        className="h-7 px-1.5 font-mono text-xs tabular-nums"
        onChange={(event) => setText(event.target.value)} onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
          if (event.key === "Escape") setText(null);
        }} />
    </label>
  );
}

/** Pose inputs for `keys`; each commit sets one key. */
export function PoseGrid({ pose, keys = FIELDS.map((f) => f.key), disabled, onSet }: {
  pose: FreePose; keys?: (keyof FreePose)[]; disabled: boolean; onSet: (key: keyof FreePose, value: number) => void;
}) {
  const shown = new Set(keys);
  return (
    <div className="grid grid-cols-3 gap-1">
      {FIELDS.filter(({ key }) => shown.has(key)).map(({ key, label }) => (
        <PoseField key={`${key}:${pose[key]}`} label={label} value={pose[key]} disabled={disabled}
          onCommit={(value) => onSet(key, value)} />
      ))}
    </div>
  );
}

/**
 * An occurrence's 3D pose (D50): editable where no mate places it, mm and
 * degrees; Clear forgets a free pose. A mated occurrence shows nothing here.
 */
export function PoseFields({ occ, placement, canEdit, onApply }: {
  occ: string; placement: Placement | null | undefined; canEdit: boolean;
  onApply: (ops: Record<string, unknown>[]) => Promise<boolean>;
}) {
  const placed = placement?.occurrences.find((o) => o.occ === occ);
  if (!placed || (placed.source !== "free" && placed.source !== "unplaced")) return null;
  const set = (key: keyof FreePose, value: number) => void onApply([{ op: "set-pose", id: occ, pose: { [key]: value } }]);
  return (
    <section className="space-y-1.5" aria-label="Pose">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Pose</h3>
        {canEdit && placed.source === "free" ? (
          <Button variant="ghost" size="xs" onClick={() => void onApply([{ op: "clear-pose", id: occ }])}>Clear</Button>
        ) : null}
      </div>
      <PoseGrid pose={placed.pose} disabled={!canEdit} onSet={set} />
    </section>
  );
}
