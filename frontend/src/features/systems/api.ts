import { fetchChecked, fetchJson } from "@/lib/api";

export type OccurrenceKind = "board" | "device" | "package";
/** A mate joins two boards directly; a link is what a harness will carry. */
export type ConnectionKind = "mate" | "link";

/** One edit to a system's document, as `POST /systems/{id}/ops` takes it. */
export type Op = { op: string } & Record<string, unknown>;

interface LatestRevision { number: number; label: string; exportedAt: string }

export interface SystemSummary {
  id: string;
  etag: string;
  name: string;
  folderId: string | null;
  latestRevision: LatestRevision | null;
  /** The design differs from `latestRevision`; moving blocks does not count. */
  unexportedChanges: boolean;
  createdBy: string;
  createdAt: string;
  updatedBy: string;
  updatedAt: string;
}

export interface Source {
  projectId?: string;
  commit?: string;
  follow?: boolean;
  componentId?: string;
  revisionId?: string;
  systemId?: string;
  revision?: number;
}

/** A pin as its maker lists it. */
export interface TypedPin { number: string; name?: string; /** The unit's pins with the same label, on any connector, are one net inside it. */ joined?: string; /** To be left open. */ noConnect?: boolean }
/** A connector of a device with no catalog part; its pins are numbered from 1 unless `pins` lists all of them. */
export interface TypedConnector { name: string; pinCount: number; pins?: TypedPin[]; part?: string; /** Where it is on the device's shape. */ at?: Spot }
/** A point on a shape and the way it faces, in the thing's own frame. */
export interface Spot { pointMm: [number, number, number]; normal: [number, number, number] }
interface DocumentOccurrence { id: string; name: string; kind: OccurrenceKind; source: Source; /** A device's own, when it has no catalog part. */ connectors?: TypedConnector[] }

/** One end of a connection: a connector, or a named group of its pins. */
export interface ConnectionEnd { occ: string; conn: string; subport?: string | null }

/** A side of a stack-through connector. */
export type Face = "top" | "bottom";
/** The sides a mate takes, where its connectors are stack-through. */
export interface Faces { a?: Face; b?: Face }
/** How a connector mounts when a board plugs into each side of it. */
export const STACK_THROUGH = "stack-through";

export type Mapping = { kind: "by-number" } | { kind: "pin-map"; pinMap: Record<string, string> };

export interface DocumentConnection {
  id: string;
  kind: ConnectionKind;
  a: ConnectionEnd;
  b: ConnectionEnd;
  mapping?: Mapping;
  /** The patch connectors a link goes through, from `a`. */
  through?: Through[];
  /** A link used only on the test bench. */
  testOnly?: boolean;
  faces?: Faces;
  /** The space between a mate's boards, where someone set it. */
  gapMm?: number;
}

export type Half = "a" | "b";
/** `half` faces the link's `a` end. */
export interface Through { patch: string; half: Half }
/** A link, or the part of it between two patch connectors; without `from` or `to`, from or to the link's own end. */
export interface Stretch { link: string; from?: string; to?: string }
type PatchKind = "plug-socket" | "feed-through";
export type Mounting = "loose" | "panel";
/** Where harnesses plug into each other. Each pin holds the link pins it carries, by their number at the link's `a`. */
export interface DocumentPatch {
  id: string;
  name: string;
  kind?: PatchKind;
  mounting?: Mounting;
  /** Where half `a`'s harness plugs in, on its shape. */
  at?: Spot;
  pinCount: number;
  /** What it was put in: the items that went to the other harness, by the ids they had, and the lengths known of what it cut. */
  cut?: { harness: string; other: string; items?: string[]; lengths?: Record<string, number> };
  /** A feed-through's; the halves of a plug and socket belong to the harnesses. */
  part?: string;
  pins?: Record<string, { link: string; pin: string }[]>;
}
/** A feed-through that takes the wear of a connector it sits on. */
interface Saver { part?: string }

export interface DocumentSubport { id: string; occ: string; conn: string; name: string; pins: string[] }
interface DocumentExport { id: string; name: string; end: ConnectionEnd }
interface AcceptedFinding { key: string; note: string; by: string; at: string; fingerprint?: string }

/** A place on the sheet a line runs through, and which way it goes there. */
export interface Via { x: number; y: number; along: "x" | "y" }

/** Where a block sits on the sheet, and its connectors drawn pin by pin. In a harness, `lx`, `ly` is the place in its layout
 *  and `turn` a bundle's angle to scale, in degrees. */
export interface ItemLayout {
  x?: number;
  y?: number;
  unfolded?: string[];
  lx?: number;
  ly?: number;
  turn?: number;
  /** What a mate's or link's line runs through, where someone moved it. */
  route?: Via[];
  /** Where a block's connectors are in the wiring of all harnesses. */
  wiring?: Record<string, { x: number; y: number }>;
}

