import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { DocumentPathway } from "./api";
import { NameField } from "./port-parts";

/** The system's pathways (R4): rename or remove one; make one from a routed bundle. */
export function PathwayList({ pathways, canEdit, onApply }: {
  pathways: DocumentPathway[]; canEdit: boolean; onApply: (ops: Record<string, unknown>[]) => Promise<boolean>;
}) {
  if (!pathways.length) return null;
  return (
    <section className="space-y-1.5" aria-label="Pathways">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{`Pathways · ${pathways.length}`}</h3>
      <ul className="space-y-0.5 text-xs">
        {pathways.map((p) => (
          <li key={p.id} className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <NameField value={p.name} disabled={!canEdit} onSave={(name) => void onApply([{ op: "set-pathway", id: p.id, name }])} />
            </div>
            <span className="tabular-nums text-muted-foreground">{p.points.length}</span>
            <Button variant="ghost" size="icon-xs" title="Remove" aria-label={`Remove ${p.name}`} disabled={!canEdit}
              onClick={() => void onApply([{ op: "remove-pathway", id: p.id }])}>
              <Trash2 className="h-3 w-3" />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
