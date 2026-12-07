import { fetchChecked, fetchJson } from "@/lib/api";

/** One system-engine op payload. */
export type Op = Record<string, unknown>;
/** Commits a batch of system ops, returning whether the save succeeded. */
export type Apply = (ops: Op[]) => Promise<boolean>;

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

/** A named, ordered set of one connector's pins (D33). */
export interface DocumentSubport {
  id: string;
  occ: string;
  conn: string;
  name: string;
  pins: string[];
}

/** One connector or sub-port the system offers as its interface (D31). */
export interface DocumentExport {
  id: string;
  name: string;
  end: ConnectionEnd;
}

/** An item's place on the sheet; an occurrence also lists the connectors drawn unfolded. */
export interface ItemLayout {
  x?: number;
  y?: number;
  unfolded?: string[];
  /** A harness block's or package sheet's size, mm, when the author resized it; never under what its ports need. */
  w?: number;
  h?: number;
  /** Pins by side, top to bottom, as Arrange set them: a package sheet's all, a symbol's exported pins as the parent sheet orders them (S5). A pin not listed keeps the side its partner gives and follows them. */
  ports?: { left: string[]; right: string[] };
  /** A mate's drawn shape: where it turns across, and where its mark sits (cosmetic). */
  turnX?: number;
  mark?: { x: number; y: number };
}

/** The op that stores a mate's drawn shape, or with null drops it so the sheet draws the default. */
export function reshapeOps(document: SystemDocument, id: string, shape: Omit<ItemLayout, "x" | "y" | "unfolded"> | null): Record<string, unknown>[] {
  return [{ op: "set-layout", items: { [id]: shape ? { ...document.layout?.[id], ...shape } : null } }];
}

export interface WireColour {
  base: string;
  stripe?: string;
}

/** Where a wire end lands at a port without a cavity: the backshell, or nowhere. */
export type WireTermination = "backshell" | "open";

export interface HarnessWireEnd {
  /** A port id, or a splice node id with no cavity. */
  end: string;
  cavity?: string;
  termination?: WireTermination;
}

/** A harness (PHASE2-DESIGN §2): its ids are its own and never reused. */
/** A wire's construction (F21): a wire's own fields win over the harness default's. */
export interface WireSpec {
  conductor?: "solid" | "stranded";
  strands?: number;
  strandMm?: number;
  wallMm?: number;
  insulation?: string;
}

export interface DocumentHarness {
  id: string;
  name: string;
  numbering?: HarnessNumbering;
  defaults?: { awg?: number; type?: string; endAllowanceMm?: number; bendRatio?: number; spec?: WireSpec };
  /** The block's ports (D-H1): unbound until `occ` and `conn` are set; `subport` shares a connector (D-H11). */
  ends: {
    id: string; occ?: string; conn?: string; subport?: string; side?: "left" | "right";
    housing?: string; contact?: string;
    /** Contact parts for single cavities, over `contact` (F6). */
    contacts?: Record<string, string>;
    accessories?: { kind: AccessoryKind; mpn: string; qty?: number }[];
  }[];
  nodes: {
    id: string; kind: "breakout" | "patch" | "splice"; name: string; ways?: number; plug?: string; receptacle?: string; mpn?: string; pose?: FreePose;
  }[];
  /** `route`: 3D waypoints from `a` to `b`, mm in the root frame (D54); [] runs straight. */
  bundles: { id: string; a: string; b: string; lengthMm?: number; route?: Point3[]; covering?: HarnessCovering }[];
  wires: {
    id: string;
    a: HarnessWireEnd;
    b: HarnessWireEnd;
    awg?: number;
    colour?: WireColour;
    type?: string;
    /** A typed signal, in place of the one taken from the board nets (F10). */
    signal?: string;
    /** Its cable and core: `1`… or `S` for the shield (F7). */
    cable?: { cable: string; core: string };
    via?: { node: string; cavity: string }[];
    spec?: WireSpec;
  }[];
  /** `layMm`: a twist's lay length. */
  cables?: { id: string; name: string; jacket: boolean; shield: boolean; mpn?: string; layMm?: number }[];
  retiredIds?: string[];
}

export type DocumentHarnessEnd = DocumentHarness["ends"][number];
export type DocumentHarnessNode = DocumentHarness["nodes"][number];
export type DocumentHarnessBundle = DocumentHarness["bundles"][number];
export type DocumentHarnessWire = DocumentHarness["wires"][number];

