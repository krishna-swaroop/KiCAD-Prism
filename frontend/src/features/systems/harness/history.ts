/**
 * The harness designer's undo and redo (F23). Before each edit the harness and its layout are
 * kept as a snapshot; undo puts the snapshot back with `restore-harness` (a new revision) and
 * keeps the state it replaced for redo. A revision this designer didn't make (another user, or
 * an edit elsewhere on the page) empties both stacks, so undo never reverts someone else's work.
 */
import { useEffect, useRef, useState } from "react";

import type { DocumentHarness, SystemDocument, SystemRecord } from "../api";

type Op = Record<string, unknown>;

export interface HarnessSnapshot {
  harness: DocumentHarness;
  layout: Record<string, unknown>;
  layout3d: Record<string, unknown>;
}

const LIMIT = 100;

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
    layout3d: under((document as { layout3d?: Record<string, unknown> }).layout3d, prefix),
  };
}

export function restoreOp(snapshot: HarnessSnapshot): Op {
  return { op: "restore-harness", harness: snapshot.harness.id, snapshot: snapshot.harness, layout: snapshot.layout, layout3d: snapshot.layout3d };
}

interface Stacks {
  harness: string;
  undo: HarnessSnapshot[];
  redo: HarnessSnapshot[];
}

export interface HarnessHistory {
  apply: (ops: Op[]) => Promise<boolean>;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export function useHarnessHistory(record: SystemRecord | undefined, harness: string | null,
  onApply: (ops: Op[]) => Promise<boolean>): HarnessHistory {
  const [stacks, setStacks] = useState<Stacks>({ harness: harness ?? "", undo: [], redo: [] });
  // Revisions this designer is making; any other new revision clears the stacks.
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

  const current = stacks.harness === harness ? stacks : { harness: harness ?? "", undo: [], redo: [] };

  /** Apply `ops`, then record `push` once they were stored (the revision they make is ours). */
  const run = async (ops: Op[], push: (s: Stacks) => Stacks): Promise<boolean> => {
    if (busy.current) return false;
    busy.current = true;
    mine.current.add(revision + 1);
    try {
      const done = await onApply(ops);
      if (done) setStacks((s) => push(s.harness === harness ? s : { harness: harness ?? "", undo: [], redo: [] }));
      return done;
    } finally {
      busy.current = false;
    }
  };

  const apply = (ops: Op[]) => {
    const before = harness && record ? snapshotOf(record.document, harness) : null;
    if (!before) return onApply(ops);
    return run(ops, (s) => ({ ...s, undo: [...s.undo, before].slice(-LIMIT), redo: [] }));
  };
  const undo = () => {
    const target = current.undo.at(-1);
    const now = harness && record ? snapshotOf(record.document, harness) : null;
    if (!target || !now) return;
    void run([restoreOp(target)], (s) => ({ ...s, undo: s.undo.slice(0, -1), redo: [...s.redo, now] }));
  };
  const redo = () => {
    const target = current.redo.at(-1);
    const now = harness && record ? snapshotOf(record.document, harness) : null;
    if (!target || !now) return;
    void run([restoreOp(target)], (s) => ({ ...s, redo: s.redo.slice(0, -1), undo: [...s.undo, now] }));
  };
  return { apply, undo, redo, canUndo: current.undo.length > 0, canRedo: current.redo.length > 0 };
}
