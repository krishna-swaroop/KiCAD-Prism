import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { ViewFinding, ViewHarness } from "../api";

type Op = Record<string, unknown>;
const SEVERITY_VARIANT = { error: "destructive", warning: "warning", info: "info" } as const;

/** The inner item a harness finding is about, from its key (`code:h1/e1`). */
export function findingItem(finding: ViewFinding, harness: string): string | null {
  const at = finding.key.indexOf(`:${harness}/`);
  return at < 0 ? null : finding.key.slice(at + harness.length + 2);
}

/** The harness's findings, each with its fix when it has one. */
export function FindingsList({ shown, findings, canEdit, onSelect, onApply }: {
  shown: ViewHarness; findings: ViewFinding[]; canEdit: boolean; onSelect: (item: string) => void; onApply: (ops: Op[]) => Promise<boolean>;
}) {
  return (
    <ul className="text-xs">
      {findings.map((f) => {
        const item = findingItem(f, shown.id);
        const op = f.action?.op;
        return (
          <li key={f.key} className="flex items-center gap-2 border-t px-2 py-1 first:border-t-0">
            <Badge variant={SEVERITY_VARIANT[f.severity]} className="shrink-0">{f.severity}</Badge>
            <button type="button" className="min-w-0 flex-1 truncate text-left enabled:hover:underline" disabled={!item}
              onClick={() => item && onSelect(item)}>{f.message}</button>
            {op && canEdit ? (
              <Button variant="outline" size="xs" onClick={() => void onApply([op])}>Apply</Button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