export type HarnessList = "ends" | "nodes" | "bundles" | "wires" | "cables";
/** Any other part that goes with an end or a bundle; one when no quantity is given. */
export interface OtherPart { part?: string; quantity?: number }
export interface Fitting { kind: string; part?: string; lengthMm?: number }
interface HarnessDefaults { awg?: number; /** In place of `awg`. */ mm2?: number; part?: string; odMm?: number; endAllowanceMm?: number; bendRatio?: number }
export type EndKind = "connector" | "patch" | "terminal" | "lead";
export type NodeKind = "branch" | "splice" | "resistor" | "diode" | "fuse";

/** Where wires finish. `connector` and `patch` ends come with the harness's links. */
/** How wires finish on a board or device without a housing that mates it. */
export type Finish = "ring" | "spade" | "ferrule" | "solder" | "prewired";
export interface HarnessEnd {
  id: string;
  kind: EndKind;
  label?: string;
  occ?: string;
  conn?: string;
  /** The patch connector it plugs into, and on which half. */
  patch?: string;
  half?: Half;
  /** Absent for a housing. With one, `contacts` are terminals or ferrules. */
  finish?: Finish;
  part?: string;
  /** Contacts and seals to choose from by wire size. */
  contacts?: string[];
  seals?: string[];
  plug?: string;
  accessories?: Fitting[];
  parts?: OtherPart[];
  /** What a cavity takes instead of the choice by size. */
  cavities?: Record<string, { finish?: Finish; contact?: string; seal?: string }>;
  /** What its wires take unless they say otherwise. */
  lengths?: OwnLengths;
}
export interface HarnessNode { id: string; kind: NodeKind; label?: string; part?: string; /** The fuse itself, where `part` is its holder. */ fuse?: string; value?: string; /** Where someone put it in 3D. */ at?: Point3; coverings?: Fitting[] }
/** The CAD design a length came from. */
export interface Measured { tool: string; design: string }
export interface Bundle { id: string; a: string; b: string; label?: string; lengthMm?: number; measured?: Measured; /** The length is a share of another, not measured or typed. */ estimated?: boolean; /** Where it runs in 3D as it was shaped in CAD; a view has it in `run`. */ path?: Point3[]; /** What someone had it run through in Prism's 3D view, without its ends. */ points?: Point3[]; /** The CAD path those were given on, by the `pathId` its run had. */ replaces?: string; coverings?: Fitting[]; parts?: OtherPart[] }

/** One end of a wire: a cavity, a side of a part, or for a shield the backshell. */
/** Typed in place of the catalog's or the harness's, mm. */
export interface OwnLengths { stripMm?: number; insertionMm?: number; entryMm?: number; extraMm?: number }
export interface WireEnd { at: string; cavity?: string; land?: "backshell" | "open"; /** They stay behind when the wire moves. */ lengths?: OwnLengths }
export interface Wire {
  id: string;
  a: WireEnd;
  b: WireEnd;
  label?: string;
  awg?: number;
  /** In place of `awg`, never with it. */
  mm2?: number;
  part?: string;
  odMm?: number;
  color?: string;
  stripe?: string;
  markers?: string[];
  lengthMm?: number;
  cable?: string;
  /** Its core in the cable; `S` is the shield. */
  core?: string;
  twist?: string;
  shared?: boolean;
  note?: string;
}
export interface Cable { id: string; kind: "cable" | "twist"; label?: string; part?: string; shielded?: boolean; /** Bought ready-made, with its connectors. */ bought?: boolean; odMm?: number }

/** What the finished harness is ordered and filed under. Its revision is not the system's. */
export interface HarnessNumber { partNumber?: string; partRevision?: string }
/** An instruction for the workshop, about the items it names. */
export interface HarnessNote { text: string; at?: string[] }
/** A picture printed with the notes; `file` is its name among the system's. */
export interface HarnessPicture { file: string; caption?: string; at?: string[] }
/** What a harness says of itself beside its items. */
export interface HarnessAbout extends HarnessNumber { notes?: HarnessNote[]; pictures?: HarnessPicture[] }

export interface DocumentHarness extends HarnessAbout {
  id: string;
  name: string;
  links: Stretch[];
  defaults?: HarnessDefaults;
  ends?: HarnessEnd[];
  nodes?: HarnessNode[];
  bundles?: Bundle[];
  wires?: Wire[];
  cables?: Cable[];
}

/** Lists the server leaves out while empty. */
/** Where something's frame sits in the one that holds it, mm. The rotation is a unit quaternion, x, y, z, w. */
export interface Pose { translationMm: [number, number, number]; rotation: [number, number, number, number] }
export interface Bounds { minMm: [number, number, number]; maxMm: [number, number, number] }
export interface Body { id: string; name: string; model: string }

