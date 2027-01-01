import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { ApiHttpError } from "@/lib/api";
import { useServerState } from "@/lib/server-state";

import {
  readChanges, readSystem, readTrace, readView, type Bundle, type Cable, type ViewPatch, type DocumentConnection, type DocumentHarness, type HarnessEnd, type HarnessNode, type SystemDocument, type SystemTrace,
  type SystemView, type ViewBundle, type ViewCable, type ViewConnection, type ViewEnd, type ViewHarness, type ViewNode, type ViewWire, type Wire,
} from "./api";
import { routes } from "./harness/layout-model";
import { withTrace, type TraceRequest } from "./trace";
import { workingCopy } from "./working-copy";

/** A connection's pins joined as the document has them, which the engine may not have answered for yet: the next join
 *  is added to these, so one read from an older view would undo the last. */
function joinedAs(derived: ViewConnection, { kind, mapping }: Pick<DocumentConnection, "kind" | "mapping">): Partial<ViewConnection> {
  if (!mapping && derived.basis === "wires") return {};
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
    proposed: (derived.proposed ?? []).filter((p) => !taken.a.has(p.a.number) && !taken.b.has(p.b.number)),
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
  const harnessesByLink = new Map<string, string[]>();
  for (const h of document.harnesses ?? []) {
    for (const s of h.links) {
      let list = harnessesByLink.get(s.link);
      if (!list) harnessesByLink.set(s.link, (list = []));
      list.push(h.id);
    }
  }
  const viewHarnessesById = new Map((view?.harnesses ?? []).map((x) => [x.id, x]));
  return {
    etag: "", status: "pending", retryAfterSeconds: null, exports: [], findings: [], counts: {}, places: [], ...view,
    occurrences: (document.occurrences ?? []).map((o) => ({ connectors: [], status: "pending", ...occurrences.get(o.id), id: o.id, name: o.name, kind: o.kind, source: o.source })),
    connections: (document.connections ?? []).map((c) => {
      const derived = connections.get(c.id);
      return { status: "pending", basis: null, pair: null, pins: [], unpaired: [], proposed: [], stretches: [], wired: 0, ...derived, ...(derived ? joinedAs(derived, c) : {}), id: c.id, kind: c.kind, a: c.a, b: c.b,
        through: c.through, testOnly: c.testOnly, harnesses: harnessesByLink.get(c.id) ?? [] };
    }),
    harnesses: (document.harnesses ?? []).map((h) => fitHarness(viewHarnessesById.get(h.id), h, document)),
    patches: fitPatches(view?.patches, document),
    bom: view?.bom ?? [],
    suggestions: (view?.suggestions ?? []).filter((s) => !dismissed.has(s.key) && free(s.a) && free(s.b)),
    subportSuggestions: (view?.subportSuggestions ?? []).filter((s) => !dismissed.has(s.key) && placed.has(s.occ)),
  };
}

