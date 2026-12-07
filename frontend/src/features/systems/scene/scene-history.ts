/**
 * Undo and redo for the system 3D view: snapshots the touched occurrence poses,
 * root occurrence, and harnesses before each edit, delegating revision-tracked
 * stacks to `useRevisionHistory`.
 */
import type { Apply, FreePose, Op, SystemDocument, SystemRecord } from "../api";
import { type HarnessSnapshot, restoreOp, snapshotOf } from "../harness/history";
import { type RevisionHistory, useRevisionHistory } from "../use-revision-history";

/** What an edit touched, as it was. */
export interface SceneSnapshot {
  root: string | null;
  poses: { id: string; pose: FreePose | null }[];
  harnesses: HarnessSnapshot[];
}

/** The occurrences and harnesses `ops` touch. */
export function targetsOf(ops: Op[]): { poses: string[]; harnesses: string[] } {
  const poses = new Set<string>();
  const harnesses = new Set<string>();
  for (const op of ops) {
    if ((op.op === "set-pose" || op.op === "clear-pose") && typeof op.id === "string") poses.add(op.id);
    else if (typeof op.harness === "string") harnesses.add(op.harness);
  }
  return { poses: [...poses], harnesses: [...harnesses] };
}

/** The touched state as `document` holds it; null when an edit can't be put back this way. */
export function snapshotScene(document: SystemDocument, targets: { poses: string[]; harnesses: string[] }): SceneSnapshot | null {
  const harnesses: HarnessSnapshot[] = [];
  for (const id of targets.harnesses) {
    const snap = snapshotOf(document, id);
    if (!snap) return null;
    harnesses.push(snap);
  }
  if (!targets.poses.length && !harnesses.length) return null;
  return {
    root: document.rootOccurrence ?? null,
    poses: targets.poses.map((id) => ({ id, pose: document.layout3d?.[id] ?? null })),
    harnesses,
  };
}

/** The ops that put `snapshot` back over `document`. */
export function restoreSceneOps(document: SystemDocument, snapshot: SceneSnapshot): Op[] {
  const ops: Op[] = [];
  for (const { id, pose } of snapshot.poses) {
    if (pose) ops.push({ op: "set-pose", id, pose });
    else if (document.layout3d?.[id]) ops.push({ op: "clear-pose", id });
  }
  if ((document.rootOccurrence ?? null) !== snapshot.root) ops.push({ op: "set-root", id: snapshot.root });
  for (const h of snapshot.harnesses) ops.push(restoreOp(h));
  return ops;
}

const targetsOfSnapshot = (s: SceneSnapshot) => ({ poses: s.poses.map((p) => p.id), harnesses: s.harnesses.map((h) => h.harness.id) });

export type SceneHistory = RevisionHistory;

export function useSceneHistory(record: SystemRecord | undefined, onApply: Apply): SceneHistory {
  return useRevisionHistory<SceneSnapshot>({
    record,
    onApply,
    snapshotForOps: (rec, ops) => snapshotScene(rec.document, targetsOf(ops)),
    snapshotForTarget: (rec, target) => snapshotScene(rec.document, targetsOfSnapshot(target)),
    restoreOps: (rec, target) => restoreSceneOps(rec.document, target),
  });
}