/** A deck, or another part of the whole that things are in. */
export interface DocumentSection { id: string; name: string }
export type AssemblyUse = "section" | "board" | "device" | "patch" | "model";
/** The mechanical team's CAD file, and what each part name in it is used as. */
export interface SystemAssembly { file: string; name: string; marks?: Record<string, AssemblyUse> }
/** The part of the assembly something is, and where that was when it was last taken. */
export interface AssemblyPart { path: string; at: Pose; model?: string }

export interface SystemDocument {
  occurrences?: DocumentOccurrence[];
  connections?: DocumentConnection[];
  subports?: DocumentSubport[];
  exports?: DocumentExport[];
  dismissedSuggestions?: string[];
  dismissedSubportSuggestions?: string[];
  acceptedFindings?: AcceptedFinding[];
  harnesses?: DocumentHarness[];
  patches?: DocumentPatch[];
  /** `occurrence/connector`, or a patch connector's id → its saver. */
  savers?: Record<string, Saver>;
  /** Connectors the system itself says are stack-through, as `occ/conn`. */
  stackThrough?: string[];
  /** Harness → letters → the last number given out; numbers are never used again. */
  harnessNumbers?: Record<string, Record<string, number>>;
  layout?: Record<string, ItemLayout>;
  /** Parts that are only a 3D model. */
  bodies?: Body[];
  sections?: DocumentSection[];
  /** Occurrence, body or patch connector → its section. */
  inSection?: Record<string, string>;
  assembly?: SystemAssembly;
  assemblyParts?: Record<string, AssemblyPart>;
  /** Where someone, or CAD, put things in 3D. */
  poses?: Record<string, Pose & { measured?: Measured }>;
  retiredIds?: string[];
}

export interface SystemRecord extends SystemSummary { document: SystemDocument }

export interface ViewPin { number: string; name: string | null; type: string | null; net: string | null }

/** `componentId` is null for a part the catalog does not have. */
export interface ViewPart { componentId: string | null; mpn: string; name: string | null; manufacturer: string | null }

export interface ViewConnector {
  name: string;
  mpn: string | null;
  mount: string | null;
  pinCount: number;
  part: ViewPart | null;
  pins: ViewPin[];
}

export interface ViewOccurrence extends Omit<DocumentOccurrence, "connectors"> { status: string; connectors: ViewConnector[] }

interface PairData {
  matedGapMm: number | null;
  matedGapTolMm: number | null;
  keyRelation: string | null;
}

export interface ViewConnection extends Omit<DocumentConnection, "mapping"> {
  /** `mapped`, `partial`, `unmapped`, or `pending` until the engine has derived it. */
  status: string;
  basis: string | null;
  pair: PairData | null;
  pins: { a: ViewPin; b: ViewPin; net: string }[];
  unpaired: { side: "a" | "b"; pin: ViewPin }[];
  /** Free pins whose nets have the same name on both sides, for the author to accept. */
  /** Left out by the engine when there are none; `fitView` fills it in. */
  proposed: { a: ViewPin; b: ViewPin }[];
  /** The harnesses that carry a link. */
  harnesses: string[];
  /** The link's way, stretch by stretch, with how many of its mapped pins go there and have a wire. */
  stretches: { from: string | null; to: string | null; harness: string | null; pins: number; wired: number }[];
  /** Mapped pins wired from end to end. */
  wired: number;
}

