import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

import { useServerState } from "@/lib/server-state";

import {
  readChanges, readSystem, readTrace, readView, type Bundle, type Cable, type DocumentConnection, type DocumentHarness, type HarnessEnd, type HarnessNode, type SystemDocument,
  type SystemView, type ViewBundle, type ViewCable, type ViewConnection, type ViewEnd, type ViewHarness, type ViewNode, type ViewWire, type Wire,
} from "./api";
import { routes } from "./harness/layout-model";
import { withTrace, type TraceRequest } from "./trace";
import { hasUnsaved, workingCopy } from "./working-copy";

/** A connection's pins joined as the document has them, which the engine may not have answered for yet: the next join
 *  is added to these, so one read from an older view would undo the last. */
function joinedAs(derived: ViewConnection, { kind, mapping }: Pick<DocumentConnection, "kind" | "mapping">): Partial<ViewConnection> {
  const side = (s: "a" | "b") => new Map([...derived.pins.map((p) => p[s]), ...derived.unpaired.filter((u) => u.side === s).map((u) => u.pin)].map((p) => [p.number, p]));
  const [a, b] = [side("a"), side("b")];
  const byNumber = mapping?.kind === "by-number" && derived.pins.length === 0;
  const pairs = mapping?.kind === "pin-map" ? Object.entries(mapping.pinMap)
    : byNumber ? [...a.keys()].map((n) => [n, n])
      : !mapping && kind === "link" ? [] : null;
  if (!pairs) return {};
  const wanted = pairs.filter(([x, y]) => a.has(x) && b.has(y));
  const known = new Map(derived.pins.map((p) => [`${p.a.number}/${p.b.number}`, p]));
  if (wanted.length === known.size && wanted.every(([x, y]) => known.has(`${x}/${y}`))) return {};
  const taken = { a: new Set(wanted.map(([x]) => x)), b: new Set(wanted.map(([, y]) => y)) };
  return {
    pins: wanted.map(([x, y]) => known.get(`${x}/${y}`) ?? { a: a.get(x)!, b: b.get(y)!, net: "" }),
    unpaired: (["a", "b"] as const).flatMap((s) => [...(s === "a" ? a : b).values()].filter((p) => !taken[s].has(p.number)).map((pin) => ({ side: s, pin }))),
    proposed: derived.proposed.filter((p) => !taken.a.has(p.a.number) && !taken.b.has(p.b.number)),
  };
}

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
      return { status: "pending", basis: null, pair: null, pins: [], unpaired: [], proposed: [], ...derived, ...(derived ? joinedAs(derived, c) : {}), id: c.id, kind: c.kind, a: c.a, b: c.b,
        harness: document.harnesses?.find((h) => h.links.includes(c.id))?.id ?? null };
    }),
    harnesses: (document.harnesses ?? []).map((h) => fitHarness(view?.harnesses?.find((x) => x.id === h.id), h)),
    suggestions: (view?.suggestions ?? []).filter((s) => !dismissed.has(s.key) && free(s.a) && free(s.b)),
    subportSuggestions: (view?.subportSuggestions ?? []).filter((s) => !dismissed.has(s.key) && placed.has(s.occ)),
  };
}

/** `own` as the page shows it, with what the engine last said of its items. */
export function fitHarness(derived: ViewHarness | undefined, own: DocumentHarness): ViewHarness {
  const fit = <T extends { id: string }, V extends T>(items: T[] | undefined, known: V[] | undefined, blank: Omit<V, keyof T>): V[] => {
    const byId = new Map(known?.map((k) => [k.id, k]));
    // A stored field the author cleared is gone from the document but still in the older view.
    const extra = (k: V | undefined) => Object.fromEntries(Object.keys(blank).map((key) => [key, k?.[key as keyof V] ?? blank[key as keyof typeof blank]]));
    return (items ?? []).map((item) => ({ ...item, ...extra(byId.get(item.id)), designator: item.id.toUpperCase() }) as unknown as V);
  };
  const wires = fit<Wire, ViewWire>(own.wires, derived?.wires, {
    designator: "", signal: null, net: null, gauge: null, cutFrom: null, diameterMm: null, cutMm: null, lengthBasis: null, route: [], assembly: 0,
  });
  const on = new Map<string, string[]>();
  const route = routes(own.bundles ?? []);
  for (const w of wires) {
    w.route = route(w.a.at, w.b.at);
    for (const e of [w.a, w.b]) if (e.cavity) on.set(`${e.at}/${e.cavity}`, [...(on.get(`${e.at}/${e.cavity}`) ?? []), w.id]);
  }
  const ends = fit<HarnessEnd, ViewEnd>(own.ends, derived?.ends, { designator: "", name: null, assembly: 0, pins: [], proposedParts: [] });
  const wired = (e: { at: string; cavity?: string }) => on.has(`${e.at}/${e.cavity}`);
  return {
    proposed: [], bom: [], assemblies: [], ...derived, id: own.id, name: own.name, links: own.links, defaults: own.defaults ?? {},
    ends: ends.map((e) => ({ ...e, pins: e.pins.map((p) => ({ ...p, wires: on.get(`${e.id}/${p.number}`) ?? [] })) })),
    nodes: fit<HarnessNode, ViewNode>(own.nodes, derived?.nodes, { designator: "", assembly: 0 }),
    bundles: fit<Bundle, ViewBundle>(own.bundles, derived?.bundles, { designator: "", wires: [], diameterMm: null, minBendMm: null })
      .map((b) => ({ ...b, wires: wires.filter((w) => w.route.includes(b.id)).map((w) => w.id) })),
    wires,
    cables: fit<Cable, ViewCable>(own.cables, derived?.cables, { designator: "", wires: [], cutMm: null })
      .map((c) => ({ ...c, wires: wires.filter((w) => w.cable === c.id || w.twist === c.id).map((w) => w.id) })),
    ...(derived ? { proposed: derived.proposed.filter((p) => !wired(p.a) && !wired(p.b)) } : {}),
  };
}

const POLL_MS = 10_000;

/** Ask again while a board is still being read. */
export function useRetry(answer: { status: string; retryAfterSeconds: number | null } | undefined, refresh: () => Promise<void>) {
  const wait = answer?.status === "pending" ? answer.retryAfterSeconds ?? 5 : null;
  useEffect(() => {
    if (wait === null) return;
    const timer = setInterval(() => void refresh(), wait * 1000);
    return () => clearInterval(timer);
  }, [wait, refresh]);
}

/** The trace the page shows, followed again whenever the system is saved. */
export function useTrace(id: string, etag: string | null, request: TraceRequest | null) {
  const query = request ? withTrace(new URLSearchParams(), request).toString() : null;
  const read = useServerState(etag && query ? ["systems", "trace", id, etag, query] : null, (signal) => readTrace(id, query!, signal), {
    keepPrevious: true,
  });
  useRetry(read.data, read.refresh);
  return query ? { trace: read.error ? undefined : read.data, error: read.error?.message ?? null } : { trace: undefined, error: null };
}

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
  useRetry(derived.data, derived.refresh);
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
