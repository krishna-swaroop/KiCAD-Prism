import { DefinitionRows } from "@/components/workspace/library-component-chrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { connectorKey, newConnectionId, usedIds, type MateSuggestion, type SystemDocument } from "./api";

/** A suggested mate (D28): its ends, why it is offered, its rivals; Accept connects it, Dismiss hides it. */
export function MateSuggestionProperties({ suggestion, rivals, names, document, canEdit, onApply, onSelect }: {
  suggestion: MateSuggestion; rivals: MateSuggestion[]; names: Map<string, string>; document: SystemDocument;
  canEdit: boolean; onApply: (ops: Record<string, unknown>[]) => Promise<boolean>; onSelect: (id: string | null) => void;
}) {
  const end = (e: MateSuggestion["a"]) => `${names.get(e.occ) ?? e.occ} / ${e.conn}`;
  const accept = async () => {
    const id = newConnectionId(usedIds(document));
    if (await onApply([{ op: "accept-suggestions", keys: [suggestion.key], ids: [id] }])) onSelect(id);
  };
  const dismiss = async () => {
    if (await onApply([{ op: "dismiss-suggestion", key: suggestion.key }])) onSelect(null);
  };
  return (
    <div className="space-y-4">
      <DefinitionRows rows={[
        { label: "A", value: (
          <button type="button" className="hover:underline" onClick={() => onSelect(connectorKey(suggestion.a.occ, suggestion.a.conn))}>
            {end(suggestion.a)}
          </button>
        ) },
        { label: "B", value: (
          <button type="button" className="hover:underline" onClick={() => onSelect(connectorKey(suggestion.b.occ, suggestion.b.conn))}>
            {end(suggestion.b)}
          </button>
        ) },
        { label: "Basis", value: suggestion.basis },
        { label: "Pair data", value: (
          <Badge variant={suggestion.complete ? "success" : "warning"}>{suggestion.complete ? "complete" : "missing"}</Badge>
        ) },
      ]} />
      {rivals.length > 0 ? (
        <section className="space-y-1.5" aria-label="Rivals">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{`Rivals · ${rivals.length}`}</h3>
          <ul className="space-y-0.5 text-xs">
            {rivals.map((r) => (
              <li key={r.key}>
                <button type="button" onClick={() => onSelect(r.key)}
                  className="w-full rounded px-1 py-1 text-left hover:bg-accent">
                  {`${end(r.a)} ↔ ${end(r.b)}`}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className="flex gap-2">
        <Button size="xs" disabled={!canEdit} onClick={() => void accept()}>Accept</Button>
        <Button variant="outline" size="xs" disabled={!canEdit} onClick={() => void dismiss()}>Dismiss</Button>
      </div>
    </div>
  );
}