export interface EndPin {
  number: string;
  name: string | null;
  net: string | null;
  /** Its board keeps it unconnected. */
  reserved: boolean;
  wires: string[];
  contact: string | null;
  seal: string | null;
  plug: string | null;
  /** What was chosen without knowing that it fits the wire. */
  unchecked?: ("contact" | "seal")[];
}
/** Where a connector is in 3D, and what says so. */
export interface Seat { pointMm: Point3; normal: Point3; source: "catalog" | "marked" | "body" | "pads"; /** Where each contact is, by number. */ pins?: Record<string, Point3>; /** On a harness's end: the body of its connector. */ housing?: Housing }
/** About as big as what it mates needs. `key` runs along its rows towards pin 1; the size is along them, across them and out. */
export interface Housing { atMm: Point3; key: Point3; sizeMm: Point3 }
export type Point3 = [number, number, number];
/** A bundle in 3D: points from its `a` end, and what runs in it by its cross section. */
interface BundleRun { points: Point3[]; source: "cad" | "shaped" | "estimated"; /** What tells its CAD path from any other. */ pathId?: string; diameterMm: number; section: { id: string; x: number; y: number; d: number }[] }
/** Parts that finish a harness on a connector together, by MPN. */
export interface PartSet { name: string; default?: boolean; housing?: string | null; contacts?: string[]; seals?: string[]; plug?: string | null; backshell?: string | null }
/** The wires a part is bought with; `to` is the pin of a ready-made cable's other connector. */
export interface PinoutWire { pin: string; to?: string | null; color?: string | null; stripe?: string | null; awg?: number | null; mm2?: number | null }
export interface Pinout { lengthMm?: number | null; wires: PinoutWire[] }
export interface ViewEnd extends HarnessEnd { /** Null while nothing says where it is. */ at: Seat | null; designator: string; name: string | null; assembly: number; /** The harness that brings the housing both share, when it is not this one. */ housingIn?: string; /** The ready-made cable it is a connector of. */ comesWith?: string; /** The wires its part is bought with, when it is pre-wired. */ pinout?: Pinout; pins: EndPin[]; proposedParts: ViewPart[]; /** What a device's maker lists for its mating part, while none is chosen. */ proposedContacts: ViewPart[]; proposedBackshell: ViewPart | null; /** The catalog's part sets for what it mates, while it has no parts. */ proposedSets?: PartSet[]; /** What its wires take unless they say otherwise. */ wireLengths: EndLengths }
export interface ViewNode extends HarnessNode { designator: string; assembly: number }
export interface ViewBundle extends Bundle { designator: string; wires: string[]; diameterMm: number | null; minBendMm: number | null; /** Null while an end has no place. */ run: BundleRun | null }
/** One length at the end of a wire. `mm` is null while nobody has said, and then counts as nothing. */
export interface LengthTerm { mm: number | null; /** `part` without `from` stands for several contacts. */ basis: "wire" | "end" | "part" | "harness" | null; /** The MPN it is from. */ from?: string; /** What it would be without the length someone typed. */ given?: number; /** The MPN the catalog has no such length for. */ missing?: string }
/** Each is absent where there is nothing to have one. */
export interface EndLengths { strip?: LengthTerm; insertion?: LengthTerm; entry?: LengthTerm; extra?: LengthTerm }
export interface ViewWire extends Wire {
  designator: string;
  signal: string | null;
  net: string | null;
  /** The size it takes: its own, its part's or the harness's. */
  gauge: number | null;
  /** The same where it is in mm², and then `gauge` is null. */
  sizeMm2: number | null;
  cutFrom: string | null;
  diameterMm: number | null;
  cutMm: number | null;
  /** What a cut that follows the bundles is made of. */
  lengths: { bundlesMm: number | null; a: EndLengths; b: EndLengths };
  /** The pre-wired connector or ready-made cable it is bought with. */
  comesWith?: string;
  lengthBasis: "bought" | "typed" | "bundles" | null;
  route: string[];
  assembly: number;
}
export interface ViewCable extends Cable { designator: string; wires: string[]; cutMm: number | null; /** The wires its part is bought with, when it is ready-made. */ pinout?: Pinout }
export interface ProposedWire { a: WireEnd; b: WireEnd; link: string; basis: "link" | "name" | "number"; signal: string | null }
export interface BomLine {
  kind: string;
  mpn: string | null;
  manufacturer: string | null;
  description: string | null;
  quantity: number;
  lengthMm: number | null;
  unknownLengths: number;
  items: string[];
}
/** `id` is the item's in its harness, or in the system: a patch connector's, or `occ/conn`. */
export interface BomItem { id: string; name: string }
export interface BomUse {
  /** Null for a feed-through or connector saver, which no harness brings. */
  harness: string | null;
  quantity: number;
  lengthMm: number | null;
  unknownLengths: number;
  items: BomItem[];
}
/** One thing to buy or cut for the whole system. */
export interface SystemBomLine extends Omit<BomLine, "items"> { uses: BomUse[] }

interface ViewPatchPin { number: string; on: { link: string; pin: string }[]; net: string | null; a: string[]; b: string[] }
export interface ViewPatch extends Omit<DocumentPatch, "pins" | "part"> {
  kind: PatchKind;
  mounting: Mounting;
  part: string | null;
  /** The harnesses on half `a`, then on `b`. */
  harnesses: [string[], string[]];
  pins: ViewPatchPin[];
}

/** A harness with what follows from it. */
export interface ViewHarness extends HarnessAbout {
  id: string;
  name: string;
  links: Stretch[];
  defaults: HarnessDefaults;
  ends: ViewEnd[];
  nodes: ViewNode[];
  bundles: ViewBundle[];
  wires: ViewWire[];
  cables: ViewCable[];
  proposed: ProposedWire[];
  bom: BomLine[];
}

/** A pin whose net the schematic and the PCB do not agree on; null and empty are unconnected. */
export interface PinNets { number: string; schematic: string | null; pcb: string[] }

export interface ViewFinding {
  key: string;
  code: string;
  severity: "error" | "warning" | "info";
  message: string;
  items: string[];
  /** The pins it counts, when they can be listed. */
  pins?: PinNets[];
  accepted: unknown;
  fingerprint?: string | null;
  /** What resolves it, when one step does. */
  action?: { kind: string; label?: string; ops?: Op[] } | null;
}