/** Electrical intent carried by a decoupled logical connection (`kind: "logical"`). */
export interface LogicalRequirements {
  signalClass?: string | null;
  maxCurrentA?: number | null;
  maxDropMv?: number | null;
  shielded?: boolean | null;
  twistedPair?: boolean | null;
  emcClass?: string | null;
  note?: string | null;
}

/** How much of a logical connection is physically realized in harnesses. */
export interface LogicalAllocation {
  status: "unallocated" | "partial" | "routed";
  wiredPins: number;
  totalPins: number;
  harnessIds: string[];
  estimatedOdMm: number | null;
  pointAMm?: [number, number, number] | null;
  pointBMm?: [number, number, number] | null;
}

/** Shared 3D pathway corridor with combined packed OD and EMC co-routing check. */
export interface ViewCorridor {
  pathwayId: string;
  name: string;
  bundleIds: string[];
  combinedOdMm: number;
  emcClasses: string[];
  emcConflict?: string | null;
}

export interface SystemDocument {
  occurrences?: DocumentOccurrence[];
  connections?: {
    id: string;
    kind: string;
    a: ConnectionEnd;
    b: ConnectionEnd;
    mapping?: Record<string, string>;
    requirements?: LogicalRequirements | null;
  }[];
  subports?: DocumentSubport[];
  exports?: DocumentExport[];
  layout?: Record<string, ItemLayout>;
  layout3d?: Record<string, FreePose>;
  rootOccurrence?: string;
  dismissedSubportSuggestions?: string[];
  harnesses?: DocumentHarness[];
  /** Guides every suggested harness route follows (R4), root frame, mm. */
  pathways?: DocumentPathway[];
  retiredIds?: string[];
  /** Findings someone accepted, each with its note (D27). */
  acceptedFindings?: { key: string; note: string; by: string; at: string }[];
}

export interface DocumentPathway {
  id: string;
  name: string;
  points: Point3[];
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
  pair: {
    matedGapMm: number | null; matedGapTolMm: number | null; keyRelation: string | null;
    pinMap?: Record<string, string> | null;
  } | null;
  pins: ViewPinRow[];
  unpaired: { side: "a" | "b"; pin: ViewPin }[];
  requirements?: LogicalRequirements | null;
  allocation?: LogicalAllocation | null;
}

export interface ViewFinding {
  key: string;
  code: string;
  severity: "error" | "warning" | "info";
  message: string;
  items: string[];
  accepted: unknown;
  /** Canonical digest of the finding's payload so acceptances reopen when faults change. */
  fingerprint?: string | null;
  /** What resolves it: a catalog import, or one op to apply as it is. */
  action?: { kind: string; op?: Record<string, unknown> } | null;
}

export interface SystemView {
  systemId: string;
  revision: number;
  status: "ready" | "pending";
  retryAfterSeconds: number | null;
  occurrences: ViewOccurrence[];
  connections: ViewConnection[];
  exports?: ViewExport[];
  subportSuggestions?: SubportSuggestion[];
  suggestions?: MateSuggestion[];
  findings: ViewFinding[];
  counts: Record<string, number>;
  /** Present when the document has harnesses (phase 2). */
  harnesses?: ViewHarness[];
  /** Shared 3D pathway corridors with combined packed OD and EMC checks. */
  corridors?: ViewCorridor[];
  placement?: Placement | null;
  /** The system nets: board nets joined through mates and harness wires. */
  nets?: SystemNet[];
}

/** A system net: each occurrence's board nets it joins, and the net-less pins on it (`occ/conn/pin`). */
export interface SystemNet {
  id: string;
  name: string | null;
  label: string;
  nets: { occ: string; net: string }[];
  pins: string[];
}

/** A point in the root frame, mm. */
export interface Point3 { x: number; y: number; z: number }

/** A free pose (D50): mm, and degrees about fixed X, then Y, then Z. */
export interface FreePose extends Point3 { rx: number; ry: number; rz: number }

/** Where every occurrence sits (PHASE3-DESIGN §8): `source` says what placed it. */
export interface Placement {
  root: string | null;
  /** `via`: the mate that placed it (source `mate`). */
  occurrences: { occ: string; source: "root" | "mate" | "free" | "unplaced"; via?: string | null; pose: FreePose & { matrix: number[] } }[];
}

