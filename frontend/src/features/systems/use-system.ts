import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

import { useServerState } from "@/lib/server-state";

import { readChanges, readSystem, readView, type SystemDocument, type SystemView } from "./api";
import { hasUnsaved, workingCopy } from "./working-copy";

/** The engine's view fitted to a document it may be behind: new items are `pending`, removed ones are gone. */
export function fitView(view: SystemView | undefined, document: SystemDocument): SystemView {
  const occurrences = new Map(view?.occurrences.map((o) => [o.id, o]));
  const connections = new Map(view?.connections.map((c) => [c.id, c]));
  const placed = new Set((document.occurrences ?? []).map((o) => o.id));
  const dismissed = new Set([...(document.dismissedSuggestions ?? []), ...(document.dismissedSubportSuggestions ?? [])]);
  const busy = new Set((document.connections ?? []).flatMap((c) => [c.a, c.b].map((e) => `${e.occ}/${e.conn}`)));
  const free = (e: { occ: string; conn: string }) => placed.has(e.occ) && !busy.has(`${e.occ}/${e.conn}`);
  return {
    etag: "", status: "pending", retryAfterSeconds: null, exports: [], findings: [], counts: {}, ...view,
    occurrences: (document.occurrences ?? []).map((o) => ({ connectors: [], status: "pending", ...occurrences.get(o.id), ...o })),
    connections: (document.connections ?? []).map((c) => {
      const derived = connections.get(c.id);
      return { status: "pending", basis: null, pair: null, pins: [], unpaired: [], proposed: [], ...derived, id: c.id, kind: c.kind, a: c.a, b: c.b };
    }),
    suggestions: (view?.suggestions ?? []).filter((s) => !dismissed.has(s.key) && free(s.a) && free(s.b)),
    subportSuggestions: (view?.subportSuggestions ?? []).filter((s) => !dismissed.has(s.key) && placed.has(s.occ)),
  };
}

const POLL_MS = 10_000;

/** A system open for editing: its working copy, what the engine derives from it, and the updates waiting. */
export function useSystem(id: string) {
  const copy = useMemo(() => workingCopy(id), [id]);
  const state = useSyncExternalStore(copy.subscribe, copy.snapshot);
  const read = useServerState(["systems", "one", id], (signal) => readSystem(id, signal), { pollMs: POLL_MS, whileVisible: true });
  useEffect(() => { if (read.data) copy.load(read.data); }, [copy, read.data]);

  const { record } = state;
  const etag = record?.etag ?? null;
  const derived = useServerState(etag ? ["systems", "view", id, etag] : null, (signal) => readView(id, signal), {
    keepPrevious: true, retainMs: 60_000,
  });
  const { refresh } = derived;
  const wait = derived.data?.status === "pending" ? derived.data.retryAfterSeconds ?? 5 : null;
  useEffect(() => {
    if (wait === null) return;
    const timer = setInterval(() => void refresh(), wait * 1000);
    return () => clearInterval(timer);
  }, [wait, refresh]);
  const changes = useServerState(etag ? ["systems", "changes", id, etag] : null, (signal) => readChanges(id, signal), {
    keepPrevious: true, pollMs: 60_000, whileVisible: true,
  });

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (hasUnsaved()) event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const view = useMemo(() => (record ? fitView(derived.data, record.document) : undefined), [derived.data, record]);
  return {
    copy, ...state, view,
    error: record ? derived.error : read.error,
    changes: changes.data?.changes ?? [],
    reload: useCallback(() => read.refresh(), [read]),
  };
}