interface MateSuggestion {
  key: string;
  a: ConnectionEnd;
  b: ConnectionEnd;
  ambiguous: boolean;
  /** How many compared nets have the same name on both sides. */
  nets: { agree: number; compared: number };
}

interface SubportSuggestion {
  key: string;
  occ: string;
  conn: string;
  name: string;
  pins: string[];
  accept: Op;
}

export interface SystemView {
  etag: string;
  status: "ready" | "pending";
  retryAfterSeconds: number | null;
  occurrences: ViewOccurrence[];
  /** Where each thing sits in the system. */
  places: (Pose & { id: string })[];
  connections: ViewConnection[];
  harnesses: ViewHarness[];
  patches: ViewPatch[];
  /** Every harness's parts together, then feed-throughs and connector savers. */
  bom: SystemBomLine[];
  exports: unknown[];
  subportSuggestions: SubportSuggestion[];
  suggestions: MateSuggestion[];
  findings: ViewFinding[];
  counts: Record<string, number>;
}

interface SystemPart { reference: string; value: string; mpn: string | null; pins: number }
export interface SystemAddable { kind: OccurrenceKind; name: string; detail: string | null; source: Source | null }
interface SystemRevision { number: number; label: string; exportedBy: string; exportedAt: string }

/** Where a trace starts: a board's net, or a connector and pin. `at` is occurrence ids joined by `/`. */
/** `item` is a wire or patch connector pin instead (`h1/w7`, `pc1/12`), in the package `at` when it is in one. */
export interface TraceStart { at: string; net?: string | null; conn?: string | null; pin?: string | null; item?: string | null }

interface NetHit { start: TraceStart; label: string; board: string[]; names: string[]; boards: number; pins: number }

/** `path` is the package a connection is drawn in; empty on this sheet. */
interface TraceConnection {
  id: string;
  kind: ConnectionKind | "harness";
  path: string;
  /** The harnesses that carry it, each with the designators of the wires and parts crossed. */
  harnesses: { id: string; name: string; wires: string[]; parts: string[] }[];
  /** The patch connectors gone through, by name. */
  patches: string[];
}

export interface TraceStop {
  reason: "unconnected" | "unmapped" | "exported" | "restricted" | "pending" | "failed" | "missing"
    | "unwired" | "loose" | "part";
  at: string | null;
}

export interface TracePin {
  conn: string;
  number: string;
  name?: string | null;
  /** The schematic's net, when the copper has the pin on another. */
  schematicNet: string | null;
  to: { segment: number; conn: string; number: string; connection: TraceConnection }[];
  stop: TraceStop | null;
}

interface TracePart { ref: string; value: string | null; mpn: string | null; dnp: boolean; pins: { number: string; name: string | null }[] }
/** A two-pin part a trace can go on through, on the board or in a `harness`; `segment` once it has. */
interface TraceSeries {
  id: string;
  ref: string;
  value: string | null;
  dnp: boolean;
  net: string;
  harness: string | null;
  segment: number | null;
}

/** One net on one board. */
export interface TraceSegment {
  at: string;
  name: string;
  source: Source;
  within: { name: string; revision: number | null }[];
  net: string | null;
  from: {
    segment: number;
    connection: TraceConnection | null;
    part: string | null;
    a: { conn: string; number: string };
    b: { conn: string; number: string };
    pins: number;
  } | null;
  pins: TracePin[];
  parts: TracePart[];
  series: TraceSeries[];
}

interface Derived { status: "ready" | "pending"; retryAfterSeconds: number | null }
export interface SystemTrace extends Derived { names: string[]; segments: TraceSegment[] }
export interface SystemPlacement { systemId: string; system: string; at: string; path: string[] }

interface PinChange { pin: string; from: string | null; to: string | null }

export interface ConnectorChange {
  name: string;
  pinsAdded: string[];
  pinsRemoved: string[];
  pinsRenamed: PinChange[];
  netsChanged: PinChange[];
  /** Absent when none did. */
  pinTypesChanged?: PinChange[];
  /** What a unit joins a pin to inside it; absent when nothing changed. */
  pinJoinsChanged?: PinChange[];
  mpnChanged: { from: string | null; to: string | null } | null;
  /** Do not populate; absent when it did not change. */
  dnpChanged?: { from: boolean; to: boolean };
  datumMoved: boolean;
}

/** A newer version of something placed: what it changes, what that touches, and the op that takes it. */
export interface SystemChange {
  occurrence: string;
  name: string;
  kind: OccurrenceKind;
  from: Source;
  to: Source;
  status: string;
  detail: string | null;
  interface: { connectorsAdded: string[]; connectorsRemoved: string[]; connectorsChanged: ConnectorChange[] };
  connections: string[];
  exports: string[];
  delta: {
    findings: { raised: ViewFinding[]; cleared: string[] };
    connections: { id: string; before: string | null; after: string | null }[];
    counts: { before: Record<string, number>; after: Record<string, number> };
  };
  accept: Op;
}