export interface HarnessCavity extends ViewPin {
  /** The wire on this cavity, if any. */
  wire: string | null;
  /** The cavity's own contact part (F6); null when it takes the end's. */
  contact?: string | null;
  /** Its pads' centres in the board footprint's frame, mm (F13); empty for a device or package port. */
  pads?: [number, number][];
  /** Its first pad on the board connector's mating face, root frame, mm: where its wire ends in 3D. */
  atMm?: [number, number, number] | null;
}

/** A connector accessory (F6). */
export type AccessoryKind = "backshell" | "boot" | "dust-cover" | "lock" | "seal" | "cavity-plug";

/** A bundle covering along its length (F6). */
export interface HarnessCovering {
  kind: "sleeve" | "heat-shrink" | "tape" | "conduit" | "braid";
  mpn?: string | null;
}

export interface ViewHarnessEnd {
  id: string;
  occ: string;
  occurrence: string;
  conn: string;
  subport: string | null;
  /** A nested package's port: the inner occurrences it comes from, outermost first (F20). */
  path?: string[];
  side: "left" | "right";
  status: "ok" | "missing" | "unknown" | "unbound";
  mpn: string | null;
  mount: string | null;
  housing: string | null;
  contact: string | null;
  backshell: string | null;
  /** The connector's other parts (F6); a cavity plug's `qty` is the unwired cavities. */
  accessories?: { kind: AccessoryKind; mpn: string; qty: number }[];
  proposals: { housing: string[]; contact: string[] };
  assembly: string;
  cavities: HarnessCavity[];
  /** The board connector's mating datum in the system root frame (mm); null while unplaced or without a datum. */
  pose?: { origin: [number, number, number]; normal: [number, number, number]; key: [number, number, number] } | null;
}

export interface ViewHarnessWireEnd {
  end: string;
  occ: string;
  conn: string;
  cavity: string;
  termination?: WireTermination | null;
  pin: ViewPin | null;
}

export interface ViewHarnessWire {
  id: string;
  a: ViewHarnessWireEnd;
  b: ViewHarnessWireEnd;
  signal: string;
  /** The signal was typed on the wire (F10). */
  signalTyped?: boolean;
  net: string | null;
  awg: number | null;
  colour: WireColour | null;
  type: string | null;
  /** Its construction over the harness default's; null when neither gives one. */
  spec?: WireSpec | null;
  conductorMm?: number | null;
  /** The type part's OD, else conductor and wall; null without either. */
  odMm?: number | null;
  /** The cable it is a core of; `label` is `CB1.2`. Without a jacket the cable is a twist. */
  cable: { id: string; name: string; core: string; label: string; jacket: boolean } | null;
  route: string[] | null;
  segments: { id: string; assembly: string | null; lengthMm: number | null }[];
  lengthMm: number | null;
}

export interface ViewHarnessBomLine {
  assembly: string | null;
  kind: string;
  mpn: string | null;
  quantity: number;
  unit: string;
  awg: number | null;
  colour: string | null;
  refs: string[];
  unknownLength: number;
}

/** A harness as the view derives it (PHASE2-DESIGN §4). */
export interface ViewHarness {
  id: string;
  name: string;
  ends: ViewHarnessEnd[];
  nodes: { id: string; kind: "breakout" | "patch" | "splice"; name: string; ways: number | null; plug: string | null; mpn?: string | null;
    receptacle: string | null; used: number; assemblies: string[] }[];
  bundles: {
    id: string; a: string; b: string; lengthMm: number | null; assembly: string | null; wires: string[];
    routedMm?: number | null; minBendMm?: number | null; lengthSource?: "typed" | "routed" | "suggested" | "none";
    /** The length its wires use: typed, else routed, else along the suggested route; null with none. */
    usedMm?: number | null;
    /** The polyline from `a` through the route to `b` (root frame, mm); null while an anchor is unplaced. */
    pointsMm?: [number, number, number][] | null;
    /** An unrouted bundle's suggested waypoints, clear of the placed bodies (R3); never a route until used. */
    suggestedMm?: [number, number, number][] | null;
    covering?: HarnessCovering | null;
    /** The packed cross section (F12), whose outline is the bundle OD the bend check uses; null when a member has no OD. */
    section?: HarnessSection | null;
  }[];
  wires: ViewHarnessWire[];
  assemblies: { id: string; name: string; ends: string[]; nodes: string[]; segments: string[] }[];
  cables: { id: string; name: string; jacket: boolean; shield: boolean; mpn: string | null;
    cores: { core: string; wire: string }[]; lengthMm: number | null }[];
  bom: ViewHarnessBomLine[];
  /** How designators count (F16): in added order or by schematic place. */
  numbering?: HarnessNumbering;
  /** Designators by id (F16): C1, W3, CB1, BP1… */
  designators?: Record<string, string>;
}

