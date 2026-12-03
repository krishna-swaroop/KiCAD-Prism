import { fetchChecked, fetchJson } from "@/lib/api";
import { fetchAuthConfig } from "@/lib/auth";

/** A system as the list shows it (design note §10). */
export interface SystemSummary {
  id: string;
  name: string;
  folderId: string | null;
  revision: number;
  etag: string;
  updatedAt: string;
  /** Finding counts of the last view derived at this revision; null until one is. */
  counts: Record<string, number> | null;
  latestRelease: { number: number; label: string; releasedAt: string } | null;
}

export type OccurrenceKind = "board" | "device" | "package";

export interface DocumentOccurrence {
  id: string;
  name: string;
  kind: OccurrenceKind;
  source: Record<string, unknown>;
}

export interface SystemDocument {
  occurrences?: DocumentOccurrence[];
  connections?: { id: string; kind: string; a: ConnectionEnd; b: ConnectionEnd }[];
  subports?: { id: string }[];
  exports?: { id?: string; name?: string }[];
  layout?: Record<string, { x?: number; y?: number }>;
  retiredIds?: string[];
}

export interface SystemRecord {
  id: string;
  name: string;
  folderId: string | null;
  revision: number;
  etag: string;
  document: SystemDocument;
}

export interface ViewPin {
  number: string;
  name: string | null;
  type: string | null;
  net: string | null;
}

export interface ViewConnector {
  name: string;
  mpn: string | null;
  mount: string | null;
  pinCount: number;
  part: { componentId: string; mpn: string; name: string | null; manufacturer: string | null } | null;
  pins: ViewPin[];
}

export interface ViewOccurrence extends DocumentOccurrence {
  status: string;
  connectors: ViewConnector[];
}

export interface ConnectionEnd {
  occ: string;
  conn: string;
  subport?: string | null;
}

export interface ViewPinRow {
  a: ViewPin;
  b: ViewPin;
  net: string;
}

export interface ViewConnection {
  id: string;
  kind: string;
  a: ConnectionEnd;
  b: ConnectionEnd;
  /** `mapped`, `partial` or `unmapped`. */
  status: string;
  basis: string | null;
  pair: { matedGapMm: number | null; matedGapTolMm: number | null; keyRelation: string | null } | null;
  pins: ViewPinRow[];
  unpaired: { side: "a" | "b"; pin: ViewPin }[];
}

export interface ViewFinding {
  key: string;
  code: string;
  severity: "error" | "warning" | "info";
  message: string;
  items: string[];
  accepted: unknown;
}

export interface SystemView {
  systemId: string;
  revision: number;
  status: "ready" | "pending";
  retryAfterSeconds: number | null;
  occurrences: ViewOccurrence[];
  connections: ViewConnection[];
  findings: ViewFinding[];
  counts: Record<string, number>;
}

export interface SystemAddable {
  kind: OccurrenceKind;
  name: string;
  detail: string | null;
  /** What `add-occurrence` pins; null when it cannot be read (a project with no branch tip). */
  source: Record<string, unknown> | null;
}

export interface PinChange {
  pin: string;
  from: string | null;
  to: string | null;
}

export interface ConnectorChange {
  name: string;
  pinsAdded: string[];
  pinsRemoved: string[];
  pinsRenamed: PinChange[];
  netsChanged: PinChange[];
  mpnChanged: { from: string | null; to: string | null } | null;
  datumMoved: boolean;
}

/** One available change (design note §7): the interface diff, what it touches and the op that accepts it. */
export interface SystemChange {
  occurrence: string;
  name: string;
  kind: OccurrenceKind;
  from: Record<string, unknown>;
  to: Record<string, unknown>;
  /** The candidate source's status: `ready`, `pending` or `failed`. */
  status: string;
  detail: string | null;
  interface: { connectorsAdded: string[]; connectorsRemoved: string[]; connectorsChanged: ConnectorChange[] };
  connections: string[];
  exports: string[];
  delta: {
    findings: { raised: ViewFinding[]; cleared: string[] };
    connections: { id: string; before: string | null; after: string | null }[];
    counts: { before: Record<string, number>; after: Record<string, number> };
    status: string;
  };
  accept: Record<string, unknown>;
}

export interface SystemRelease {
  systemId: string;
  number: number;
  label: string;
  revision: number | null;
  contains: string[];
  exports: string[];
  counts: Record<string, number>;
  releasedBy: string;
  releasedAt: string;
}

export interface ReleaseBlocker {
  reason: "pending" | "errors" | "cycle";
  detail: string;
}

export type IcdFormat = "pdf" | "csv";

const BASE = "/api/systems";
const json = (method: string, body: unknown, headers?: Record<string, string>): RequestInit => ({
  method,
  body: JSON.stringify(body),
  headers,
});

let availability: Promise<boolean> | null = null;

/** Whether the backend serves System Builder (PRISM_SYSTEMS_ENABLED); its routes 404 otherwise. */
export function systemsAvailable(): Promise<boolean> {
  availability ??= fetchAuthConfig().then(
    (config) => config.systems_enabled === true,
    () => {
      availability = null;
      return false;
    },
  );
  return availability;
}

