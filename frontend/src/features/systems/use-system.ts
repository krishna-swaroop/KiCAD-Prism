import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { ApiHttpError } from "@/lib/api";
import { useServerState } from "@/lib/server-state";

import {
  readChanges, readSystem, readTrace, readView, type Bundle, type Cable, type DocumentConnection, type DocumentHarness, type DocumentPatch, type HarnessEnd, type HarnessNode, type SystemChange, type SystemDocument, type SystemTrace,
  type SystemView, type ViewBundle, type ViewCable, type ViewConnection, type ViewEnd, type ViewHarness, type ViewNode, type ViewOccurrence, type ViewPatch, type ViewWire, type Wire,
} from "./api";
import { routes } from "./harness/layout-model";
import { withTrace, type TraceRequest } from "./trace";
import { same, workingCopy } from "./working-copy";

type DocumentOccurrence = NonNullable<SystemDocument["occurrences"]>[number];
type ViewSuggestion = SystemView["suggestions"][number];
type ViewSubportSuggestion = SystemView["subportSuggestions"][number];

function sameStrings(a: readonly string[], b: readonly string[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
  return true;
}

function sameItems<T>(a: readonly T[], b: readonly T[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
  return true;
}

/** A connection's pins joined as the document has them, which the engine may not have answered for yet: the next join
 *  is added to these, so one read from an older view would undo the last. */
function joinedAs(derived: ViewConnection, { kind, mapping }: Pick<DocumentConnection, "kind" | "mapping">): Partial<ViewConnection> {
  if (!mapping && derived.basis === "wires") return {};
  if (!mapping && kind !== "link") return {};
  if (!mapping && kind === "link" && derived.pins.length === 0) return {};
  if (mapping?.kind === "by-number" && derived.pins.length > 0) return {};
  if (mapping?.kind === "pin-map") {
    const map = mapping.pinMap;
    const keys = Object.keys(map);
    const derivedPins = derived.pins;
    if (keys.length === derivedPins.length) {
      let synced = true;
      const seenA = keys.length > 1 ? new Set<string>() : null;
      for (let i = 0; i < derivedPins.length; i += 1) {
        const p = derivedPins[i];
        const numA = p.a.number;
        if (map[numA] !== p.b.number || (seenA && seenA.has(numA))) { synced = false; break; }
        seenA?.add(numA);
      }
      if (synced) return {};
    }
  }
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

const NO_VIEW = {} as SystemView;
const EMPTY_STRINGS: string[] = [];
const EMPTY_PATCHES: ViewPatch[] = [];
const EMPTY_SUGGESTIONS: ViewSuggestion[] = [];
const EMPTY_SUBPORT_SUGGESTIONS: ViewSubportSuggestion[] = [];
const EMPTY_BUNDLES: Bundle[] = [];

/** Per-item fit caches keyed by document object identity; stale when either the document item, its derived view item, or a listed dependency changes. */
const occurrenceCache = new WeakMap<DocumentOccurrence, { derived: ViewOccurrence | undefined; result: ViewOccurrence }>();
const connectionCache = new WeakMap<DocumentConnection, { derived: ViewConnection | undefined; harnesses: string[]; result: ViewConnection }>();
const harnessCache = new WeakMap<DocumentHarness, { derived: ViewHarness | undefined; patchRefs: (DocumentPatch | undefined)[]; result: ViewHarness }>();
const wireCache = new WeakMap<Wire, { derived: ViewWire | undefined; route: string[]; result: ViewWire }>();
const nodeCache = new WeakMap<HarnessNode, { derived: ViewNode | undefined; result: ViewNode }>();
const bundleCache = new WeakMap<Bundle, { derived: ViewBundle | undefined; wires: string[]; result: ViewBundle }>();
const cableCache = new WeakMap<Cable, { derived: ViewCable | undefined; wires: string[]; result: ViewCable }>();
const endCache = new WeakMap<HarnessEnd, { derived: ViewEnd | undefined; patch: DocumentPatch | undefined; pinWires: string[][]; result: ViewEnd }>();
const routesCache = new WeakMap<Bundle[], (a: string, b: string) => string[]>();

interface FitViewEntry {
  occs: SystemDocument["occurrences"];
  conns: SystemDocument["connections"];
  harnesses: SystemDocument["harnesses"];
  patches: SystemDocument["patches"];
  dSug: SystemDocument["dismissedSuggestions"];
  dSub: SystemDocument["dismissedSubportSuggestions"];
  harnessesByLink: Map<string, string[]>;
  result: SystemView;
}
/** Last fitted view per engine view; stale when any of the 6 document arrays fitView reads changes reference. */
const viewCache = new WeakMap<SystemView, FitViewEntry>();

/** The engine's view fitted to a document it may be behind: new items are `pending`, removed ones are gone. */
export function fitView(view: SystemView | undefined, document: SystemDocument): SystemView {
  const viewKey = view ?? NO_VIEW;
  const prev = viewCache.get(viewKey);
  if (
    prev
    && document.occurrences === prev.occs
    && document.connections === prev.conns
    && document.harnesses === prev.harnesses
    && document.patches === prev.patches
    && document.dismissedSuggestions === prev.dSug
    && document.dismissedSubportSuggestions === prev.dSub
  ) {
    return prev.result;
  }

  let harnessesByLink: Map<string, string[]>;
  if (prev && document.harnesses === prev.harnesses) {
    harnessesByLink = prev.harnessesByLink;
  } else {
    harnessesByLink = new Map<string, string[]>();
    for (const h of document.harnesses ?? []) {
      for (const s of h.links) {
        let list = harnessesByLink.get(s.link);
        if (!list) harnessesByLink.set(s.link, (list = []));
        list.push(h.id);
      }
    }
  }

  let fittedOccurrences: ViewOccurrence[];
  if (prev && document.occurrences === prev.occs) {
    fittedOccurrences = prev.result.occurrences;
  } else {
    const occById = new Map(view?.occurrences.map((o) => [o.id, o]));
    fittedOccurrences = (document.occurrences ?? []).map((o) => {
      const derived = occById.get(o.id);
      const cached = occurrenceCache.get(o);
      if (cached && cached.derived === derived) return cached.result;
      const result: ViewOccurrence = { connectors: [], status: "pending", ...derived, id: o.id, name: o.name, kind: o.kind, source: o.source };
      occurrenceCache.set(o, { derived, result });
      return result;
    });
    if (prev && sameItems(fittedOccurrences, prev.result.occurrences)) fittedOccurrences = prev.result.occurrences;
  }

  let fittedConnections: ViewConnection[];
  if (prev && document.connections === prev.conns && document.harnesses === prev.harnesses) {
    fittedConnections = prev.result.connections;
  } else {
    const connById = new Map(view?.connections.map((c) => [c.id, c]));
    fittedConnections = (document.connections ?? []).map((c) => {
      const derived = connById.get(c.id);
      const harnesses = harnessesByLink.get(c.id) ?? EMPTY_STRINGS;
      const cached = connectionCache.get(c);
      if (cached && cached.derived === derived && sameStrings(cached.harnesses, harnesses)) return cached.result;
      const result: ViewConnection = {
        status: "pending", basis: null, pair: null, pins: [], unpaired: [], proposed: [], stretches: [], wired: 0,
        ...derived, ...(derived ? joinedAs(derived, c) : {}),
        id: c.id, kind: c.kind, a: c.a, b: c.b, through: c.through, testOnly: c.testOnly,
        harnesses: harnesses === EMPTY_STRINGS ? [] : harnesses,
      };
      connectionCache.set(c, { derived, harnesses: result.harnesses, result });
      return result;
    });
    if (prev && sameItems(fittedConnections, prev.result.connections)) fittedConnections = prev.result.connections;
  }

  let fittedHarnesses: ViewHarness[];
  if (prev && document.harnesses === prev.harnesses && document.patches === prev.patches) {
    fittedHarnesses = prev.result.harnesses;
  } else {
    const viewHarnessesById = new Map((view?.harnesses ?? []).map((x) => [x.id, x]));
    fittedHarnesses = (document.harnesses ?? []).map((h) => fitHarness(viewHarnessesById.get(h.id), h, document));
    if (prev && sameItems(fittedHarnesses, prev.result.harnesses)) fittedHarnesses = prev.result.harnesses;
  }

  let fittedPatches: ViewPatch[];
  if (!document.patches?.length) {
    fittedPatches = EMPTY_PATCHES;
  } else if (prev && document.patches === prev.patches && document.harnesses === prev.harnesses) {
    fittedPatches = prev.result.patches;
  } else {
    fittedPatches = fitPatches(view?.patches, document, prev?.result.patches);
  }

  const hasSug = Boolean(view?.suggestions?.length);
  const hasSub = Boolean(view?.subportSuggestions?.length);
  let fittedSuggestions: ViewSuggestion[];
  let fittedSubportSuggestions: ViewSubportSuggestion[];
  if (!hasSug && !hasSub) {
    fittedSuggestions = EMPTY_SUGGESTIONS;
    fittedSubportSuggestions = EMPTY_SUBPORT_SUGGESTIONS;
  } else {
    const placed = new Set((document.occurrences ?? []).map((o) => o.id));
    const dismissed = new Set([...(document.dismissedSuggestions ?? []), ...(document.dismissedSubportSuggestions ?? [])]);
    if (hasSug) {
      if (prev && document.occurrences === prev.occs && document.connections === prev.conns && document.dismissedSuggestions === prev.dSug && document.dismissedSubportSuggestions === prev.dSub) {
        fittedSuggestions = prev.result.suggestions;
      } else {
        const busy = new Set((document.connections ?? []).flatMap((c) => [c.a, c.b].map((e) => `${e.occ}/${e.conn}`)));
        const free = (e: { occ: string; conn: string }) => placed.has(e.occ) && !busy.has(`${e.occ}/${e.conn}`);
        fittedSuggestions = (view?.suggestions ?? []).filter((s) => !dismissed.has(s.key) && free(s.a) && free(s.b));
        if (prev && sameItems(fittedSuggestions, prev.result.suggestions)) fittedSuggestions = prev.result.suggestions;
      }
    } else {
      fittedSuggestions = EMPTY_SUGGESTIONS;
    }
    if (hasSub) {
      if (prev && document.occurrences === prev.occs && document.dismissedSuggestions === prev.dSug && document.dismissedSubportSuggestions === prev.dSub) {
        fittedSubportSuggestions = prev.result.subportSuggestions;
      } else {
        fittedSubportSuggestions = (view?.subportSuggestions ?? []).filter((s) => !dismissed.has(s.key) && placed.has(s.occ));
        if (prev && sameItems(fittedSubportSuggestions, prev.result.subportSuggestions)) fittedSubportSuggestions = prev.result.subportSuggestions;
      }
    } else {
      fittedSubportSuggestions = EMPTY_SUBPORT_SUGGESTIONS;
    }
  }

  const result: SystemView = {
    etag: "", status: "pending", retryAfterSeconds: null, exports: [], findings: [], counts: {}, places: [], ...view,
    occurrences: fittedOccurrences,
    connections: fittedConnections,
    harnesses: fittedHarnesses,
    patches: fittedPatches,
    bom: view?.bom ?? [],
    suggestions: fittedSuggestions,
    subportSuggestions: fittedSubportSuggestions,
  };
  viewCache.set(viewKey, {
    occs: document.occurrences, conns: document.connections, harnesses: document.harnesses,
    patches: document.patches, dSug: document.dismissedSuggestions, dSub: document.dismissedSubportSuggestions,
    harnessesByLink, result,
  });
  return result;
}

/** The patch connectors as the document has them, with the names the engine last gave their nets. */
function fitPatches(derived: ViewPatch[] | undefined, document: SystemDocument, prevPatches?: ViewPatch[]): ViewPatch[] {
  if (!document.patches?.length) return EMPTY_PATCHES;
  const derivedById = new Map((derived ?? []).map((x) => [x.id, x]));
  const prevById = prevPatches ? new Map(prevPatches.map((x) => [x.id, x])) : null;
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
  const fitted = document.patches.map((p) => {
    const known = new Map(derivedById.get(p.id)?.pins.map((x) => [JSON.stringify(x.on), x.net]));
    const a = endsByPatchSide.get(`${p.id}\u0000a`) ?? [];
    const b = endsByPatchSide.get(`${p.id}\u0000b`) ?? [];
    const wires = (side: { h: DocumentHarness; end: HarnessEnd }[], cavity: string) =>
      side.flatMap(({ h, end }) => wiresByEndCavity.get(`${h.id}\u0000${end.id}\u0000${cavity}`) ?? []);
    const next: ViewPatch = {
      kind: "plug-socket", mounting: "loose", ...p, part: p.part ?? null, harnesses: [a.map(({ h }) => h.id), b.map(({ h }) => h.id)],
      pins: Array.from({ length: p.pinCount }, (_, i) => {
        const number = String(i + 1);
        const held = p.pins?.[number] ?? [];
        return { number, on: held, net: held.length ? known.get(JSON.stringify(held)) ?? null : null, a: wires(a, number), b: wires(b, number) };
      }),
    };
    const prev = prevById?.get(p.id);
    return prev && same(prev, next) ? prev : next;
  });
  return prevPatches && sameItems(fitted, prevPatches) ? prevPatches : fitted;
}

const WIRE_BLANK: Omit<ViewWire, keyof Wire> = {
  designator: "", signal: null, net: null, gauge: null, sizeMm2: null, cutFrom: null, diameterMm: null, cutMm: null,
  lengths: { bundlesMm: null, a: {}, b: {} }, lengthBasis: null, comesWith: undefined, route: [], assembly: 0,
};
const WIRE_KEYS = Object.keys(WIRE_BLANK) as (keyof typeof WIRE_BLANK)[];
const END_BLANK: Omit<ViewEnd, keyof HarnessEnd> = {
  designator: "", name: null, at: null, assembly: 0, pins: [], proposedParts: [], proposedContacts: [],
  proposedBackshell: null, proposedSets: undefined, housingIn: undefined, comesWith: undefined, pinout: undefined, wireLengths: {},
};
const END_KEYS = Object.keys(END_BLANK) as (keyof typeof END_BLANK)[];
const NODE_BLANK: Omit<ViewNode, keyof HarnessNode> = { designator: "", assembly: 0 };
const NODE_KEYS = Object.keys(NODE_BLANK) as (keyof typeof NODE_BLANK)[];
const BUNDLE_BLANK: Omit<ViewBundle, keyof Bundle> = { designator: "", wires: [], diameterMm: null, minBendMm: null, run: null };
const BUNDLE_KEYS = Object.keys(BUNDLE_BLANK) as (keyof typeof BUNDLE_BLANK)[];
const CABLE_BLANK: Omit<ViewCable, keyof Cable> = { designator: "", wires: [], cutMm: null, pinout: undefined };
const CABLE_KEYS = Object.keys(CABLE_BLANK) as (keyof typeof CABLE_BLANK)[];

function mergeItem<T extends { id: string }, V extends T>(item: T, known: V | undefined, blank: Omit<V, keyof T>, keys: readonly (keyof Omit<V, keyof T>)[]): V {
  // A stored field the author cleared is gone from the document but still in the older view.
  const out = { ...item } as Record<string, unknown>;
  const k = known as Record<string, unknown> | undefined;
  const b = blank as Record<string, unknown>;
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i] as string;
    out[key] = k?.[key] ?? b[key];
  }
  out.designator = item.id.toUpperCase();
  return out as unknown as V;
}

function routesFor(bundles: Bundle[]): (a: string, b: string) => string[] {
  let cached = routesCache.get(bundles);
  if (!cached) {
    cached = routes(bundles);
    routesCache.set(bundles, cached);
  }
  return cached;
}

/** `own` as the page shows it, with what the engine last said of its items. */
export function fitHarness(derived: ViewHarness | undefined, own: DocumentHarness, document: SystemDocument = {}): ViewHarness {
  let patches: Map<string, DocumentPatch> | null = null;
  const patchRefs: (DocumentPatch | undefined)[] = [];
  if (own.ends?.length) {
    for (let i = 0; i < own.ends.length; i += 1) {
      const pId = own.ends[i].patch;
      if (pId) {
        if (!patches) patches = new Map(document.patches?.map((p) => [p.id, p]));
        patchRefs.push(patches.get(pId));
      }
    }
  }
  const cachedHarness = harnessCache.get(own);
  if (cachedHarness && cachedHarness.derived === derived && sameItems(cachedHarness.patchRefs, patchRefs)) {
    return cachedHarness.result;
  }

  const derivedWires = derived?.wires ? new Map(derived.wires.map((k) => [k.id, k])) : null;
  const on = new Map<string, string[]>();
  const wiresByBundle = new Map<string, string[]>();
  const wiresByCable = new Map<string, string[]>();
  const route = routesFor(own.bundles ?? EMPTY_BUNDLES);
  const wires: ViewWire[] = (own.wires ?? []).map((item) => {
    const d = derivedWires?.get(item.id);
    const r = route(item.a.at, item.b.at);
    for (let i = 0; i < r.length; i += 1) {
      const bId = r[i];
      let list = wiresByBundle.get(bId);
      if (!list) wiresByBundle.set(bId, (list = []));
      list.push(item.id);
    }
    if (item.cable) {
      let list = wiresByCable.get(item.cable);
      if (!list) wiresByCable.set(item.cable, (list = []));
      list.push(item.id);
    }
    if (item.twist && item.twist !== item.cable) {
      let list = wiresByCable.get(item.twist);
      if (!list) wiresByCable.set(item.twist, (list = []));
      list.push(item.id);
    }
    if (item.a.cavity) {
      const key = `${item.a.at}/${item.a.cavity}`;
      let list = on.get(key);
      if (!list) on.set(key, (list = []));
      list.push(item.id);
    }
    if (item.b.cavity) {
      const key = `${item.b.at}/${item.b.cavity}`;
      let list = on.get(key);
      if (!list) on.set(key, (list = []));
      list.push(item.id);
    }
    const cached = wireCache.get(item);
    if (cached && cached.derived === d && sameStrings(cached.route, r)) return cached.result;
    const fitted = mergeItem<Wire, ViewWire>(item, d, WIRE_BLANK, WIRE_KEYS);
    fitted.route = r;
    wireCache.set(item, { derived: d, route: r, result: fitted });
    return fitted;
  });

  const derivedEnds = derived?.ends ? new Map(derived.ends.map((k) => [k.id, k])) : null;
  const ends: ViewEnd[] = (own.ends ?? []).map((item) => {
    const d = derivedEnds?.get(item.id);
    const patch = item.patch ? patches?.get(item.patch) : undefined;
    const basePins = (() => {
      const ePins = d?.pins ?? END_BLANK.pins;
      if (!patch) return ePins;
      const known = new Map(ePins.map((p) => [p.number, p]));
      return Array.from({ length: patch.pinCount }, (_, i) => known.get(String(i + 1))
        ?? { number: String(i + 1), name: null, net: null, reserved: false, wires: [], contact: null, seal: null, plug: null });
    })();
    const pinWires = basePins.map((p) => on.get(`${item.id}/${p.number}`) ?? EMPTY_STRINGS);
    const cached = endCache.get(item);
    if (
      cached
      && cached.derived === d
      && cached.patch === patch
      && cached.pinWires.length === pinWires.length
      && cached.pinWires.every((pw, i) => sameStrings(pw, pinWires[i]))
    ) {
      return cached.result;
    }
    const fitted = mergeItem<HarnessEnd, ViewEnd>(item, d, END_BLANK, END_KEYS);
    const result: ViewEnd = {
      ...fitted,
      name: patch?.name ?? fitted.name,
      pins: basePins.map((p, i) => ({ ...p, wires: pinWires[i] === EMPTY_STRINGS ? [] : pinWires[i] })),
    };
    endCache.set(item, { derived: d, patch, pinWires, result });
    return result;
  });

  const derivedNodes = derived?.nodes ? new Map(derived.nodes.map((k) => [k.id, k])) : null;
  const nodes: ViewNode[] = (own.nodes ?? []).map((item) => {
    const d = derivedNodes?.get(item.id);
    const cached = nodeCache.get(item);
    if (cached && cached.derived === d) return cached.result;
    const result = mergeItem<HarnessNode, ViewNode>(item, d, NODE_BLANK, NODE_KEYS);
    nodeCache.set(item, { derived: d, result });
    return result;
  });

  const derivedBundles = derived?.bundles ? new Map(derived.bundles.map((k) => [k.id, k])) : null;
  const bundles: ViewBundle[] = (own.bundles ?? []).map((item) => {
    const d = derivedBundles?.get(item.id);
    const bWires = wiresByBundle.get(item.id) ?? EMPTY_STRINGS;
    const cached = bundleCache.get(item);
    if (cached && cached.derived === d && sameStrings(cached.wires, bWires)) return cached.result;
    const fitted = mergeItem<Bundle, ViewBundle>(item, d, BUNDLE_BLANK, BUNDLE_KEYS);
    fitted.wires = bWires === EMPTY_STRINGS ? [] : bWires;
    bundleCache.set(item, { derived: d, wires: fitted.wires, result: fitted });
    return fitted;
  });

  const derivedCables = derived?.cables ? new Map(derived.cables.map((k) => [k.id, k])) : null;
  const cables: ViewCable[] = (own.cables ?? []).map((item) => {
    const d = derivedCables?.get(item.id);
    const cWires = wiresByCable.get(item.id) ?? EMPTY_STRINGS;
    const cached = cableCache.get(item);
    if (cached && cached.derived === d && sameStrings(cached.wires, cWires)) return cached.result;
    const fitted = mergeItem<Cable, ViewCable>(item, d, CABLE_BLANK, CABLE_KEYS);
    fitted.wires = cWires === EMPTY_STRINGS ? [] : cWires;
    cableCache.set(item, { derived: d, wires: fitted.wires, result: fitted });
    return fitted;
  });

  const wired = (e: { at: string; cavity?: string }) => on.has(`${e.at}/${e.cavity}`);
  const result: ViewHarness = {
    proposed: [], bom: [], ...derived, id: own.id, name: own.name, partNumber: own.partNumber, partRevision: own.partRevision, notes: own.notes, pictures: own.pictures, links: own.links, defaults: own.defaults ?? {},
    ends,
    nodes,
    bundles,
    wires,
    cables,
    ...(derived ? { proposed: derived.proposed.filter((p) => !wired(p.a) && !wired(p.b)) } : {}),
  };
  harnessCache.set(own, { derived, patchRefs, result });
  return result;
}

const POLL_MS = 10_000;

/** Ask again while a board is still being read. */
export function useRetry(answer: { status: string; retryAfterSeconds: number | null } | undefined, refresh: () => Promise<void>) {
  // A ready view can also say that more of it is on its way.
  const wait = answer?.retryAfterSeconds ?? (answer?.status === "pending" ? 5 : null);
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
  const read = useServerState(["systems", "one", id], (signal) => readSystem(id, signal), {
    pollMs: POLL_MS, whileVisible: true, onData: (data) => copy.load(data),
  });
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

  // Never carry a previous system's derived view or changes across a system switch while the new system is loading.
  const [viewOf, setViewOf] = useState<{ id: string; data: SystemView } | null>(null);
  if (derived.data && !derived.placeholder && (viewOf?.id !== id || viewOf.data !== derived.data)) setViewOf({ id, data: derived.data });
  const ownDerived = derived.placeholder && viewOf?.id !== id ? undefined : derived.data;

  const [changesOf, setChangesOf] = useState<{ id: string; data: SystemChange[] } | null>(null);
  if (changes.data && !changes.placeholder && (changesOf?.id !== id || changesOf.data !== changes.data.changes)) setChangesOf({ id, data: changes.data.changes });
  const ownChanges = changes.placeholder && changesOf?.id !== id ? [] : changes.data?.changes ?? [];

  const view = useMemo(() => (record ? fitView(ownDerived, record.document) : undefined), [ownDerived, record]);
  // Deleted, or no longer this person's to see.
  const gone = read.error instanceof ApiHttpError && [403, 404].includes(read.error.status);
  return {
    copy, ...state, record: gone ? null : record, view,
    error: record && !gone ? derived.error : read.error,
    /** The last read failed: what is shown may be behind. */
    behind: Boolean(record && read.error && !gone),
    readAgain: read.refresh,
    changes: ownChanges,
    /** Asks the engine again, after it could not say. */
    reread: derived.refresh,
  };
}