export type HarnessNumbering = "static" | "position";

/** The designator shown for a harness item (F16), its id while the view has none. */
export function designator(shown: Pick<ViewHarness, "designators">, id: string): string {
  return shown.designators?.[id] ?? id;
}

/** A bundle's cross section (F12): members packed in a circle, mm about its centre, largest first. */
export interface HarnessSection {
  packedMm: number;
  /** A `twist` is an unjacketed cable's wires turning about one axis, once per `layMm`. */
  members: { kind: "wire" | "cable" | "twist"; id: string; wires: string[]; dMm: number; xMm: number; yMm: number; layMm?: number | null }[];
}

export interface ViewExport {
  id: string;
  name: string;
  end: ConnectionEnd;
  /** The pins it exposes: the sub-port's, in its order, or every pin of the connector. */
  pins: ViewPin[];
}

/** A B2B mate the catalog suggests (D28): two free rigid connectors whose parts mate. */
export interface MateSuggestion {
  key: string;
  a: ConnectionEnd;
  b: ConnectionEnd;
  basis: "catalog-pair" | "mating-part";
  /** Its group of competing candidates, from 1. */
  group: number;
  /** A connector of it has another candidate; Accept all leaves it. */
  ambiguous: boolean;
  /** The pair has a mated gap and key relation, so the mate will map. */
  complete: boolean;
  /** Pin pairs whose nets agree, of those with a net on both sides. */
  nets?: { agree: number; compared: number };
}

