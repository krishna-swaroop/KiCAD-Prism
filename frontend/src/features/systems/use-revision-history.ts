import { useEffect, useRef, useState } from "react";

import type { Apply, Op, SystemRecord } from "./api";

const LIMIT = 100;

export interface RevisionHistory {
  apply: Apply;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

interface Stacks<T> {
  scope: string;
  undo: T[];
  redo: T[];
}

/**
 * Shared revision-tracked undo/redo for System Builder views (Harness Designer
 * and System 3D). Each edit snapshots the touched slice before committing; any
 * revision bump from outside this view clears both stacks so undo never reverts
 * someone else's edit.
 */
export function useRevisionHistory<TSnapshot>({
  record,
  scope = "",
  onApply,
  snapshotForOps,
  snapshotForTarget,
  restoreOps,
}: {
  record: SystemRecord | undefined;
  scope?: string;
  onApply: Apply;
  snapshotForOps: (record: SystemRecord, ops: Op[]) => TSnapshot | null;
  snapshotForTarget: (record: SystemRecord, target: TSnapshot) => TSnapshot | null;
  restoreOps: (record: SystemRecord, target: TSnapshot) => Op[];
}): RevisionHistory {
  const [stacks, setStacks] = useState<Stacks<TSnapshot>>({ scope, undo: [], redo: [] });
  const mine = useRef(new Set<number>());
  const revision = record?.revision ?? 0;
  const seen = useRef(revision);
  const busy = useRef(false);

  useEffect(() => {
    if (revision === seen.current) return;
    seen.current = revision;
    if (mine.current.delete(revision)) return;
    setStacks((s) => (s.undo.length || s.redo.length ? { ...s, undo: [], redo: [] } : s));
  }, [revision]);

  const current = stacks.scope === scope ? stacks : { scope, undo: [], redo: [] };

  const run = async (ops: Op[], push: (s: Stacks<TSnapshot>) => Stacks<TSnapshot>): Promise<boolean> => {
    if (busy.current || !ops.length) return false;
    busy.current = true;
    const expectedRevision = revision + 1;
    mine.current.add(expectedRevision);
    let done = false;
    try {
      done = await onApply(ops);
      if (done) setStacks((s) => push(s.scope === scope ? s : { scope, undo: [], redo: [] }));
      return done;
    } finally {
      if (!done) mine.current.delete(expectedRevision);
      busy.current = false;
    }
  };

  const apply: Apply = (ops) => {
    const before = record ? snapshotForOps(record, ops) : null;
    if (!before) return onApply(ops);
    return run(ops, (s) => ({ ...s, undo: [...s.undo, before].slice(-LIMIT), redo: [] }));
  };

  const step = (from: "undo" | "redo") => {
    const target = current[from].at(-1);
    const now = target && record ? snapshotForTarget(record, target) : null;
    if (!target || !now || !record) return;
    const to = from === "undo" ? "redo" : "undo";
    void run(restoreOps(record, target), (s) => ({
      ...s,
      [from]: s[from].slice(0, -1),
      [to]: [...s[to], now],
    }));
  };

  return {
    apply,
    undo: () => step("undo"),
    redo: () => step("redo"),
    canUndo: current.undo.length > 0,
    canRedo: current.redo.length > 0,
  };
}
