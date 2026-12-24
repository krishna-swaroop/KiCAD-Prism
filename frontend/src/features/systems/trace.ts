/** A trace on the page: which net it follows (kept in the URL) and what it lights on the sheet. */
import { buildViewStateParams } from "@/lib/view-state-url";

import { connectorKey, type SystemDocument, type TraceSegment, type TraceStart } from "./api";

export interface TraceRequest {
  start: TraceStart;
  /** Series parts it goes on through. */
  through: string[];
}

export const TRACE_KEYS = ["at", "net", "conn", "pin", "item", "through"] as const;

export function readTraceParams(params: URLSearchParams): TraceRequest | null {
  const [at, net, conn, pin, item] = TRACE_KEYS.map((key) => params.get(key));
  const through = params.getAll("through");
  if (item) return { start: { at: at ?? "", item }, through };
  if (!at) return null;
  if (conn && pin) return { start: { at, conn, pin }, through };
  return net ? { start: { at, net }, through } : null;
}

/** `params` with the trace replaced, or dropped. */
export function withTrace(params: URLSearchParams, request: TraceRequest | null): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const key of TRACE_KEYS) next.delete(key);
  if (!request) return next;
  for (const key of ["at", "net", "conn", "pin", "item"] as const) {
    const value = request.start[key];
    if (value) next.set(key, value);
  }
  for (const id of request.through) next.append("through", id);
  return next;
}

/** The trace of the net a finding is about, when it is about one: the engine lists a pin on it, `obc/J24/1`. */
export function findingTrace(items: string[]): TraceRequest | null {
  const [, at, conn, pin] = items.map((item) => /^([^/]+)\/(.+)\/([^/]+)$/.exec(item)).find(Boolean) ?? [];
  return at ? { start: { at, conn, pin }, through: [] } : null;
}

/** What is written on the wire or patch connector pin a trace starts from: `H1-W7`, `PC1 12`. */
export function itemName(item: string, patches: SystemDocument["patches"]): string {
  const at = item.indexOf("/");
  const [own, rest] = [item.slice(0, at), item.slice(at + 1)];
  const patch = patches?.find((p) => p.id === own);
  return patch ? `${patch.name} ${rest}` : `${own}-${rest}`.toUpperCase();
}

/** What a trace lights on the sheet. */
export interface SheetTrace {
  /** Blocks, connections. */
  ids: ReadonlySet<string>;
  /** Connectors: `occ/conn`. */
  connectors: ReadonlySet<string>;
  /** Pins: `occ/conn/number`. */
  pins: ReadonlySet<string>;
}

/** A board inside a package lights the package, and the port the trace goes in by. */
export function sheetTrace(segments: TraceSegment[], document: SystemDocument): SheetTrace {
  const [ids, connectors, pins] = [new Set<string>(), new Set<string>(), new Set<string>()];
  const connections = new Map((document.connections ?? []).map((c) => [c.id, c]));
  const light = (occ: string, conn: string, number: string) => {
    connectors.add(connectorKey(occ, conn));
    pins.add(`${connectorKey(occ, conn)}/${number}`);
  };
  for (const segment of segments) {
    const [own, ...inner] = segment.at.split("/");
    ids.add(own);
    for (const pin of segment.pins) {
      if (!inner.length) light(own, pin.conn, pin.number);
      for (const far of pin.to) {
        const connection = far.connection.path === "" ? connections.get(far.connection.id) : undefined;
        if (!connection) continue;
        ids.add(connection.id);
        const near = [connection.a, connection.b].find((e) => e.occ === own && (inner.length > 0 || e.conn === pin.conn));
        if (near) light(near.occ, near.conn, pin.number);
      }
    }
  }
  return { ids, connectors, pins };
}

/** The wires and parts of a harness of this system a trace crosses; null when it does not cross it. */
export function harnessTrace(segments: TraceSegment[], harness: string): ReadonlySet<string> | null {
  const crossed = segments.flatMap((s) => [s.from?.connection, ...s.pins.flatMap((p) => p.to.map((far) => far.connection))])
    .flatMap((c) => (c && c.path === "" ? c.harnesses.filter((h) => h.id === harness).flatMap((h) => [...h.wires, ...h.parts]) : []));
  return crossed.length ? new Set(crossed.map((d) => d.toLowerCase())) : null;
}

/** The wires a trace runs along, by the harness as the 3D tab names it: `h1`, or `pkg/h1` inside a package. */
export function tracedWires(segments: TraceSegment[]): ReadonlyMap<string, ReadonlySet<string>> {
  const out = new Map<string, Set<string>>();
  for (const c of segments.flatMap((s) => [s.from?.connection, ...s.pins.flatMap((p) => p.to.map((far) => far.connection))])) {
    for (const h of c?.harnesses ?? []) {
      const key = c!.path ? `${c!.path}/${h.id}` : h.id;
      if (!out.has(key)) out.set(key, new Set());
      for (const d of [...h.wires, ...h.parts]) out.get(key)!.add(d.toLowerCase());
    }
  }
  return out;
}

/** The trace of a wire named as the 3D tab names it: `h1/w7`, or `pkg/h1/w7` inside a package. */
export function wireStart(id: string): TraceStart {
  const parts = id.split("/");
  return { at: parts.slice(0, -2).join("/"), item: parts.slice(-2).join("/") };
}

/** Whether `selected` is one wire of a harness: `h1/w7`. */
export function isWire(document: SystemDocument | undefined, selected: string | null): boolean {
  const [harness, id, ...rest] = selected?.split("/") ?? [];
  return !rest.length && Boolean(document?.harnesses?.find((h) => h.id === harness)?.wires?.some((w) => w.id === id));
}

/** One segment in reading order and where its line runs: the last way on from a board keeps its lane, the others turn off it. */
export interface TraceRow { segment: TraceSegment; index: number; lane: number; /** Lanes that pass it by. */ past: number[]; turns: boolean; goesOn: boolean }

export function traceRows(segments: TraceSegment[]): TraceRow[] {
  const out: TraceRow[] = [];
  const visit = (index: number, lane: number, past: number[], turns: boolean) => {
    const next = segments.flatMap((s, i) => (s.from?.segment === index ? [i] : []));
    out.push({ segment: segments[index], index, lane, past, turns, goesOn: next.length > 0 });
    next.forEach((i, n) => (n === next.length - 1 ? visit(i, lane, past, false) : visit(i, lane + 1, [...past, lane], true)));
  };
  if (segments.length) visit(0, 0, [], false);
  return out;
}

/** The net on that board, at the commit the system pins, on a part when one is named. */
export function boardUrl(segment: TraceSegment, tab: "sch" | "pcb", part?: string): string | null {
  const { projectId, commit } = segment.source;
  if (!projectId) return null;
  const params = buildViewStateParams({
    section: "visualizers", tab, commit, sel: part ? [part] : undefined, nets: segment.net ? [segment.net] : undefined,
  });
  return `/project/${encodeURIComponent(projectId)}?${params}`;
}
