/**
 * Undo and redo for the system 3D view. Before each edit, what it touches is
 * kept: the free pose of each occurrence it moves (and the root, which a first
 * pose may set), and each harness it edits with its layout entries. Undo puts
 * those back as a new revision and keeps what it replaced for redo. A revision
 * this view didn't make empties both stacks, so undo never reverts other work.
 */
import { useEffect, useRef, useState } from "react";

import type { FreePose, SystemDocument, SystemRecord } from "../api";
import { type HarnessSnapshot, restoreOp, snapshotOf } from "../harness/history";

type Op = Record<string, unknown>;

/** What an edit touched, as it was. */
export interface SceneSnapshot {
  root: string | null;
  poses: { id: string; pose: FreePose | null }[];
  harnesses: HarnessSnapshot[];
}

const LIMIT = 100;

type Doc = SystemDocument & { layout3d?: Record<string, FreePose>; rootOccurrence?: string };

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
  const doc = document as Doc;
  const harnesses: HarnessSnapshot[] = [];
  for (const id of targets.harnesses) {
    const snap = snapshotOf(document, id);
    if (!snap) return null;
    harnesses.push(snap);
  }
  if (!targets.poses.length && !harnesses.length) return null;
  return {
    root: doc.rootOccurrence ?? null,
    poses: targets.poses.map((id) => ({ id, pose: doc.layout3d?.[id] ?? null })),
    harnesses,
  };
}

/** The ops that put `snapshot` back over `document`. */
export function restoreSceneOps(document: SystemDocument, snapshot: SceneSnapshot): Op[] {
  const doc = document as Doc;
  const ops: Op[] = [];
  for (const { id, pose } of snapshot.poses) {
    if (pose) ops.push({ op: "set-pose", id, pose });
    else if (doc.layout3d?.[id]) ops.push({ op: "clear-pose", id });
  }
  if ((doc.rootOccurrence ?? null) !== snapshot.root) ops.push({ op: "set-root", id: snapshot.root });
  for (const h of snapshot.harnesses) ops.push(restoreOp(h));
  return ops;
}

const targetsOfSnapshot = (s: SceneSnapshot) => ({ poses: s.poses.map((p) => p.id), harnesses: s.harnesses.map((h) => h.harness.id) });

export interface SceneHistory {
  apply: (ops: Op[]) => Promise<boolean>;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export function useSceneHistory(record: SystemRecord | undefined, onApply: (ops: Op[]) => Promise<boolean>): SceneHistory {
  const [stacks, setStacks] = useState<{ undo: SceneSnapshot[]; redo: SceneSnapshot[] }>({ undo: [], redo: [] });
  const mine = useRef(new Set<number>());
  const revision = record?.revision ?? 0;
  const seen = useRef(revision);
  const busy = useRef(false);

  useEffect(() => {
    if (revision === seen.current) return;
    seen.current = revision;
    if (mine.current.delete(revision)) return;
    setStacks((s) => (s.undo.length || s.redo.length ? { undo: [], redo: [] } : s));
  }, [revision]);

  const run = async (ops: Op[], push: (s: typeof stacks) => typeof stacks): Promise<boolean> => {
    if (busy.current || !ops.length) return false;
    busy.current = true;
    mine.current.add(revision + 1);
    try {
      const done = await onApply(ops);
      if (done) setStacks(push);
      return done;
    } finally {
      busy.current = false;
    }
  };

  const apply = (ops: Op[]) => {
    const before = record ? snapshotScene(record.document, targetsOf(ops)) : null;
    if (!before) return onApply(ops);
    return run(ops, (s) => ({ undo: [...s.undo, before].slice(-LIMIT), redo: [] }));
  };
  const step = (from: "undo" | "redo") => {
    const target = stacks[from].at(-1);
    const now = target && record ? snapshotScene(record.document, targetsOfSnapshot(target)) : null;
    if (!target || !now || !record) return;
    const to = from === "undo" ? "redo" : "undo";
    void run(restoreSceneOps(record.document, target), (s) => ({ ...s, [from]: s[from].slice(0, -1), [to]: [...s[to], now] }) as typeof s);
  };
  return {
    apply, undo: () => step("undo"), redo: () => step("redo"),
    canUndo: stacks.undo.length > 0, canRedo: stacks.redo.length > 0,
  };
}