/** A group of a board connector's pins the nets suggest as a sub-port (D33). */
export interface SubportSuggestion {
  key: string;
  occ: string;
  conn: string;
  name: string;
  basis: "sheet" | "net-family";
  pins: string[];
  nets: string[];
  /** The op that stores it, once an `id` is added. */
  accept: Record<string, unknown>;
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
const systemUrl = (id: string, path = "") => `${BASE}/${encodeURIComponent(id)}${path}`;
const harnessUrl = (id: string, harness: string, path = "") => systemUrl(id, `/harnesses/${encodeURIComponent(harness)}${path}`);
const json = (method: string, body: unknown, headers?: Record<string, string>): RequestInit => ({
  method,
  body: JSON.stringify(body),
  headers,
});

export function listSystems(signal?: AbortSignal): Promise<{ items: SystemSummary[] }> {
  return fetchJson(BASE, { signal }, "Could not load systems");
}

export function createSystem(name: string, folderId: string | null): Promise<SystemRecord> {
  return fetchJson(BASE, json("POST", { name, folderId }), "Could not create the system");
}

export function readSystem(id: string, signal?: AbortSignal): Promise<SystemRecord> {
  return fetchJson(systemUrl(id), { signal }, "Could not load the system");
}

/** How a traced pin was reached: a board's net, a package's inner net, a mate, a harness wire, or a series passive. */
export interface TraceVia {
  kind: "start" | "net" | "package" | "mate" | "wire" | "port" | "passive_bridge";
  id: string | null;
  label: string | null;
  detail?: string | null;
}

/** One pin of a trace, nearest first; `from` indexes the hop before it. */
export interface TraceHop {
  occ: string;
  occurrence: string;
  conn: string;
  number: string;
  name: string | null;
  type: string | null;
  net: string | null;
  role?: "connector" | "ic" | "test_point" | "passive" | null;
  mpn?: string | null;
  dnp?: boolean | null;
  via: TraceVia;
  from: number | null;
  /** For a package's port: the inner occurrences it comes from, outermost first. */
  path?: string[];
  /** Inside packages: the package occurrences' names, outermost first. */
  within?: string[];
}

export interface SystemTrace {
  pin: string;
  net: { id: string; name: string | null; label: string } | null;
  hops: TraceHop[];
}

export interface TraceOptions {
  depth?: "connector" | "silicon";
  bridgePassives?: boolean;
  net?: string;
  release?: number | null;
}

/** Every connector (or silicon) pin joined to `pin` (`occ/conn/number`) through nets, passives, mates and harness wires. */
export function readTrace(id: string, pin: string, signal?: AbortSignal, options?: TraceOptions): Promise<SystemTrace> {
  const params = new URLSearchParams();
  if (options?.net) params.set("net", options.net);
  else params.set("pin", pin);
  if (options?.depth && options.depth !== "connector") params.set("depth", options.depth);
  if (options?.bridgePassives) params.set("bridgePassives", "true");
  if (options?.release != null) params.set("release", String(options.release));
  return fetchJson(systemUrl(id, `/trace?${params.toString()}`), { signal }, "Could not trace the pin");
}

export interface SystemDiffSummary {
  firmwareImpact: "breaking" | "additive" | "none";
  reRingOutCount: number;
  reworkHarnesses: string[];
  findingsOpened: number;
  findingsResolved: number;
}

export interface SystemDiff {
  systemId: string;
  fromRef: string;
  toRef: string;
  summary: SystemDiffSummary;
  occurrences: {
    added: { id: string; name: string; kind: string }[];
    removed: { id: string; name: string; kind: string }[];
    changed: { id: string; name: string; from: { source?: Record<string, unknown> }; to: { source?: Record<string, unknown> } }[];
  };
  connections: {
    added: { id: string; status?: string }[];
    removed: { id: string; status?: string }[];
    changed: { id: string; statusFrom?: string; statusTo?: string; pinsChangedCount?: number }[];
  };
  harnesses: {
    added: { id: string; name: string; wires: number }[];
    removed: { id: string; name: string; wires: number }[];
    changed: { id: string; name: string; wiresAdded: unknown[]; wiresRemoved: unknown[]; wiresChanged: unknown[]; bomChanged: unknown[] }[];
  };
  nets: {
    added: { id: string; label: string }[];
    removed: { id: string; label: string }[];
    changed: { id: string; labelFrom: string; labelTo: string; addedMembers: string[]; removedMembers: string[] }[];
  };
  findings: {
    opened: { key: string; code: string; severity: string; message: string }[];
    resolved: { key: string; code: string; severity: string; message: string }[];
  };
}

/** Diff two snapshots of a system (frozen release numbers or 'working'). */
export function readSystemDiff(id: string, base?: string | null, head?: string | null, signal?: AbortSignal): Promise<SystemDiff> {
  const params = new URLSearchParams();
  if (base) params.set("base", base);
  if (head) params.set("head", head);
  const qs = params.toString();
  return fetchJson(systemUrl(id, `/diff${qs ? `?${qs}` : ""}`), { signal }, "Could not diff system snapshots");
}

/** Deep link to a board occurrence's pinned schematic or PCB viewer, optionally selecting a component reference. */
export function boardViewerUrl(occ: Pick<DocumentOccurrence, "kind" | "source"> | undefined, tab: "sch" | "pcb", ref?: string): string | null {
  if (!occ || occ.kind !== "board") return null;
  const source = occ.source as Record<string, unknown>;
  const projectId = typeof source.projectId === "string" ? source.projectId : null;
  if (!projectId) return null;
  const params = new URLSearchParams({ section: "visualizers", tab });
  if (typeof source.commit === "string" && source.commit) params.set("commit", source.commit);
  if (ref) params.set("sel", ref);
  return `/project/${encodeURIComponent(projectId)}?${params.toString()}`;
}

/** The selection id that opens a pin's trace. */
export const TRACE_PREFIX = "trace:";

export function traceId(occ: string, conn: string, number: string): string {
  return `${TRACE_PREFIX}${occ}/${conn}/${number}`;
}

/** The derived view. A 202 carries a partial view while a board is prepared (intentionally uses fetchChecked, not fetchJson). */
export async function readView(id: string, signal?: AbortSignal): Promise<SystemView> {
  const response = await fetchChecked(systemUrl(id, "/view"), { signal }, "Could not derive the view");
  return (await response.json()) as SystemView;
}

/** A column-major 4×4 matrix, millimetres. */
export type Matrix4 = number[];

/** One 3D model of the scene; `toBody` maps the GLB's glTF coordinates into its body frame. */
export interface SceneModel {
  url: string;
  toBody: Matrix4;
  /** A board's design bundle: the viewer draws the board itself from it (the parts GLB has no board body). */
  bundleUrl?: string;
}

/** A body of the scene (PHASE3-DESIGN §8): drawn at `matrix × models[model].toBody`, nothing when `model` is null. */
export interface SceneBody {
  id: string;
  path: string[];
  name: string;
  /** A package draws nothing itself: its contents follow it (their `parent`). */
  kind: "board" | "device" | "package";
  source: "root" | "mate" | "free" | "unplaced";
  /** The package it lies in; null at the top level. */
  parent?: string | null;
  model: string | null;
  /** Body → root frame. */
  matrix: Matrix4;
}

/** The system's 3D scene (P3-04): models by key and the bodies placed with them. */
export interface SystemScene {
  systemId: string;
  revision: number;
  status: "ready" | "pending";
  root: string;
  models: Record<string, SceneModel>;
  bodies: SceneBody[];
}

/** The 3D scene. A 202 pending response is rendered/polled directly (uses fetchChecked, not fetchJson). */
export async function readScene(id: string, signal?: AbortSignal): Promise<SystemScene> {
  const response = await fetchChecked(systemUrl(id, "/scene"), { signal }, "Could not load the 3D scene");
  return (await response.json()) as SystemScene;
}

export function applyOps(id: string, etag: string, ops: Op[]): Promise<SystemRecord> {
  return fetchJson(systemUrl(id, "/ops"), json("POST", { ops }, { "If-Match": etag }),
    "Could not change the system");
}

/** What a batch would store, without storing it (D25). */
export function previewOps(id: string, etag: string, ops: Op[], signal?: AbortSignal): Promise<SystemRecord> {
  return fetchJson(systemUrl(id, "/ops"), { ...json("POST", { ops, dryRun: true }, { "If-Match": etag }), signal },
    "Could not preview the change");
}

export function readChanges(id: string, signal?: AbortSignal): Promise<{ changes: SystemChange[]; revision: number }> {
  return fetchJson(systemUrl(id, "/changes"), { signal }, "Could not review changes");
}

/** A part with pins on a board occurrence (D35: naming one in an op makes it a connector). */
export interface SystemPart {
  reference: string;
  value: string;
  mpn: string | null;
  libId: string;
  footprint: string | null;
  pins: number;
}

export function listParts(id: string, occ: string, signal?: AbortSignal): Promise<{ status: string; items: SystemPart[] }> {
  return fetchJson(systemUrl(id, `/occurrences/${encodeURIComponent(occ)}/parts`), { signal },
    "Could not list the board's parts");
}

/** A system that places this one as a package, with how its sheet orders the package's pins (S5). */
export interface SystemParent {
  systemId: string;
  name: string;
  occurrence: string;
  ports: { left: string[]; right: string[] } | null;
}

export function listParents(id: string, signal?: AbortSignal): Promise<{ items: SystemParent[] }> {
  return fetchJson(systemUrl(id, "/parents"), { signal }, "Could not load the parent systems");
}

export function listReleases(id: string, signal?: AbortSignal): Promise<{ items: SystemRelease[] }> {
  return fetchJson(systemUrl(id, "/releases"), { signal }, "Could not load releases");
}

/** Release the system at the shown revision. A refusal is an `ApiHttpError` whose payload carries `blockers`. */
export function makeRelease(id: string, etag: string, label: string): Promise<SystemRelease> {
  return fetchJson(systemUrl(id, "/releases"), json("POST", { label }, { "If-Match": etag }),
    "Could not release the system");
}

/** Queue the ICD of a release, or of the shown revision (`release` null, at `etag`). */
export function queueIcd(id: string, format: IcdFormat, release: number | null, etag?: string): Promise<{ job_id: string }> {
  return fetchJson(systemUrl(id, "/icd"),
    json("POST", { format, release }, release === null && etag ? { "If-Match": etag } : undefined),
    "Could not queue the ICD");
}

/** What a harness drawing prints (F21); anything left out takes its default (every page, A3, every wire). */
export interface DrawingOptions {
  pages?: ("formboard" | "connectors" | "wires" | "bom")[];
  size?: "A4" | "A3" | "A2";
  title?: string;
  drawing_number?: string;
  drawing_revision?: string;
  author?: string;
  approver?: string;
  /** Full net names; only their wires are listed. */
  nets?: string[];
}

/** Queue a harness drawing of a release, or of the shown revision (`release` null, at `etag`). */
export function queueHarnessDrawing(id: string, harness: string, release: number | null, etag?: string,
  options: DrawingOptions = {}): Promise<{ job_id: string }> {
  return fetchJson(harnessUrl(id, harness, "/drawing"),
    json("POST", { release, ...options }, release === null && etag ? { "If-Match": etag } : undefined),
    "Could not queue the drawing");
}

/** Where a harness's wire list or BOM downloads as CSV. */
export function harnessCsvUrl(id: string, harness: string, kind: "wirelist" | "bom", release?: number | null): string {
  const qs = release != null ? `format=csv&release=${encodeURIComponent(String(release))}` : "format=csv";
  return harnessUrl(id, harness, `/${kind}?${qs}`);
}

/** Where a harness's exchange package for NX downloads: a zip of JSON and CSV lists (D-H13). */
export function harnessNxUrl(id: string, harness: string, release?: number | null): string {
  const qs = release != null ? `format=zip&release=${encodeURIComponent(String(release))}` : "format=zip";
  return harnessUrl(id, harness, `/nx?${qs}`);
}

/** Where the EAIT ring-out, isolation, power/ΔV, and safe-to-mate test package downloads. */
export function eaitPackageUrl(id: string, format: "pdf" | "csv" | "json", release?: number | null): string {
  const params = new URLSearchParams({ format });
  if (release != null) params.set("release", String(release));
  return systemUrl(id, `/eait?${params.toString()}`);
}

/** Where the typed Firmware Hardware Manifest JSON downloads. */
export function firmwareManifestUrl(id: string, release?: number | null): string {
  const qs = release != null ? `?release=${encodeURIComponent(String(release))}` : "";
  return systemUrl(id, `/firmware-manifest${qs}`);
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
    ...(document.exports ?? []).map((e) => e.id),
    ...(document.harnesses ?? []).map((h) => h.id),
    ...(document.pathways ?? []).map((p) => p.id),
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

/** The ops that move items to new top-left corners (millimetres), keeping the rest of each item's layout. */
export function moveOps(document: SystemDocument, moves: Record<string, { x: number; y: number }>): Record<string, unknown>[] {
  const items = Object.fromEntries(Object.entries(moves).map(([id, at]) => [
    id, { ...document.layout?.[id], x: snap(at.x), y: snap(at.y) },
  ]));
  return [{ op: "set-layout", items }];
}

/** The op that stores a harness block's or package sheet's size, snapped to the grid; null drops it so the size follows the ports. */
export function resizeOps(document: SystemDocument, id: string, size: { w: number; h: number } | null): Record<string, unknown>[] {
  const { w: _w, h: _h, ...rest } = document.layout?.[id] ?? {};
  return [{ op: "set-layout", items: { [id]: size ? { ...rest, w: snap(size.w), h: snap(size.h) } : rest } }];
}

/** The op that draws a connector unfolded, or folds it again. */
export function unfoldOps(document: SystemDocument, occ: string, conn: string): Record<string, unknown>[] {
  const layout = document.layout?.[occ] ?? {};
  const unfolded = layout.unfolded ?? [];
  const next = unfolded.includes(conn) ? unfolded.filter((c) => c !== conn) : [...unfolded, conn];
  return [{ op: "set-layout", items: { [occ]: { ...layout, unfolded: next } } }];
}

/** An unused id with this prefix: m1, m2, … */
export function nextId(prefix: string, used: Set<string>): string {
  for (let n = 1; ; n += 1) {
    if (!used.has(`${prefix}${n}`)) return `${prefix}${n}`;
  }
}

/** An unused connection id: m1, m2, … */
export function newConnectionId(used: Set<string>): string {
  return nextId("m", used);
}

/** An unused logical connection id: link1, link2, … */
export function newLogicalConnectionId(used: Set<string>): string {
  return nextId("link", used);
}

function sameEnd(end: DocumentHarnessEnd, target: ConnectionEnd): boolean {
  return end.occ === target.occ && end.conn === target.conn && (end.subport ?? null) === (target.subport ?? null);
}

function nextInnerId(harness: DocumentHarness | null, extra: Set<string>, prefix: string): string {
  const used = new Set<string>(extra);
  if (harness) {
    for (const e of harness.ends) used.add(e.id);
    for (const n of harness.nodes) used.add(n.id);
    for (const b of harness.bundles) used.add(b.id);
    for (const w of harness.wires) used.add(w.id);
    for (const c of harness.cables ?? []) used.add(c.id);
    for (const r of harness.retiredIds ?? []) used.add(r);
  }
  const id = nextId(prefix, used);
  extra.add(id);
  return id;
}

/**
 * Atomic op batch that realizes a logical connection into a physical harness + bundle + wires
 * so it can be routed immediately in the 3D tab. Reuses an existing harness if one already binds
 * either endpoint (adding only missing ends, bundle, and wires).
 */
export function realizeLogicalOps(
  document: SystemDocument,
  connection: ViewConnection,
): { harnessId: string; bundleId: string | null; ops: Op[] } {
  const harnesses = document.harnesses ?? [];
  const endMatch = (h: DocumentHarness, target: ConnectionEnd) => h.ends.find((e) => sameEnd(e, target));
  const shared = harnesses.find((h) => endMatch(h, connection.a) && endMatch(h, connection.b))
    ?? harnesses.find((h) => endMatch(h, connection.a) || endMatch(h, connection.b))
    ?? null;

  const ops: Op[] = [];
  const extra = new Set<string>();
  let harnessId: string;
  if (shared) {
    harnessId = shared.id;
  } else {
    harnessId = nextId("h", usedIds(document));
    const names = new Set(harnesses.map((h) => h.name));
    const baseName = connection.requirements?.signalClass?.trim() || `H${harnesses.length + 1}`;
    const name = freeName(baseName, names);
    ops.push({ op: "add-harness", id: harnessId, name });
  }

  const endOp = (id: string, target: ConnectionEnd, side: "left" | "right"): Op => ({
    op: "add-harness-end",
    harness: harnessId,
    id,
    occ: target.occ,
    conn: target.conn,
    ...(target.subport ? { subport: target.subport } : {}),
    side,
  });

  const existingA = shared ? endMatch(shared, connection.a) : undefined;
  const existingB = shared ? endMatch(shared, connection.b) : undefined;
  const endA = existingA?.id ?? nextInnerId(shared, extra, "e");
  if (!existingA) ops.push(endOp(endA, connection.a, "left"));
  const endB = existingB?.id ?? nextInnerId(shared, extra, "e");
  if (!existingB) ops.push(endOp(endB, connection.b, "right"));

  const existingBundle = shared?.bundles.find(
    (b) => (b.a === endA && b.b === endB) || (b.a === endB && b.b === endA),
  );
  let bundleId: string | null = existingBundle?.id ?? null;
  if (!existingBundle) {
    bundleId = nextInnerId(shared, extra, "b");
    ops.push({ op: "add-bundle", harness: harnessId, id: bundleId, a: endA, b: endB });
  }

  const usedCavities = new Set<string>();
  for (const w of shared?.wires ?? []) {
    if (w.a.cavity) usedCavities.add(`${w.a.end}/${w.a.cavity}`);
    if (w.b.cavity) usedCavities.add(`${w.b.end}/${w.b.cavity}`);
  }
  for (const row of connection.pins) {
    const keyA = `${endA}/${row.a.number}`;
    const keyB = `${endB}/${row.b.number}`;
    if (usedCavities.has(keyA) || usedCavities.has(keyB)) continue;
    usedCavities.add(keyA);
    usedCavities.add(keyB);
    const wireId = nextInnerId(shared, extra, "w");
    ops.push({
      op: "add-wire",
      harness: harnessId,
      id: wireId,
      a: { end: endA, cavity: row.a.number },
      b: { end: endB, cavity: row.b.number },
    });
  }

  return { harnessId, bundleId, ops };
}

/** A connector's selection key: `occ/conn` (ids never hold '/'). */
export function connectorKey(occ: string, conn: string): string {
  return `${occ}/${conn}`;
}

/** `name`, or `name 2`, `name 3`, … when another occurrence already shows it. */
export function freeName(name: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  if (!used.has(name)) return name;
  // A name that already ends in a number counts on from it: "OBC 2" → "OBC 3".
  const numbered = /^(.*\S) (\d+)$/.exec(name);
  const base = numbered ? numbered[1] : name;
  for (let n = numbered ? Number(numbered[2]) + 1 : 2; ; n += 1) {
    if (!used.has(`${base} ${n}`)) return `${base} ${n}`;
  }
}

/** The ops that place an addable at a point on the sheet (millimetres); a copy gets a numbered name. */
export function placeOps(item: SystemAddable, id: string, at: { x: number; y: number },
  taken: Iterable<string> = []): Record<string, unknown>[] {
  return [
    { op: "add-occurrence", id, name: freeName(item.name, taken), kind: item.kind, source: item.source },
    { op: "set-layout", items: { [id]: { x: snap(at.x), y: snap(at.y) } } },
  ];
}