const at = (id: string, path = "") => `/api/systems/${encodeURIComponent(id)}${path}`;
const send = (method: string, body?: unknown, etag?: string): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json", ...(etag ? { "If-Match": etag } : {}) },
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

export const SYSTEMS_KEY = ["systems", "list"] as const;

export function listSystems(signal?: AbortSignal): Promise<{ items: SystemSummary[] }> {
  return fetchJson("/api/systems", { signal }, "Could not load systems");
}

export function createSystem(name: string, folderId: string | null): Promise<SystemRecord> {
  return fetchJson("/api/systems", send("POST", { name, folderId }), "Could not create the system");
}

export function readSystem(id: string, signal?: AbortSignal): Promise<SystemRecord> {
  return fetchJson(at(id), { signal }, "Could not load the system");
}

export function applyOps(id: string, etag: string, ops: Op[]): Promise<SystemRecord> {
  return fetchJson(at(id, "/ops"), send("POST", { ops }, etag), "Could not save");
}

export function readView(id: string, signal?: AbortSignal): Promise<SystemView> {
  return fetchJson(at(id, "/view"), { signal }, "Could not load the boards");
}

export function searchNets(id: string, q: string, signal?: AbortSignal): Promise<Derived & { nets: NetHit[]; total: number }> {
  return fetchJson(at(id, `/nets?${new URLSearchParams({ q })}`), { signal }, "Could not search nets");
}

/** `query` is the trace's part of the page's URL, which the API takes as it is. */
export function readTrace(id: string, query: string, signal?: AbortSignal): Promise<SystemTrace> {
  return fetchJson(at(id, `/trace?${query}`), { signal }, "Could not trace the net");
}

export function listPlacements(project: string, signal?: AbortSignal): Promise<{ items: SystemPlacement[] }> {
  return fetchJson(`/api/systems/placements?${new URLSearchParams({ project })}`, { signal }, "Could not load systems");
}

export function readChanges(id: string, signal?: AbortSignal): Promise<{ changes: SystemChange[] }> {
  return fetchJson(at(id, "/changes"), { signal }, "Could not check for changes");
}

export function listParts(id: string, occ: string, signal?: AbortSignal): Promise<{ status: string; items: SystemPart[] }> {
  return fetchJson(at(id, `/occurrences/${encodeURIComponent(occ)}/parts`), { signal }, "Could not load parts");
}

export function listRevisions(id: string, signal?: AbortSignal): Promise<{ items: SystemRevision[] }> {
  return fetchJson(at(id, "/revisions"), { signal }, "Could not load revisions");
}

export function exportSystem(id: string, etag: string, label: string): Promise<SystemRevision & { created: boolean }> {
  return fetchJson(at(id, "/revisions"), send("POST", { label }, etag), "Could not export");
}

export function searchAddables(query: string, system: string, signal?: AbortSignal): Promise<{ items: SystemAddable[] }> {
  return fetchJson(`/api/systems/addables?${new URLSearchParams({ q: query, system })}`, { signal }, "Could not search");
}

export function connectorKey(occ: string, conn: string): string {
  return `${occ}/${conn}`;
}

/** Sheet positions sit on KiCad's 50 mil grid. */
export function snap(value: number): number {
  return Math.round((Math.round(value / 1.27) * 1.27) * 1000) / 1000;
}

/** Every id the system uses or has used. */
export function usedIds(document: SystemDocument): Set<string> {
  return new Set([
    ...[document.occurrences, document.connections, document.subports, document.exports, document.harnesses, document.patches, document.bodies, document.sections].flatMap((l) => (l ?? []).map((x) => x.id)),
    ...(document.retiredIds ?? []),
  ]);
}

export function nextId(prefix: string, used: ReadonlySet<string>): string {
  for (let n = 1; ; n += 1) if (!used.has(`${prefix}${n}`)) return `${prefix}${n}`;
}

/** `name`, or `name 2`, `name 3`… when it is taken. */
export function freeName(name: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  if (!used.has(name)) return name;
  for (let n = 2; ; n += 1) if (!used.has(`${name} ${n}`)) return `${name} ${n}`;
}

/** The id of a new block: its name, simply written. */
export function blockId(name: string, fallback: string, used: ReadonlySet<string>): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^[^a-z]+|-+$/g, "").slice(0, 40) || fallback;
  return used.has(base) ? nextId(`${base}-`, used) : base;
}