export function listSystems(signal?: AbortSignal): Promise<{ items: SystemSummary[] }> {
  return fetchJson(BASE, { signal }, "Could not load systems");
}

export function createSystem(name: string, folderId: string | null): Promise<SystemRecord> {
  return fetchJson(BASE, json("POST", { name, folderId }), "Could not create the system");
}

export function readSystem(id: string, signal?: AbortSignal): Promise<SystemRecord> {
  return fetchJson(`${BASE}/${encodeURIComponent(id)}`, { signal }, "Could not load the system");
}

/** The derived view. A 202 carries a partial view while a board is prepared. */
export async function readView(id: string, signal?: AbortSignal): Promise<SystemView> {
  const response = await fetchChecked(`${BASE}/${encodeURIComponent(id)}/view`, { signal }, "Could not derive the view");
  return (await response.json()) as SystemView;
}

export function applyOps(id: string, etag: string, ops: Record<string, unknown>[]): Promise<SystemRecord> {
  return fetchJson(`${BASE}/${encodeURIComponent(id)}/ops`, json("POST", { ops }, { "If-Match": etag }),
    "Could not change the system");
}

export function readChanges(id: string, signal?: AbortSignal): Promise<{ changes: SystemChange[]; revision: number }> {
  return fetchJson(`${BASE}/${encodeURIComponent(id)}/changes`, { signal }, "Could not review changes");
}

export function listReleases(id: string, signal?: AbortSignal): Promise<{ items: SystemRelease[] }> {
  return fetchJson(`${BASE}/${encodeURIComponent(id)}/releases`, { signal }, "Could not load releases");
}

/** Release the system at the shown revision. A refusal is an `ApiHttpError` whose payload carries `blockers`. */
export function makeRelease(id: string, etag: string, label: string): Promise<SystemRelease> {
  return fetchJson(`${BASE}/${encodeURIComponent(id)}/releases`, json("POST", { label }, { "If-Match": etag }),
    "Could not release the system");
}

/** Queue the ICD of a release, or of the shown revision (`release` null, at `etag`). */
export function queueIcd(id: string, format: IcdFormat, release: number | null, etag?: string): Promise<{ job_id: string }> {
  return fetchJson(`${BASE}/${encodeURIComponent(id)}/icd`,
    json("POST", { format, release }, release === null && etag ? { "If-Match": etag } : undefined),
    "Could not queue the ICD");
}

export function jobArtifactUrl(jobId: string): string {
  return `/api/jobs/${encodeURIComponent(jobId)}/artifact`;
}

export function searchAddables(query: string, system: string, signal?: AbortSignal): Promise<{ items: SystemAddable[] }> {
  const params = new URLSearchParams({ q: query, system, limit: "20" });
  return fetchJson(`${BASE}/addables?${params}`, { signal }, "Could not search");
}

/** Every id the document has used: a new id must be none of them (ids are never reused). */
export function usedIds(document: SystemDocument): Set<string> {
  return new Set([
    ...(document.occurrences ?? []).map((o) => o.id),
    ...(document.connections ?? []).map((c) => c.id),
    ...(document.subports ?? []).map((s) => s.id),
    ...(document.exports ?? []).flatMap((e) => (e.id ? [e.id] : [])),
    ...(document.retiredIds ?? []),
  ]);
}

/** A new occurrence id from its name: lowercase letters, digits and '-', starting with a letter, unused. */
export function newOccurrenceId(name: string, used: Set<string>): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^[^a-z]+/, "").replace(/-+$/, "") || "item";
  const base = slug.slice(0, 40).replace(/-+$/, "");
  if (!used.has(base)) return base;
  for (let n = 2; ; n += 1) {
    if (!used.has(`${base}-${n}`)) return `${base}-${n}`;
  }
}

/** KiCad's schematic grid (50 mil): layout positions are sheet millimetres on it. */
export function snap(value: number): number {
  return Math.round(Math.round(value / 1.27) * 1.27 * 100) / 100;
}

/** The ops that move occurrences to new top-left corners (millimetres). */
export function moveOps(moves: Record<string, { x: number; y: number }>): Record<string, unknown>[] {
  return [{ op: "set-layout", items: Object.fromEntries(Object.entries(moves).map(([id, at]) => [id, { x: snap(at.x), y: snap(at.y) }])) }];
}

/** An unused connection id: m1, m2, … */
export function newConnectionId(used: Set<string>): string {
  for (let n = 1; ; n += 1) {
    if (!used.has(`m${n}`)) return `m${n}`;
  }
}

/** The ops that place an addable at a point on the sheet (millimetres). */
export function placeOps(item: SystemAddable, id: string, at: { x: number; y: number }): Record<string, unknown>[] {
  return [
    { op: "add-occurrence", id, name: item.name, kind: item.kind, source: item.source },
    { op: "set-layout", items: { [id]: { x: snap(at.x), y: snap(at.y) } } },
  ];
}
