/**
 * Undo and redo for the System Sheet: snapshots touched layout entries,
 * connections, sub-ports, exports, and harnesses before each edit, delegating
 * revision-tracked stacks to `useRevisionHistory`.
 */
import type {
  Apply, DocumentExport, DocumentSubport, ItemLayout, Op, SystemDocument, SystemRecord,
} from "../api";
import { type HarnessSnapshot, restoreOp, snapshotOf } from "../harness/history";
import { type RevisionHistory, useRevisionHistory } from "../use-revision-history";

type DocConnection = NonNullable<SystemDocument["connections"]>[number];

export interface SheetSnapshot {
  layout: { id: string; value: ItemLayout | null }[];
  connections: { id: string; value: DocConnection | null }[];
  subports: { id: string; value: DocumentSubport | null }[];
  exports: { id: string; value: DocumentExport | null }[];
  harnesses: HarnessSnapshot[];
}

interface Targets {
  layout: string[];
  connections: string[];
  subports: string[];
  exports: string[];
  harnesses: string[];
}

function sheetTargets(ops: Op[]): Targets | null {
  const layout = new Set<string>();
  const connections = new Set<string>();
  const subports = new Set<string>();
  const exports = new Set<string>();
  const harnesses = new Set<string>();
  for (const op of ops) {
    const kind = op.op;
    if (kind === "set-layout" && op.items && typeof op.items === "object") {
      for (const k of Object.keys(op.items as Record<string, unknown>)) layout.add(k);
    } else if ((kind === "connect" || kind === "disconnect") && typeof op.id === "string") {
      connections.add(op.id);
    } else if ((kind === "add-subport" || kind === "delete-subport" || kind === "set-subport-pins") && typeof op.id === "string") {
      subports.add(op.id);
    } else if ((kind === "export" || kind === "unexport") && typeof op.id === "string") {
      exports.add(op.id);
    } else if (
      typeof op.harness === "string"
      && (kind === "add-harness-end" || kind === "bind-harness-end" || kind === "unbind-harness-end" || kind === "remove-harness-end")
    ) {
      harnesses.add(op.harness);
    } else {
      return null;
    }
  }
  if (!layout.size && !connections.size && !subports.size && !exports.size && !harnesses.size) return null;
  return {
    layout: [...layout],
    connections: [...connections],
    subports: [...subports],
    exports: [...exports],
    harnesses: [...harnesses],
  };
}

function snapshotSheet(document: SystemDocument, targets: Targets | null): SheetSnapshot | null {
  if (!targets) return null;
  const harnesses: HarnessSnapshot[] = [];
  for (const hid of targets.harnesses) {
    const snap = snapshotOf(document, hid);
    if (!snap) return null;
    harnesses.push(snap);
  }
  return {
    layout: targets.layout.map((id) => ({ id, value: document.layout?.[id] ? structuredClone(document.layout[id]) : null })),
    connections: targets.connections.map((id) => {
      const found = (document.connections ?? []).find((c) => c.id === id);
      return { id, value: found ? structuredClone(found) : null };
    }),
    subports: targets.subports.map((id) => {
      const found = (document.subports ?? []).find((s) => s.id === id);
      return { id, value: found ? structuredClone(found) : null };
    }),
    exports: targets.exports.map((id) => {
      const found = (document.exports ?? []).find((x) => x.id === id);
      return { id, value: found ? structuredClone(found) : null };
    }),
    harnesses,
  };
}

function targetsOfSnapshot(snap: SheetSnapshot): Targets {
  return {
    layout: snap.layout.map((x) => x.id),
    connections: snap.connections.map((x) => x.id),
    subports: snap.subports.map((x) => x.id),
    exports: snap.exports.map((x) => x.id),
    harnesses: snap.harnesses.map((h) => h.harness.id),
  };
}

function restoreSheetOps(document: SystemDocument, snap: SheetSnapshot): Op[] {
  const ops: Op[] = [];
  if (snap.layout.length) {
    ops.push({
      op: "set-layout",
      items: Object.fromEntries(snap.layout.map(({ id, value }) => [id, value])),
    });
  }
  for (const { id, value } of snap.connections) {
    const exists = (document.connections ?? []).some((c) => c.id === id);
    if (value && !exists) ops.push({ op: "connect", id: value.id, kind: value.kind, a: value.a, b: value.b });
    else if (!value && exists) ops.push({ op: "disconnect", id });
  }
  for (const { id, value } of snap.subports) {
    const current = (document.subports ?? []).find((s) => s.id === id);
    if (value && !current) {
      ops.push({ op: "add-subport", id: value.id, occ: value.occ, conn: value.conn, name: value.name, pins: value.pins });
    } else if (value && current) {
      ops.push({ op: "set-subport-pins", id: value.id, pins: value.pins });
    } else if (!value && current) {
      ops.push({ op: "delete-subport", id });
    }
  }
  for (const { id, value } of snap.exports) {
    const exists = (document.exports ?? []).some((x) => x.id === id);
    if (value && !exists) ops.push({ op: "export", id: value.id, name: value.name, end: value.end });
    else if (!value && exists) ops.push({ op: "unexport", id });
  }
  for (const h of snap.harnesses) ops.push(restoreOp(h));
  return ops;
}

export type SheetHistory = RevisionHistory;

export function useSheetHistory(record: SystemRecord | undefined, onApply: Apply): SheetHistory {
  return useRevisionHistory<SheetSnapshot>({
    record,
    scope: record?.id ?? "",
    onApply,
    snapshotForOps: (rec, ops) => snapshotSheet(rec.document, sheetTargets(ops)),
    snapshotForTarget: (rec, target) => snapshotSheet(rec.document, targetsOfSnapshot(target)),
    restoreOps: (rec, target) => restoreSheetOps(rec.document, target),
  });
}