/** When something was done, to the minute. */
export const when = (at: string) => new Date(at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

/** What a problem says. The engine names connections by id; people read M3, L12. */
export const readable = (f: Pick<ViewFinding, "message">) => f.message.replace(/^([ml]\d+)(?=:)/, (id) => connectionName(id));

/** A net's name as people know it: KiCad stores `A/B` as `A{slash}B`. For showing only, nets are matched as stored. */
const ESCAPES: Record<string, string> = { slash: "/", backslash: "\\", space: " ", lt: "<", gt: ">", colon: ":" };
export const spelt = (net: string) => (net.includes("{") ? net.replace(/\{(\w+)\}/g, (all, token: string) => ESCAPES[token] ?? all) : net);

/** A mate or link as people see it: M3, L12. */
export function connectionName(id: string): string {
  return id.toUpperCase();
}

/** Sheets to join, or one as large as the harness. */
export type FormboardPaper = "a4" | "a3" | "single";
export type LabelKind = "connectors" | "bundles" | "wires";
interface OutputOptions { paper?: FormboardPaper; label?: LabelKind[]; label_size?: "small" | "large"; to_scale?: boolean }
export type HarnessOutput = "drawing.pdf" | "formboard.pdf" | "labels.pdf" | "labels.csv" | "continuity.pdf" | "continuity.csv" | "wires.csv" | "connectors.csv" | "bom.csv" | "matings.csv" | "cut-list.csv" | "tester.csv" | "all.zip";

/** Save a harness's file, or without `harness` the system's: from a revision, or from the working copy as a draft. Gives
 * what a ZIP of all files had to go without. */
export async function downloadHarnessOutput(systemId: string, harness: string | null, output: HarnessOutput, revision: number | null, options: OutputOptions = {}): Promise<string[]> {
  const query = new URLSearchParams(revision === null ? {} : { revision: String(revision) });
  for (const [key, value] of Object.entries(options)) for (const one of [value].flat()) query.append(key, String(one));
  const response = await fetchChecked(`/api/systems/${encodeURIComponent(systemId)}${harness === null ? "" : `/harnesses/${encodeURIComponent(harness)}`}/${output}${query.size ? `?${query}` : ""}`);
  const href = URL.createObjectURL(await response.blob());
  const anchor = window.document.createElement("a");
  anchor.href = href;
  anchor.download = /filename="([^"]+)"/.exec(response.headers.get("Content-Disposition") ?? "")?.[1] ?? output;
  anchor.click();
  URL.revokeObjectURL(href);
  return response.headers.get("X-Left-Out")?.split(", ") ?? [];
}

export interface CadBundle {
  bundle: string;
  /** `changed` also covers a bundle with no length yet; `missing` has no route named after it. */
  state: "same" | "changed" | "broken" | "ambiguous" | "missing";
  lengthMm: number | null;
  odMm: number | null;
  path: Point3[];
  reason: string | null;
}

interface CadLinkInfo { tool: string; design: string; live: boolean; seenAt: string; linkedBy: string; /** It may draw in the design, and not only read it. */ draws?: boolean }

/** A bundle as it is drawn in CAD; `from` says how much of which bundles it is made of. */
export interface CadShaped {
  /** The bundle it is, or is most of; null for a new one. */
  id: string | null;
  a: string;
  b: string;
  lengthMm: number | null;
  from: { bundle: string; share: number }[];
  /** Where it runs, from `a`; null while the design does not say. */
  path: Point3[] | null;
  kept: boolean;
}

/** How the harness branches in CAD. New branches are `new1`, `new2`, … */
interface CadShape {
  state: "same" | "proposed" | "behind" | "held";
  reason: string | null;
  point: string | null;
  bundles: CadShaped[];
}

/** A harness against the CAD design it is routed in. */
export interface HarnessCad {
  link: CadLinkInfo | null;
  bundles: CadBundle[];
  unmatched: string[];
  shape: CadShape | null;
  /** Bundles the design is still to draw anew as Prism has them. */
  keep?: string[];
  /** Bundles shaped here and in the design, where someone has to choose. */
  clashes?: string[];
}

export const readHarnessCad = (systemId: string, harness: string, signal?: AbortSignal) =>
  fetchJson<HarnessCad>(`/api/systems/${encodeURIComponent(systemId)}/harnesses/${encodeURIComponent(harness)}/cad`, { signal });
/** The linked design draws these bundles anew as Prism has them, over what someone shaped there; or, not to `keep` them, no longer does. */
export const keepHarnessPath = (systemId: string, harness: string, bundles: string[], keep = true) =>
  fetchJson<HarnessCad>(`/api/systems/${encodeURIComponent(systemId)}/harnesses/${encodeURIComponent(harness)}/cad/keep`, send("POST", { bundles, keep }), "Could not reach the CAD link");

export interface SystemModel { key: string; name: string; kind: "step" | "glb"; up: "y" | "z"; boundsMm: Bounds; url: string }