/** The patch connectors as the document has them, with the names the engine last gave their nets. */
function fitPatches(derived: ViewPatch[] | undefined, document: SystemDocument): ViewPatch[] {
  const derivedById = new Map((derived ?? []).map((x) => [x.id, x]));
  const endsByPatchSide = new Map<string, { h: DocumentHarness; end: HarnessEnd }[]>();
  const wiresByEndCavity = new Map<string, string[]>();
  for (const h of document.harnesses ?? []) {
    for (const end of h.ends ?? []) {
      if (end.patch && (end.half === "a" || end.half === "b")) {
        const key = `${end.patch}\u0000${end.half}`;
        let list = endsByPatchSide.get(key);
        if (!list) endsByPatchSide.set(key, (list = []));
        list.push({ h, end });
      }
    }
    for (const w of h.wires ?? []) {
      for (const e of [w.a, w.b]) {
        if (!e.cavity) continue;
        const key = `${h.id}\u0000${e.at}\u0000${e.cavity}`;
        let list = wiresByEndCavity.get(key);
        if (!list) wiresByEndCavity.set(key, (list = []));
        list.push(`${h.id}/${w.id}`);
      }
    }
  }
  return (document.patches ?? []).map((p) => {
    const known = new Map(derivedById.get(p.id)?.pins.map((x) => [JSON.stringify(x.on), x.net]));
    const a = endsByPatchSide.get(`${p.id}\u0000a`) ?? [];
    const b = endsByPatchSide.get(`${p.id}\u0000b`) ?? [];
    const wires = (side: { h: DocumentHarness; end: HarnessEnd }[], cavity: string) =>
      side.flatMap(({ h, end }) => wiresByEndCavity.get(`${h.id}\u0000${end.id}\u0000${cavity}`) ?? []);
    return {
      kind: "plug-socket", mounting: "loose", ...p, part: p.part ?? null, harnesses: [a.map(({ h }) => h.id), b.map(({ h }) => h.id)],
      pins: Array.from({ length: p.pinCount }, (_, i) => {
        const number = String(i + 1);
        const held = p.pins?.[number] ?? [];
        return { number, on: held, net: held.length ? known.get(JSON.stringify(held)) ?? null : null, a: wires(a, number), b: wires(b, number) };
      }),
    };
  });
}

