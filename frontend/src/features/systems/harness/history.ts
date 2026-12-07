/**
 * The harness designer's undo and redo (F23): snapshots the harness and its
 * layout entries before each edit and restores them via `restore-harness`.
 */
import type { Apply, DocumentHarness, Op, SystemDocument, SystemRecord } from "../api";
import { type RevisionHistory, useRevisionHistory } from "../use-revision-history";

export interface HarnessSnapshot {
  harness: DocumentHarness;
  layout: Record<string, unknown>;
  layout3d: Record<string, unknown>;
}

function under(items: Record<string, unknown> | undefined, prefix: string): Record<string, unknown> {
  return Object.fromEntries(Object.entries(items ?? {}).filter(([k]) => k.startsWith(prefix)));
}

/** The harness and its `harness/…` layout entries as the document holds them; null when it is gone. */
export function snapshotOf(document: SystemDocument, harness: string): HarnessSnapshot | null {
  const h = document.harnesses?.find((x) => x.id === harness);
  if (!h) return null;
  const prefix = `${harness}/`;
  return {
    harness: h,
    layout: under(document.layout as Record<string, unknown> | undefined, prefix),
    layout3d: under(document.layout3d as Record<string, unknown> | undefined, prefix),
  };
}

export function restoreOp(snapshot: HarnessSnapshot): Op {
  return { op: "restore-harness", harness: snapshot.harness.id, snapshot: snapshot.harness, layout: snapshot.layout, layout3d: snapshot.layout3d };
}

export type HarnessHistory = RevisionHistory;

export function useHarnessHistory(record: SystemRecord | undefined, harness: string | null, onApply: Apply): HarnessHistory {
  return useRevisionHistory<HarnessSnapshot>({
    record,
    scope: harness ?? "",
    onApply,
    snapshotForOps: (rec) => (harness ? snapshotOf(rec.document, harness) : null),
    snapshotForTarget: (rec) => (harness ? snapshotOf(rec.document, harness) : null),
    restoreOps: (_rec, target) => [restoreOp(target)],
  });
}