/** A part in a CAD assembly's file. `anchor` is where its first part with a shape is. */
export interface AssemblyPlacement extends Pose { path: string; name: string; /** What holds it, by its place in the list. */ parent: number | null; anchor: Pose; children: number; shape: boolean }
export interface AssemblyReview { id: string; state: "same" | "moved" | "renamed" | "unclear" | "gone"; path: string | null; at: Pose | null; pose: Pose | null; candidates: string[] }
/** A CAD assembly's file against the system. `added` are parts whose name has a use, that nothing is taken from. */
export interface AssemblyFile { key: string; name: string; placements: AssemblyPlacement[]; parts: AssemblyReview[]; added: string[] }

export const addAssembly = (id: string, file: File) =>
  fetchJson<{ key: string; name: string }>(at(id, `/assemblies?name=${encodeURIComponent(file.name)}`), { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: file }, "Could not read the file");
export const readNewestAssembly = (id: string, signal?: AbortSignal) => fetchJson<{ newest: { key: string; name: string } | null }>(at(id, "/assemblies"), { signal }, "Could not load the assembly");
export const readAssembly = (id: string, key: string, signal?: AbortSignal) => fetchJson<AssemblyFile>(at(id, `/assemblies/${key}`), { signal }, "Could not load the assembly");
export const cutModels = (id: string, key: string, paths: string[]) =>
  fetchJson<{ items: { path: string; model: SystemModel | null; reason: string | null }[] }>(at(id, `/assemblies/${key}/models`), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paths }) }, "Could not read the shapes");

export interface Sheet { name: string; rows: string[][] }

/** The sheets of an Excel file as rows of text. */
export const readSpreadsheet = async (file: File): Promise<Sheet[]> =>
  (await fetchJson<{ sheets: Sheet[] }>("/api/systems/spreadsheet", { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: file }, "Could not read the spreadsheet")).sheets;

/** One thing the 3D view draws. `path` is its ids from the system down; a board's zero is halfway through it. */
export interface SceneItem extends Pose {
  path: string;
  parent: string | null;
  kind: OccurrenceKind | "body" | "patch";
  name: string;
  source: "set" | "mate" | "unplaced";
  boundsMm: Bounds | null;
  measured: Measured | null;
  restricted: boolean;
  asset: string | null;
  model: SystemModel | null;
  /** A package whose contents are listed too. */
  opened: boolean;
}
interface SceneAsset { id: string; status: "ready" | "building" | "failed"; bundleUrl: string | null }
/** A harness inside an opened package, whose contacts are places and not names. */
export interface SceneHarness {
  /** The package: occurrence ids joined by `/`. */
  at: string;
  id: string;
  name: string;
  ends: { id: string; occ: string | null; at: Pick<Seat, "pointMm" | "normal" | "housing"> | null }[];
  bundles: { id: string; a: string; b: string; lengthMm: number | null; coverings: Fitting[] | null; run: BundleRun | null }[];
  nodes: { id: string; kind: NodeKind; coverings: Fitting[] | null }[];
  cables: { id: string; kind: Cable["kind"]; shielded: boolean | null }[];
  wires: { id: string; color: string | null; stripe: string | null; cable: string | null; core: string | null; twist: string | null; ends: { at: string; pointMm: Point3 | null }[] }[];
}
export interface SystemScene extends Derived { etag: string; items: SceneItem[]; assets: SceneAsset[]; harnesses: SceneHarness[]; /** Harness connectors with a 3D model, by `harness` as it is drawn. */ mates: SceneMate[] }
/** `matrixMm` takes the model to its mating frame: zero on the face, Z the way it mates, pin 1 at -X. */
export interface SceneMate { harness: string; end: string; model: SystemModel; matrixMm: number[] }

/** Something in the linked design; `id` is not in the system for a part of the design's own. */
export interface CadPlace extends Pose { id: string; name: string; model: SystemModel | null }
export interface SystemCad { link: CadLinkInfo | null; /** The edit the design has caught up with. */ caughtUp: string | null; items: CadPlace[]; /** Harnesses with a design open now, each with a key that changes when it does. */ harnesses: Record<string, string> }

export const readScene = (id: string, signal?: AbortSignal) => fetchJson<SystemScene>(at(id, "/scene"), { signal }, "Could not load the 3D view");
export const readCad = (id: string, signal?: AbortSignal) => fetchJson<SystemCad>(at(id, "/cad"), { signal });
export const pictureUrl = (id: string, file: string) => at(id, `/pictures/${file}`);
export const addPicture = (id: string, file: File) =>
  fetchJson<{ file: string }>(at(id, "/pictures"), { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: file }, "Could not read the picture");
export const addModel = (id: string, file: File) =>
  fetchJson<SystemModel>(at(id, `/models?name=${encodeURIComponent(file.name)}`), { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: file }, "Could not read the model");