/** `own` as the page shows it, with what the engine last said of its items. */
export function fitHarness(derived: ViewHarness | undefined, own: DocumentHarness, document: SystemDocument = {}): ViewHarness {
  const fit = <T extends { id: string }, V extends T>(items: T[] | undefined, known: V[] | undefined, blank: Omit<V, keyof T>): V[] => {
    const byId = new Map(known?.map((k) => [k.id, k]));
    // A stored field the author cleared is gone from the document but still in the older view.
    const extra = (k: V | undefined) => Object.fromEntries(Object.keys(blank).map((key) => [key, k?.[key as keyof V] ?? blank[key as keyof typeof blank]]));
    return (items ?? []).map((item) => ({ ...item, ...extra(byId.get(item.id)), designator: item.id.toUpperCase() }) as unknown as V);
  };
  const wires = fit<Wire, ViewWire>(own.wires, derived?.wires, {
    designator: "", signal: null, net: null, gauge: null, sizeMm2: null, cutFrom: null, diameterMm: null, cutMm: null, lengths: { bundlesMm: null, a: {}, b: {} }, lengthBasis: null, comesWith: undefined, route: [], assembly: 0,
  });
  const on = new Map<string, string[]>();
  const wiresByBundle = new Map<string, string[]>();
  const wiresByCable = new Map<string, string[]>();
  const route = routes(own.bundles ?? []);
  for (const w of wires) {
    w.route = route(w.a.at, w.b.at);
    for (const bId of w.route) {
      let list = wiresByBundle.get(bId);
      if (!list) wiresByBundle.set(bId, (list = []));
      list.push(w.id);
    }
    if (w.cable) {
      let list = wiresByCable.get(w.cable);
      if (!list) wiresByCable.set(w.cable, (list = []));
      list.push(w.id);
    }
    if (w.twist && w.twist !== w.cable) {
      let list = wiresByCable.get(w.twist);
      if (!list) wiresByCable.set(w.twist, (list = []));
      list.push(w.id);
    }
    for (const e of [w.a, w.b]) if (e.cavity) {
      const key = `${e.at}/${e.cavity}`;
      let list = on.get(key);
      if (!list) on.set(key, (list = []));
      list.push(w.id);
    }
  }
  const ends = fit<HarnessEnd, ViewEnd>(own.ends, derived?.ends, { designator: "", name: null, at: null, assembly: 0, pins: [], proposedParts: [], proposedContacts: [], proposedBackshell: null, proposedSets: undefined, housingIn: undefined, comesWith: undefined, pinout: undefined, wireLengths: {} });
  const wired = (e: { at: string; cavity?: string }) => on.has(`${e.at}/${e.cavity}`);
  const patches = new Map(document.patches?.map((p) => [p.id, p]));
  // A half's pins follow the patch connector, which may have grown since.
  const pinsOf = (e: ViewEnd) => {
    const patch = e.patch ? patches.get(e.patch) : undefined;
    if (!patch) return e.pins;
    const known = new Map(e.pins.map((p) => [p.number, p]));
    return Array.from({ length: patch.pinCount }, (_, i) => known.get(String(i + 1))
      ?? { number: String(i + 1), name: null, net: null, reserved: false, wires: [], contact: null, seal: null, plug: null });
  };
  return {
    proposed: [], bom: [], ...derived, id: own.id, name: own.name, partNumber: own.partNumber, partRevision: own.partRevision, notes: own.notes, pictures: own.pictures, links: own.links, defaults: own.defaults ?? {},
    ends: ends.map((e) => ({ ...e, name: patches.get(e.patch ?? "")?.name ?? e.name, pins: pinsOf(e).map((p) => ({ ...p, wires: on.get(`${e.id}/${p.number}`) ?? [] })) })),
    nodes: fit<HarnessNode, ViewNode>(own.nodes, derived?.nodes, { designator: "", assembly: 0 }),
    bundles: fit<Bundle, ViewBundle>(own.bundles, derived?.bundles, { designator: "", wires: [], diameterMm: null, minBendMm: null, run: null })
      .map((b) => ({ ...b, wires: wiresByBundle.get(b.id) ?? [] })),
    wires,
    cables: fit<Cable, ViewCable>(own.cables, derived?.cables, { designator: "", wires: [], cutMm: null, pinout: undefined })
      .map((c) => ({ ...c, wires: wiresByCable.get(c.id) ?? [] })),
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
  // The net shown before stays only while this same net is read again, never under another's name.
  const [of, setOf] = useState<{ data: SystemTrace; query: string } | null>(null);
  if (query && read.data && !read.placeholder && (of?.data !== read.data || of.query !== query)) setOf({ data: read.data, query });
  const stale = read.placeholder && of?.query !== query;
  return query ? { trace: read.error || stale ? undefined : read.data, error: read.error?.message ?? null } : { trace: undefined, error: null };
}

/** A system open for editing: its working copy, what the engine derives from it, and the updates waiting. */
export function useSystem(id: string) {
  const copy = useMemo(() => workingCopy(id), [id]);
  const state = useSyncExternalStore(copy.subscribe, copy.snapshot);
  const read = useServerState(["systems", "one", id], (signal) => readSystem(id, signal), { pollMs: POLL_MS, whileVisible: true });
  useEffect(() => { if (read.data) copy.load(read.data); }, [copy, read.data]);

  const { record, contentEtag } = state;
  const etag = contentEtag ?? record?.etag ?? null;
  const derived = useServerState(etag ? ["systems", "view", id, etag] : null, (signal) => readView(id, signal), {
    keepPrevious: true, retainMs: 60_000,
  });
  useRetry(derived.data, derived.refresh);
  const changes = useServerState(etag ? ["systems", "changes", id, etag] : null, (signal) => readChanges(id, signal), {
    keepPrevious: true, pollMs: 60_000, whileVisible: true,
  });

  const view = useMemo(() => (record ? fitView(derived.data, record.document) : undefined), [derived.data, record]);
  // Deleted, or no longer this person's to see.
  const gone = read.error instanceof ApiHttpError && [403, 404].includes(read.error.status);
  return {
    copy, ...state, record: gone ? null : record, view,
    error: record && !gone ? derived.error : read.error,
    /** The last read failed: what is shown may be behind. */
    behind: Boolean(record && read.error && !gone),
    readAgain: read.refresh,
    changes: changes.data?.changes ?? [],
    /** Asks the engine again, after it could not say. */
    reread: derived.refresh,
  };
}
